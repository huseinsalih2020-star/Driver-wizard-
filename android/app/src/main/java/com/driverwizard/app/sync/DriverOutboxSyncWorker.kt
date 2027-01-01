package com.driverwizard.app.sync

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.driverwizard.app.data.DriverOutboxStore
import com.driverwizard.app.data.DriverSessionVault
import com.driverwizard.app.data.SupabaseApi
import com.driverwizard.app.data.SupabaseApiException
import com.driverwizard.app.data.SessionRefreshCoordinator
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.contentOrNull

class DriverOutboxSyncWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val vault = DriverSessionVault(applicationContext)
        var token = runCatching { vault.accessToken() }.getOrNull()
            ?: return Result.failure()
        var refreshToken = runCatching { vault.refreshToken() }.getOrNull()
        val expectedEmail = runCatching { vault.email() }.getOrNull()
            ?: return Result.failure()
        val store = DriverOutboxStore(applicationContext)
        val api = SupabaseApi()
        return try {
            var processed = 0
            while (processed < MAX_OPERATIONS_PER_RUN) {
                val batch = store.pending(limit = minOf(BATCH_SIZE, MAX_OPERATIONS_PER_RUN - processed))
                if (batch.isEmpty()) break
                for (operation in batch) {
                    if (!OutboxOwnershipPolicy.belongsToAccount(expectedEmail, operation.ownerEmail)) {
                        // Legacy rows without owner_email and rows from another account are
                        // retained as blocked; never replay them under the active driver's token.
                        store.block(operation.id, "OUTBOX_ACCOUNT_IDENTITY_MISMATCH")
                        continue
                    }
                    try {
                        api.insertIdempotent(token, operation.tableName, operation.payload)
                        store.remove(operation.id)
                    } catch (error: Exception) {
                        val reason = error.message ?: error.javaClass.simpleName
                        val statusCode = (error as? SupabaseApiException)?.statusCode
                        if (statusCode == 401 && !refreshToken.isNullOrBlank()) {
                            val refreshedToken = runCatching {
                                SessionRefreshCoordinator.refresh(api, vault)
                            }.getOrNull()
                            if (refreshedToken == null) {
                                store.failed(operation.id, "SESSION_REFRESH_FAILED")
                                return Result.failure()
                            }
                            token = refreshedToken
                            refreshToken = vault.refreshToken()
                            try {
                                api.insertIdempotent(token, operation.tableName, operation.payload)
                                store.remove(operation.id)
                                continue
                            } catch (retryError: Exception) {
                                when (SyncFailurePolicy.classify((retryError as? SupabaseApiException)?.statusCode)) {
                                    SyncFailureAction.REAUTHENTICATE -> { store.failed(operation.id, "SESSION_REFRESH_REJECTED"); return Result.failure() }
                                    SyncFailureAction.RETRY -> { store.failed(operation.id, retryError.message ?: "SYNC_RETRY"); return Result.retry() }
                                    SyncFailureAction.BLOCK -> store.block(operation.id, retryError.message ?: "SYNC_BLOCKED")
                                }
                            }
                        } else {
                            when (SyncFailurePolicy.classify(statusCode)) {
                                SyncFailureAction.REAUTHENTICATE -> { store.failed(operation.id, reason); return Result.failure() }
                                SyncFailureAction.RETRY -> { store.failed(operation.id, reason); return Result.retry() }
                                SyncFailureAction.BLOCK -> store.block(operation.id, reason)
                            }
                        }
                    }
                }
                processed += batch.size
            }
            if (store.count() > 0) Result.retry() else Result.success()
        } finally {
            api.close()
            store.close()
        }
    }

    private companion object {
        const val BATCH_SIZE = 50
        const val MAX_OPERATIONS_PER_RUN = 500
    }
}

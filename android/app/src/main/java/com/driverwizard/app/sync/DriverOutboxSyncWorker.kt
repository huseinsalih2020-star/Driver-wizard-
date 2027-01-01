package com.driverwizard.app.sync

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.driverwizard.app.data.DriverOutboxStore
import com.driverwizard.app.data.DriverSessionVault
import com.driverwizard.app.data.SupabaseApi
import com.driverwizard.app.data.SupabaseApiException

class DriverOutboxSyncWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val token = runCatching { DriverSessionVault(applicationContext).accessToken() }.getOrNull()
            ?: return Result.failure()
        val store = DriverOutboxStore(applicationContext)
        val api = SupabaseApi()
        return try {
            for (operation in store.pending()) {
                try {
                    api.insertIdempotent(token, operation.tableName, operation.payload)
                    store.remove(operation.id)
                } catch (error: Exception) {
                    val reason = error.message ?: error.javaClass.simpleName
                    val statusCode = (error as? SupabaseApiException)?.statusCode
                    when (SyncFailurePolicy.classify(statusCode)) {
                        SyncFailureAction.REAUTHENTICATE -> {
                            store.failed(operation.id, reason)
                            return Result.failure()
                        }
                        SyncFailureAction.RETRY -> {
                            store.failed(operation.id, reason)
                            return Result.retry()
                        }
                        SyncFailureAction.BLOCK -> store.block(operation.id, reason)
                    }
                }
            }
            Result.success()
        } finally {
            api.close()
            store.close()
        }
    }
}

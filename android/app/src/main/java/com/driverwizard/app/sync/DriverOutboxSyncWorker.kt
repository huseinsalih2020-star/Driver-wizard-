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
                    store.failed(operation.id, error.message ?: error.javaClass.simpleName)
                    if (error is SupabaseApiException && error.statusCode in 400..499) return Result.failure()
                    return Result.retry()
                }
            }
            Result.success()
        } finally {
            api.close()
            store.close()
        }
    }
}

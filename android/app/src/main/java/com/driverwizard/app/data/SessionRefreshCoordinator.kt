package com.driverwizard.app.data

import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * Serializes refresh-token rotation across the foreground GPS service and WorkManager.
 * Always reads the newest token after acquiring the process-wide lock.
 */
object SessionRefreshCoordinator {
    private val mutex = Mutex()

    suspend fun refresh(api: SupabaseApi, vault: DriverSessionVault): String = mutex.withLock {
        val currentRefreshToken = vault.refreshToken()?.takeIf { it.isNotBlank() }
            ?: error("رمز تحديث الجلسة غير متاح")
        val refreshed = api.refreshAccessToken(currentRefreshToken)
        vault.saveTokens(
            refreshed.accessToken,
            refreshed.refreshToken ?: currentRefreshToken
        )
        refreshed.accessToken
    }
}

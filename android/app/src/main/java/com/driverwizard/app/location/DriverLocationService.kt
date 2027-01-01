package com.driverwizard.app.location

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import com.driverwizard.app.data.SupabaseApi
import com.driverwizard.app.data.DriverOutboxStore
import com.driverwizard.app.data.DriverSessionVault
import com.driverwizard.app.data.SupabaseApiException
import com.driverwizard.app.data.SessionRefreshCoordinator
import com.driverwizard.app.sync.DriverSyncScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.cancel
import java.time.Instant
import java.util.UUID

class DriverLocationService : Service(), LocationListener {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var manager: LocationManager? = null
    private var token = ""
    private var shiftId = ""
    private var driver = ""
    private var lastSent = 0L
    private var lastPermissionCheckAt = 0L
    private val api by lazy { SupabaseApi() }
    private val outbox by lazy { DriverOutboxStore(this) }
    private val sessionVault by lazy { DriverSessionVault(this) }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        token = intent?.getStringExtra(EXTRA_TOKEN).orEmpty()
        shiftId = intent?.getStringExtra(EXTRA_SHIFT).orEmpty()
        driver = intent?.getStringExtra(EXTRA_DRIVER).orEmpty()
        if (token.isBlank() || shiftId.isBlank() || driver.isBlank()) {
            stopSelf()
            return START_NOT_STICKY
        }
        createChannel()
        startForeground(NOTIFICATION_ID, notification())
        try {
            manager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
            // One GPS provider, at most one update per minute. Avoid parallel network-provider
            // callbacks, which can duplicate points and increase battery/API usage.
            manager?.requestLocationUpdates(LocationManager.GPS_PROVIDER, 60_000L, 0f, this, Looper.getMainLooper())
        } catch (_: SecurityException) {
            stopSelf()
        } catch (_: Exception) {
            stopSelf()
        }
        return START_REDELIVER_INTENT
    }

    override fun onLocationChanged(location: Location) {
        val now = System.currentTimeMillis()
        if (now - lastSent < 60_000L) return
        lastSent = now
        scope.launch {
            if (now - lastPermissionCheckAt >= 60_000L) {
                val permission = runCatching { api.canUseGps(token, sessionVault.email().orEmpty()) }
                if (permission.isSuccess) {
                    lastPermissionCheckAt = now
                    if (permission.getOrDefault(false).not()) {
                        stopSelf()
                        return@launch
                    }
                }
            }
            val capturedAt = Instant.ofEpochMilli(location.time).toString()
            val accuracy = if (location.hasAccuracy()) location.accuracy else null
            val speed = if (location.hasSpeed()) location.speed else null
            val heading = if (location.hasBearing()) location.bearing else null
            try {
                api.insertLocation(token, shiftId, driver, location.latitude, location.longitude,
                    accuracy, speed, heading, capturedAt)
            } catch (error: Exception) {
                var delivered = false
                var finalError: Exception = error
                if ((error as? SupabaseApiException)?.statusCode == 401) {
                    val refreshToken = runCatching { sessionVault.refreshToken() }.getOrNull()
                    if (!refreshToken.isNullOrBlank()) {
                        runCatching {
                            token = SessionRefreshCoordinator.refresh(api, sessionVault)
                            api.insertLocation(token, shiftId, driver, location.latitude, location.longitude,
                                accuracy, speed, heading, capturedAt)
                        }.onSuccess { delivered = true }.onFailure { finalError = it as? Exception ?: error }
                    }
                }
                if (!delivered) {
                    if ((finalError as? SupabaseApiException)?.statusCode == 403) {
                        stopSelf()
                        return@launch
                    }
                    // Persist encrypted GPS data locally. The (shift_id, captured_at) unique
                    // constraint makes replay safe even if the original request reached Postgres.
                    runCatching {
                        val payload = api.locationPayload(shiftId, driver, location.latitude, location.longitude,
                            accuracy, speed, heading, capturedAt)
                        outbox.enqueue(UUID.randomUUID().toString(), "driver_location_points", payload, sessionVault.email().orEmpty())
                        DriverSyncScheduler.enqueue(this@DriverLocationService)
                    }
                }
            }
        }
    }

    @Deprecated("Deprecated in Android")
    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
    override fun onProviderEnabled(provider: String) = Unit
    override fun onProviderDisabled(provider: String) = Unit

    override fun onDestroy() {
        runCatching { manager?.removeUpdates(this) }
        scope.cancel()
        api.close()
        outbox.close()
        super.onDestroy()
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, "تتبع الوردية", NotificationManager.IMPORTANCE_LOW)
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun notification(): Notification =
        NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle("Driver-wizard")
            .setContentText("مشاركة الموقع مفعّلة أثناء الوردية")
            .setOngoing(true)
            .build()

    companion object {
        const val EXTRA_TOKEN = "access_token"
        const val EXTRA_SHIFT = "shift_id"
        const val EXTRA_DRIVER = "driver_name"
        private const val CHANNEL_ID = "driver_shift_location"
        private const val NOTIFICATION_ID = 4107
    }
}

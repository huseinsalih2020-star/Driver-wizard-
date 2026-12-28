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
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Instant

class DriverLocationService : Service(), LocationListener {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var manager: LocationManager? = null
    private var token = ""
    private var shiftId = ""
    private var driver = ""
    private var lastSent = 0L
    private val api by lazy { SupabaseApi() }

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
            runCatching {
                api.insertLocation(
                    token, shiftId, driver, location.latitude, location.longitude,
                    if (location.hasAccuracy()) location.accuracy else null,
                    if (location.hasSpeed()) location.speed else null,
                    if (location.hasBearing()) location.bearing else null,
                    Instant.ofEpochMilli(location.time).toString()
                )
            }
        }
    }

    @Deprecated("Deprecated in Android")
    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
    override fun onProviderEnabled(provider: String) = Unit
    override fun onProviderDisabled(provider: String) = Unit

    override fun onDestroy() {
        runCatching { manager?.removeUpdates(this) }
        api.close()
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

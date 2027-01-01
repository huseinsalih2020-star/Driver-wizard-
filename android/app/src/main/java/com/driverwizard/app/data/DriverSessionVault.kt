package com.driverwizard.app.data

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

class DriverSessionVault(context: Context) {
    private val prefs = EncryptedSharedPreferences.create(
        context,
        "driver_wizard_secure_session",
        MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun save(session: DriverSession) {
        prefs.edit()
            .putString("access_token", session.accessToken)
            .putString("refresh_token", session.refreshToken)
            .putString("username", session.username)
            .putString("driver_name", session.driverName)
            .putString("email", session.email)
            .apply()
    }

    fun username(): String? = prefs.getString("username", null)
    fun email(): String? = prefs.getString("email", null)
    fun driverName(): String? = prefs.getString("driver_name", null)
    fun accessToken(): String? = prefs.getString("access_token", null)
    fun refreshToken(): String? = prefs.getString("refresh_token", null)

    fun saveTokens(accessToken: String, refreshToken: String?) {
        prefs.edit()
            .putString("access_token", accessToken)
            .apply { if (!refreshToken.isNullOrBlank()) putString("refresh_token", refreshToken) }
            .apply()
    }

    fun clear() { prefs.edit().clear().apply() }
}

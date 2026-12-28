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
            .putString("username", session.username)
            .putString("driver_name", session.driverName)
            .putString("email", session.email)
            .apply()
    }

    fun accessToken(): String? = prefs.getString("access_token", null)
    fun clear() { prefs.edit().clear().apply() }
}

package com.driverwizard.app.sync

object OutboxOwnershipPolicy {
    /**
     * Outbox ownership is bound to the authenticated account email, not the driver's
     * display name. Two accounts can legitimately share the same display name.
     */
    fun belongsToAccount(expectedEmail: String?, storedEmail: String?): Boolean {
        val expected = expectedEmail?.trim()?.lowercase().orEmpty()
        val stored = storedEmail?.trim()?.lowercase().orEmpty()
        return expected.isNotBlank() && stored.isNotBlank() && expected == stored
    }
}

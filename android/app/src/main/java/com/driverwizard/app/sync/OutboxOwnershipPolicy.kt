package com.driverwizard.app.sync

object OutboxOwnershipPolicy {
    fun belongsToDriver(expectedDriver: String?, payloadDriver: String?): Boolean =
        !expectedDriver.isNullOrBlank() && !payloadDriver.isNullOrBlank() && expectedDriver == payloadDriver
}

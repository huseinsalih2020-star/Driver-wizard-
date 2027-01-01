package com.driverwizard.app.data

object IdempotencyPolicy {
    fun conflictTarget(tableName: String): String = when (tableName) {
        "ledger", "shipments" -> "client_request_id"
        "driver_location_points" -> "shift_id,captured_at"
        else -> throw IllegalArgumentException("Unsupported outbox table: $tableName")
    }
}

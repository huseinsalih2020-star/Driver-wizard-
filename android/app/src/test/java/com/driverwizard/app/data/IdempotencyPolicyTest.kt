package com.driverwizard.app.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class IdempotencyPolicyTest {
    @Test fun financialEntriesUseClientRequestId() {
        assertEquals("client_request_id", IdempotencyPolicy.conflictTarget("ledger"))
        assertEquals("client_request_id", IdempotencyPolicy.conflictTarget("shipments"))
    }

    @Test fun gpsPointsUseExistingShiftTimestampUniqueKey() {
        assertEquals("shift_id,captured_at", IdempotencyPolicy.conflictTarget("driver_location_points"))
    }

    @Test fun unknownTablesAreRejected() {
        assertThrows(IllegalArgumentException::class.java) {
            IdempotencyPolicy.conflictTarget("team_members")
        }
    }
}

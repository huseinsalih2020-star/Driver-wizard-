package com.driverwizard.app.sync

import org.junit.Assert.assertEquals
import org.junit.Test

class SyncFailurePolicyTest {
    @Test fun authenticationFailuresStopForRelogin() {
        assertEquals(SyncFailureAction.REAUTHENTICATE, SyncFailurePolicy.classify(401))
        assertEquals(SyncFailureAction.REAUTHENTICATE, SyncFailurePolicy.classify(403))
    }

    @Test fun transientHttpFailuresAreRetried() {
        listOf(408, 425, 429, 500, 502, 503, 504).forEach {
            assertEquals("HTTP $it", SyncFailureAction.RETRY, SyncFailurePolicy.classify(it))
        }
        assertEquals(SyncFailureAction.RETRY, SyncFailurePolicy.classify(null))
    }

    @Test fun permanentClientFailuresAreIsolated() {
        listOf(400, 404, 409, 422).forEach {
            assertEquals("HTTP $it", SyncFailureAction.BLOCK, SyncFailurePolicy.classify(it))
        }
    }
}

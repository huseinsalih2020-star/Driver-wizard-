package com.driverwizard.app.sync

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class OutboxOwnershipPolicyTest {
    @Test fun allowsOnlyTheSameNonBlankDriver() {
        assertTrue(OutboxOwnershipPolicy.belongsToDriver("Driver A", "Driver A"))
        assertFalse(OutboxOwnershipPolicy.belongsToDriver("Driver A", "Driver B"))
        assertFalse(OutboxOwnershipPolicy.belongsToDriver(null, "Driver A"))
        assertFalse(OutboxOwnershipPolicy.belongsToDriver("", "Driver A"))
        assertFalse(OutboxOwnershipPolicy.belongsToDriver("Driver A", null))
        assertFalse(OutboxOwnershipPolicy.belongsToDriver("Driver A", ""))
    }
}

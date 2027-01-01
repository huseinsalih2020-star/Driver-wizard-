package com.driverwizard.app.sync

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class OutboxOwnershipPolicyTest {
    @Test fun allowsOnlyTheSameAuthenticatedAccount() {
        assertTrue(OutboxOwnershipPolicy.belongsToAccount("driver-a@example.invalid", "driver-a@example.invalid"))
        assertTrue(OutboxOwnershipPolicy.belongsToAccount(" Driver-A@Example.Invalid ", "driver-a@example.invalid"))
        assertFalse(OutboxOwnershipPolicy.belongsToAccount("driver-a@example.invalid", "driver-b@example.invalid"))
        assertFalse(OutboxOwnershipPolicy.belongsToAccount(null, "driver-a@example.invalid"))
        assertFalse(OutboxOwnershipPolicy.belongsToAccount("", "driver-a@example.invalid"))
        assertFalse(OutboxOwnershipPolicy.belongsToAccount("driver-a@example.invalid", null))
        assertFalse(OutboxOwnershipPolicy.belongsToAccount("driver-a@example.invalid", ""))
    }

    @Test fun sameDisplayNameDoesNotGrantOwnershipAcrossAccounts() {
        // Driver display names are not unique account identifiers.
        assertFalse(OutboxOwnershipPolicy.belongsToAccount("account-a@example.invalid", "account-b@example.invalid"))
    }
}

package com.driverwizard.app.sync

enum class SyncFailureAction {
    REAUTHENTICATE,
    RETRY,
    BLOCK
}

/**
 * Classifies HTTP failures without discarding locally queued financial operations.
 * Authentication failures stop this run; transient failures are retried; permanent
 * request/data failures are isolated so later valid operations can still sync.
 */
object SyncFailurePolicy {
    fun classify(statusCode: Int?): SyncFailureAction {
        if (statusCode == null) return SyncFailureAction.RETRY
        return when {
            statusCode == 401 || statusCode == 403 -> SyncFailureAction.REAUTHENTICATE
            statusCode == 408 || statusCode == 425 || statusCode == 429 -> SyncFailureAction.RETRY
            statusCode in 500..599 -> SyncFailureAction.RETRY
            statusCode in 400..499 -> SyncFailureAction.BLOCK
            else -> SyncFailureAction.RETRY
        }
    }
}

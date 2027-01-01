package com.driverwizard.app.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.content.ContentValues

data class PendingOperation(
    val id: String,
    val tableName: String,
    val payload: String,
    val attempts: Int,
    val ownerEmail: String?
)

class DriverOutboxStore(context: Context) : SQLiteOpenHelper(context, "driver_outbox.db", null, 4) {
    override fun onCreate(db: SQLiteDatabase) {
        createPendingTable(db, "pending_ops")
        db.execSQL("CREATE INDEX idx_pending_ops_created ON pending_ops(status, created_at)")
    }

    private fun createPendingTable(db: SQLiteDatabase, tableName: String) {
        db.execSQL("""
            CREATE TABLE $tableName (
                id TEXT PRIMARY KEY NOT NULL,
                table_name TEXT NOT NULL CHECK(table_name IN ('ledger','shipments','driver_location_points')),
                payload TEXT NOT NULL,
                owner_email TEXT,
                created_at INTEGER NOT NULL,
                attempt_count INTEGER NOT NULL DEFAULT 0,
                last_error TEXT,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','blocked'))
            )
        """.trimIndent())
    }

    override fun onOpen(db: SQLiteDatabase) {
        super.onOpen(db)
        pruneExpiredGps(db)
    }

    private fun pruneExpiredGps(db: SQLiteDatabase) {
        val cutoff = System.currentTimeMillis() - GPS_RETENTION_MS
        db.delete("pending_ops", "table_name='driver_location_points' AND created_at < ?", arrayOf(cutoff.toString()))
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            db.execSQL("ALTER TABLE pending_ops ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'")
        }
        if (oldVersion < 3) {
            createPendingTable(db, "pending_ops_v3")
            db.execSQL("""
                INSERT INTO pending_ops_v3 (id, table_name, payload, created_at, attempt_count, last_error, status)
                SELECT id, table_name, payload, created_at, attempt_count, last_error, status
                FROM pending_ops
            """.trimIndent())
            db.execSQL("DROP TABLE pending_ops")
            db.execSQL("ALTER TABLE pending_ops_v3 RENAME TO pending_ops")
            db.execSQL("CREATE INDEX idx_pending_ops_created ON pending_ops(status, created_at)")
        } else if (oldVersion < 4) {
            db.execSQL("ALTER TABLE pending_ops ADD COLUMN owner_email TEXT")
        }
    }

    fun enqueue(id: String, tableName: String, payload: String, ownerEmail: String) {
        require(tableName in setOf("ledger", "shipments", "driver_location_points"))
        require(ownerEmail.isNotBlank()) { "Outbox account identity is required" }
        val values = ContentValues().apply {
            put("id", id); put("table_name", tableName); put("payload", LocalPayloadCipher.encrypt(payload))
            put("owner_email", ownerEmail.trim().lowercase())
            put("created_at", System.currentTimeMillis())
        }
        writableDatabase.insertWithOnConflict("pending_ops", null, values, SQLiteDatabase.CONFLICT_IGNORE)
    }

    fun pending(limit: Int = 50): List<PendingOperation> {
        data class EncryptedRow(val id: String, val table: String, val ciphertext: String, val attempts: Int, val ownerEmail: String?)
        val rows = mutableListOf<EncryptedRow>()
        readableDatabase.query(
            "pending_ops", arrayOf("id", "table_name", "payload", "attempt_count", "owner_email"),
            "status='pending'", null, null, null, "created_at ASC", limit.toString()
        ).use { cursor ->
            while (cursor.moveToNext()) {
                rows += EncryptedRow(cursor.getString(0), cursor.getString(1), cursor.getString(2), cursor.getInt(3), cursor.getString(4))
            }
        }

        return rows.mapNotNull { row ->
            try {
                PendingOperation(row.id, row.table, LocalPayloadCipher.decrypt(row.ciphertext), row.attempts, row.ownerEmail)
            } catch (error: Exception) {
                writableDatabase.execSQL(
                    "UPDATE pending_ops SET attempt_count=attempt_count+1,last_error=?,status='blocked' WHERE id=? AND status='pending'",
                    arrayOf("OUTBOX_DECRYPT_FAILED: ${error.javaClass.simpleName}".take(300), row.id)
                )
                null
            }
        }
    }

    fun remove(id: String) { writableDatabase.delete("pending_ops", "id=?", arrayOf(id)) }

    fun failed(id: String, reason: String) {
        writableDatabase.execSQL(
            "UPDATE pending_ops SET attempt_count=attempt_count+1,last_error=? WHERE id=? AND status='pending'",
            arrayOf(reason.take(300), id)
        )
    }

    fun block(id: String, reason: String) {
        writableDatabase.execSQL(
            "UPDATE pending_ops SET attempt_count=attempt_count+1,last_error=?,status='blocked' WHERE id=? AND status='pending'",
            arrayOf(reason.take(300), id)
        )
    }

    fun count(): Int = countWhere("pending")
    fun blockedCount(): Int = countWhere("blocked")

    fun retryBlocked(): Int {
        val values = ContentValues().apply {
            put("status", "pending")
            putNull("last_error")
        }
        return writableDatabase.update("pending_ops", values, "status='blocked'", null)
    }

    private companion object {
        const val GPS_RETENTION_MS = 30L * 24 * 60 * 60 * 1000
    }

    private fun countWhere(status: String): Int {
        readableDatabase.rawQuery("SELECT COUNT(*) FROM pending_ops WHERE status=?", arrayOf(status)).use { cursor ->
            return if (cursor.moveToFirst()) cursor.getInt(0) else 0
        }
    }
}

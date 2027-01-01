package com.driverwizard.app.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.content.ContentValues

data class PendingOperation(
    val id: String,
    val tableName: String,
    val payload: String,
    val attempts: Int
)

class DriverOutboxStore(context: Context) : SQLiteOpenHelper(context, "driver_outbox.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("""
            CREATE TABLE pending_ops (
                id TEXT PRIMARY KEY NOT NULL,
                table_name TEXT NOT NULL CHECK(table_name IN ('ledger','shipments')),
                payload TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                attempt_count INTEGER NOT NULL DEFAULT 0,
                last_error TEXT
            )
        """.trimIndent())
        db.execSQL("CREATE INDEX idx_pending_ops_created ON pending_ops(created_at)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    fun enqueue(id: String, tableName: String, payload: String) {
        require(tableName == "ledger" || tableName == "shipments")
        val values = ContentValues().apply {
            put("id", id); put("table_name", tableName); put("payload", LocalPayloadCipher.encrypt(payload))
            put("created_at", System.currentTimeMillis())
        }
        writableDatabase.insertWithOnConflict("pending_ops", null, values, SQLiteDatabase.CONFLICT_IGNORE)
    }

    fun pending(limit: Int = 50): List<PendingOperation> {
        val result = mutableListOf<PendingOperation>()
        readableDatabase.query("pending_ops", arrayOf("id","table_name","payload","attempt_count"),
            null, null, null, null, "created_at ASC", limit.toString()).use { c ->
            while (c.moveToNext()) {
                val id = c.getString(0)
                val tableName = c.getString(1)
                val encryptedPayload = c.getString(2)
                val attempts = c.getInt(3)

                // A single damaged ciphertext must not prevent later valid operations
                // from being synchronized. Keep the original row for manual recovery.
                val payload = try {
                    LocalPayloadCipher.decrypt(encryptedPayload)
                } catch (error: Exception) {
                    writableDatabase.execSQL(
                        "UPDATE pending_ops SET attempt_count=attempt_count+1,last_error=? WHERE id=?",
                        arrayOf("OUTBOX_DECRYPT_FAILED: ${error.javaClass.simpleName}".take(300), id)
                    )
                    continue
                }
                result += PendingOperation(id, tableName, payload, attempts)
            }
        }
        return result
    }

    fun remove(id: String) { writableDatabase.delete("pending_ops", "id=?", arrayOf(id)) }

    fun failed(id: String, reason: String) {
        val values = ContentValues().apply {
            put("attempt_count", "attempt_count + 1")
            put("last_error", reason.take(300))
        }
        writableDatabase.execSQL("UPDATE pending_ops SET attempt_count=attempt_count+1,last_error=? WHERE id=?", arrayOf(reason.take(300),id))
    }

    fun count(): Int {
        readableDatabase.rawQuery("SELECT COUNT(*) FROM pending_ops", null).use { c ->
            return if (c.moveToFirst()) c.getInt(0) else 0
        }
    }
}

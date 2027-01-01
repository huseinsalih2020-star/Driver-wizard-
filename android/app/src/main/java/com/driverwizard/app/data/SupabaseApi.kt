package com.driverwizard.app.data

import io.ktor.client.HttpClient
import io.ktor.client.engine.android.Android
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.*
import io.ktor.client.statement.bodyAsText
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.*
import java.security.MessageDigest
import java.net.URLEncoder
import java.text.Normalizer

data class DriverSession(val username: String, val role: String, val driverName: String?, val email: String, val accessToken: String, val refreshToken: String? = null, val canRecordCustody: Boolean = false, val canRecordExpenses: Boolean = false, val canUseGps: Boolean = false)

data class RefreshedSessionTokens(val accessToken: String, val refreshToken: String?)

class SupabaseApiException(val statusCode: Int, message: String) : IllegalStateException(message)

class SupabaseApi {
    companion object {
        const val BASE_URL = "https://glxujojoexpufkigxmrz.supabase.co"
        // Public publishable key only. Never place a secret/service-role key in a mobile client.
        const val PUBLISHABLE_KEY = "sb_publishable_n9_no7a3kiWiR5BQIDzSAg_O_ji4ssb"
    }

    private val codec = Json { ignoreUnknownKeys = true; explicitNulls = false }
    private val http = HttpClient(Android) { install(ContentNegotiation) { json(codec) } }

    private fun usernameEmail(username: String): String {
        val normalized = Normalizer.normalize(username.trim().lowercase().replace(Regex("\\s+"), " "), Normalizer.Form.NFC)
        val hash = MessageDigest.getInstance("SHA-256").digest(normalized.toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }.take(24)
        return "u_${hash}@users.driverwizard.invalid"
    }

    private fun JsonObject.string(key: String): String? =
        this[key]?.let { if (it is JsonNull) null else it.jsonPrimitive.content }

    private suspend fun request(
        method: HttpMethod, path: String, token: String? = null,
        query: Parameters = Parameters.Empty, body: JsonElement? = null, prefer: String? = null
    ): String {
        val response = http.request("$BASE_URL/$path") {
            this.method = method
            url { query.names().forEach { key -> query.getAll(key).orEmpty().forEach { value -> parameters.append(key, value) } } }
            header("apikey", PUBLISHABLE_KEY)
            if (token != null) header(HttpHeaders.Authorization, "Bearer $token")
            if (prefer != null) header("Prefer", prefer)
            if (body != null) { contentType(ContentType.Application.Json); setBody(body.toString()) }
        }
        val responseText = response.bodyAsText()
        if (!response.status.isSuccess()) {
            val reason = runCatching { codec.parseToJsonElement(responseText).jsonObject.string("message") }.getOrNull()
                ?: "HTTP ${response.status.value}: ${responseText.take(220)}"
            throw SupabaseApiException(response.status.value, reason)
        }
        return responseText
    }

    suspend fun signIn(username: String, password: String): DriverSession {
        val email = usernameEmail(username)
        val authText = request(
            HttpMethod.Post, "auth/v1/token",
            query = Parameters.build { append("grant_type", "password") },
            body = buildJsonObject { put("email", email); put("password", password) }
        )
        val auth = codec.parseToJsonElement(authText).jsonObject
        val accessToken = auth.string("access_token")
            ?: error("لم يتم استلام جلسة الدخول")
        val refreshToken = auth.string("refresh_token")
        val memberText = request(
            HttpMethod.Get, "rest/v1/team_members", token = accessToken,
            query = Parameters.build {
                append("select", "username,role,driver_name,email,can_record_custody,can_record_expenses,can_use_gps")
                append("email", "eq.$email")
                append("limit", "1")
            }
        )
        val member = codec.parseToJsonElement(memberText).jsonArray.firstOrNull()?.jsonObject
            ?: error("هذا الحساب غير مضاف إلى فريق العمل")
        return DriverSession(
            member.string("username") ?: username,
            member.string("role") ?: error("الدور غير محدد"),
            member.string("driver_name"), member.string("email") ?: email, accessToken, refreshToken,
            member["can_record_custody"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false,
            member["can_record_expenses"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false,
            member["can_use_gps"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false
        )
    }

    suspend fun loadDriverSession(
        username: String,
        email: String,
        accessToken: String,
        refreshToken: String?
    ): DriverSession {
        val memberRows = getRows(
            "team_members",
            accessToken,
            listOf(
                "select" to "username,role,driver_name,email,can_record_custody,can_record_expenses,can_use_gps",
                "email" to "eq.$email",
                "limit" to "1"
            )
        )
        val member = memberRows.firstOrNull()?.jsonObject
            ?: error("هذا الحساب لم يعد مرتبطًا بفريق العمل")
        return DriverSession(
            member.string("username") ?: username,
            member.string("role") ?: error("الدور غير محدد"),
            member.string("driver_name"),
            member.string("email") ?: email,
            accessToken,
            refreshToken,
            member["can_record_custody"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false,
            member["can_record_expenses"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false,
            member["can_use_gps"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false
        )
    }

    suspend fun refreshAccessToken(refreshToken: String): RefreshedSessionTokens {
        require(refreshToken.isNotBlank()) { "رمز تحديث الجلسة غير متاح" }
        val response = request(
            HttpMethod.Post, "auth/v1/token",
            query = Parameters.build { append("grant_type", "refresh_token") },
            body = buildJsonObject { put("refresh_token", refreshToken) }
        )
        val auth = codec.parseToJsonElement(response).jsonObject
        return RefreshedSessionTokens(
            auth.string("access_token") ?: error("لم يتم استلام رمز دخول جديد"),
            auth.string("refresh_token")
        )
    }

    private fun enc(value: String) = URLEncoder.encode(value, "UTF-8")

    private suspend fun getRows(table: String, token: String, queryPairs: List<Pair<String, String>>): List<JsonElement> {
        val query = Parameters.build { queryPairs.forEach { (key, value) -> append(key, value) } }
        return codec.parseToJsonElement(request(HttpMethod.Get, "rest/v1/$table", token, query)).jsonArray.toList()
    }

    suspend fun loadDriverLookups(session: DriverSession): Triple<List<String>, List<String>, List<String>> {
        val driver = session.driverName ?: error("لم يتم ربط الحساب بسائق")
        val driverRows = getRows("drivers", session.accessToken, listOf("select" to "name", "name" to "eq.$driver", "limit" to "1"))
        if (driverRows.isEmpty()) error("اسم السائق المرتبط غير موجود في سجل السائقين")
        val expenses = getRows("expense_items", session.accessToken, listOf("select" to "name", "order" to "sort_order.asc"))
            .mapNotNull { it.jsonObject.string("name") }
        val clients = getRows("clients", session.accessToken, listOf("select" to "name", "order" to "name.asc"))
            .mapNotNull { it.jsonObject.string("name") }
        val vehicles = getRows("vehicles", session.accessToken, listOf("select" to "plate", "order" to "plate.asc"))
            .mapNotNull { it.jsonObject.string("plate") }
        return Triple(expenses, clients, vehicles)
    }

    suspend fun canUseGps(token: String, email: String): Boolean {
        val rows = getRows("team_members", token, listOf("select" to "role,can_use_gps", "email" to "eq.$email", "limit" to "1"))
        val member = rows.firstOrNull()?.jsonObject ?: return false
        return member.string("role") == "driver" &&
            (member["can_use_gps"]?.jsonPrimitive?.contentOrNull?.toBooleanStrictOrNull() ?: false)
    }

    suspend fun activeShift(session: DriverSession): JsonObject? {
        val driver = session.driverName ?: return null
        val rows = getRows(
            "driver_shifts", session.accessToken,
            listOf("select" to "id,driver,vehicle,started_at,odometer_start,fuel_start_pct,ended_at,location_consent_at",
                "driver" to "eq.$driver", "ended_at" to "is.null", "limit" to "1")
        )
        return rows.firstOrNull()?.jsonObject
    }

    suspend fun startShift(session: DriverSession, vehicle: String, odometer: Double, fuel: Double?, condition: String?): JsonObject {
        val driver = session.driverName ?: error("حساب السائق غير مرتبط")
        val row = buildJsonObject {
            put("driver", driver); put("vehicle", vehicle); put("odometer_start", odometer)
            if (fuel != null) put("fuel_start_pct", fuel)
            if (!condition.isNullOrBlank()) put("vehicle_condition_start", condition)
            put("location_consent_at", java.time.Instant.now().toString())
        }
        val result = request(HttpMethod.Post, "rest/v1/driver_shifts", session.accessToken,
            body = JsonArray(listOf(row)), prefer = "return=representation")
        return codec.parseToJsonElement(result).jsonArray.first().jsonObject
    }

    suspend fun endShift(session: DriverSession, shiftId: String, odometer: Double, fuel: Double?, condition: String?, note: String?) {
        val body = buildJsonObject {
            put("ended_at", java.time.Instant.now().toString()); put("odometer_end", odometer)
            if (fuel != null) put("fuel_end_pct", fuel)
            if (!condition.isNullOrBlank()) put("vehicle_condition_end", condition)
            if (!note.isNullOrBlank()) put("end_note", note)
        }
        request(HttpMethod.Patch, "rest/v1/driver_shifts", session.accessToken,
            Parameters.build { append("id", "eq.$shiftId"); append("ended_at", "is.null") }, body, "return=minimal")
    }

    fun ledgerPayload(session: DriverSession, kind: String, date: String, amount: Double, note: String?, source: String?, sourceName: String?, expense: String?, requestId: String): String {
        val driver = session.driverName ?: error("حساب السائق غير مرتبط")
        val row = buildJsonObject {
            put("client_request_id", requestId)
            put("entry_date", date); put("kind", kind); put("driver", driver); put("amount", amount)
            if (!note.isNullOrBlank()) put("note", note)
            if (kind == "c") {
                val sourceType = source ?: "ow"
                put("source_type", sourceType)
                if (sourceType != "ow" && !sourceName.isNullOrBlank()) put("source_name", sourceName)
                put("charge", if (sourceType == "ow") "ow" else if (sourceType == "ot") "ot" else "s")
                if (sourceType == "ot" && !sourceName.isNullOrBlank()) put("charge_name", sourceName)
            } else put("expense_item", expense ?: error("اختر بند المصروف"))
        }
        return row.toString()
    }

    suspend fun insertLedger(session: DriverSession, kind: String, date: String, amount: Double, note: String?, source: String?, sourceName: String?, expense: String?, requestId: String) {
        val payload = ledgerPayload(session, kind, date, amount, note, source, sourceName, expense, requestId)
        request(HttpMethod.Post, "rest/v1/ledger", session.accessToken, body = JsonArray(listOf(codec.parseToJsonElement(payload))), prefer = "return=minimal")
    }

    fun shipmentPayload(session: DriverSession, date: String, client: String, vehicle: String, item: String, trips: Int, cubic: Double, price: Double, requestId: String): String {
        val driver = session.driverName ?: error("حساب السائق غير مرتبط")
        return buildJsonObject {
            put("client_request_id", requestId)
            put("ship_date", date); put("client", client); put("item", item); put("driver", driver)
            put("vehicle", vehicle); put("trips", trips); put("cubic", cubic); put("price", price)
        }.toString()
    }

    suspend fun insertShipment(session: DriverSession, date: String, client: String, vehicle: String, item: String, trips: Int, cubic: Double, price: Double, requestId: String) {
        val payload = shipmentPayload(session, date, client, vehicle, item, trips, cubic, price, requestId)
        request(HttpMethod.Post, "rest/v1/shipments", session.accessToken, body = JsonArray(listOf(codec.parseToJsonElement(payload))), prefer = "return=minimal")
    }

    suspend fun insertIdempotent(token: String, table: String, payload: String) {
        val conflictTarget = IdempotencyPolicy.conflictTarget(table)
        request(HttpMethod.Post, "rest/v1/$table", token,
            query = Parameters.build { append("on_conflict", conflictTarget) },
            body = JsonArray(listOf(codec.parseToJsonElement(payload))),
            prefer = "resolution=ignore-duplicates,return=minimal")
    }

    fun locationPayload(shiftId: String, driver: String, lat: Double, lon: Double,
        accuracy: Float?, speed: Float?, heading: Float?, capturedAt: String): String =
        buildJsonObject {
            put("shift_id", shiftId); put("driver", driver); put("latitude", lat); put("longitude", lon)
            if (accuracy != null && accuracy >= 0) put("accuracy_m", accuracy.toDouble())
            if (speed != null && speed >= 0) put("speed_mps", speed.toDouble())
            if (heading != null && heading >= 0) put("heading_deg", heading.toDouble())
            put("captured_at", capturedAt)
        }.toString()

    suspend fun insertLocation(token: String, shiftId: String, driver: String, lat: Double, lon: Double,
        accuracy: Float?, speed: Float?, heading: Float?, capturedAt: String) {
        insertIdempotent(token, "driver_location_points",
            locationPayload(shiftId, driver, lat, lon, accuracy, speed, heading, capturedAt))
    }

    fun close() { http.close() }
}

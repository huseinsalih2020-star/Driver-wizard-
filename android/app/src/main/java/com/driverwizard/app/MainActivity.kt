package com.driverwizard.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.driverwizard.app.data.DriverSession
import com.driverwizard.app.data.DriverFormValidation
import com.driverwizard.app.data.DriverOutboxStore
import com.driverwizard.app.data.DriverSessionVault
import com.driverwizard.app.data.SupabaseApiException
import com.driverwizard.app.data.SessionRefreshCoordinator
import com.driverwizard.app.sync.DriverSyncScheduler
import com.driverwizard.app.data.SupabaseApi
import com.driverwizard.app.location.DriverLocationService
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.contentOrNull
import java.time.LocalDate
import java.util.UUID

class MainActivity : ComponentActivity() {
    private val api = SupabaseApi()
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MaterialTheme { DriverWizardApp(api) } }
    }
    override fun onDestroy() { api.close(); super.onDestroy() }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DriverWizardApp(api: SupabaseApi) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var session by remember { mutableStateOf<DriverSession?>(null) }
    var username by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var expenses by remember { mutableStateOf(emptyList<String>()) }
    var clients by remember { mutableStateOf(emptyList<String>()) }
    var vehicles by remember { mutableStateOf(emptyList<String>()) }
    var activeShift by remember { mutableStateOf<JsonObject?>(null) }
    var page by remember { mutableStateOf("entry") }
    var kind by remember { mutableStateOf("c") }
    var date by remember { mutableStateOf(LocalDate.now().toString()) }
    var amount by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var source by remember { mutableStateOf("ow") }
    var sourceName by remember { mutableStateOf("") }
    var expense by remember { mutableStateOf("") }
    var vehicle by remember { mutableStateOf("") }
    var odometer by remember { mutableStateOf("") }
    var fuel by remember { mutableStateOf("") }
    var condition by remember { mutableStateOf("") }
    var client by remember { mutableStateOf("") }
    var item by remember { mutableStateOf("رمل") }
    var trips by remember { mutableStateOf("1") }
    var cubic by remember { mutableStateOf("") }
    var price by remember { mutableStateOf("") }
    var endOdometer by remember { mutableStateOf("") }
    var endFuel by remember { mutableStateOf("") }
    var endCondition by remember { mutableStateOf("") }
    var endNote by remember { mutableStateOf("") }
    var consent by remember { mutableStateOf(false) }
    var pendingCount by remember { mutableIntStateOf(0) }
    var blockedCount by remember { mutableIntStateOf(0) }
    val sessionVault = remember { DriverSessionVault(context) }
    val outbox = remember { DriverOutboxStore(context) }

    fun refreshPendingCount() { pendingCount = outbox.count(); blockedCount = outbox.blockedCount() }
    LaunchedEffect(Unit) { refreshPendingCount() }

    val locationPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { grants ->
        message = if (grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true) {
            "تم منح صلاحية الموقع. اضغط بدء الوردية مرة أخرى."
        } else "يجب السماح بالموقع لتفعيل تتبع الوردية."
    }

    fun beginLocationService(s: DriverSession, shift: JsonObject) {
        if (!s.canUseGps) { context.stopService(Intent(context, DriverLocationService::class.java)); return }
        val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!granted) {
            locationPermission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
            return
        }
        val intent = Intent(context, DriverLocationService::class.java).apply {
            putExtra(DriverLocationService.EXTRA_TOKEN, s.accessToken)
            putExtra(DriverLocationService.EXTRA_SHIFT, shift["id"]?.jsonPrimitive?.contentOrNull.orEmpty())
            putExtra(DriverLocationService.EXTRA_DRIVER, s.driverName.orEmpty())
        }
        ContextCompat.startForegroundService(context, intent)
    }

    fun refreshShift(s: DriverSession) {
        scope.launch {
            runCatching { api.activeShift(s) }
                .onSuccess { shift ->
                    activeShift = shift
                    // A revoked GPS permission stops local tracking but still allows the driver to close an open shift.
                    if (shift != null && s.canUseGps &&
                        !shift["location_consent_at"]?.jsonPrimitive?.contentOrNull.isNullOrBlank()) {
                        beginLocationService(s, shift)
                    } else if (!s.canUseGps) {
                        context.stopService(Intent(context, DriverLocationService::class.java))
                    }
                }
                .onFailure { message = it.message ?: "تعذر تحميل الوردية" }
        }
    }

    LaunchedEffect(Unit) {
        val savedRefreshToken = sessionVault.refreshToken()
        val savedUsername = sessionVault.username()
        val savedEmail = sessionVault.email()
        if (!savedRefreshToken.isNullOrBlank() && !savedUsername.isNullOrBlank() && !savedEmail.isNullOrBlank()) {
            busy = true
            runCatching {
                // Supabase rotates refresh tokens. Persist the replacement immediately,
                // before profile/lookups requests that may fail independently.
                val accessToken = SessionRefreshCoordinator.refresh(api, sessionVault)
                api.loadDriverSession(savedUsername, savedEmail, accessToken, sessionVault.refreshToken())
            }.onSuccess { restored ->
                if (restored.role != "driver") {
                    sessionVault.clear()
                    message = "هذا الحساب لم يعد حساب سائق. يرجى التواصل مع الإدارة."
                } else {
                    session = restored
                    sessionVault.save(restored)
                    DriverSyncScheduler.enqueue(context)
                    runCatching { api.loadDriverLookups(restored) }
                        .onSuccess { lookups ->
                            expenses = lookups.first
                            clients = lookups.second
                            vehicles = lookups.third
                            runCatching { api.activeShift(restored) }
                                .onSuccess { shift ->
                                    activeShift = shift
                                    if (shift != null && restored.canUseGps && !shift["location_consent_at"]?.jsonPrimitive?.contentOrNull.isNullOrBlank()) {
                                        beginLocationService(restored, shift)
                                    } else if (!restored.canUseGps) {
                                        context.stopService(Intent(context, DriverLocationService::class.java))
                                    }
                                }
                                .onFailure { message = it.message ?: "تعذر استعادة حالة الوردية" }
                        }
                        .onFailure { message = it.message ?: "تم استعادة الدخول لكن تعذر تحميل البيانات الأساسية" }
                }
            }.onFailure {
                message = "تعذر استعادة جلسة الدخول. تحقق من الاتصال ثم سجّل الدخول مرة أخرى."
            }
            busy = false
        }
    }

    fun login() {
        if (username.isBlank() || password.isBlank()) { message = "أدخل اسم المستخدم وكلمة السر"; return }
        busy = true; message = ""
        scope.launch {
            runCatching { api.signIn(username, password) }
                .onSuccess { signedIn ->
                    if (signedIn.role != "driver") {
                        message = "هذا التطبيق مخصص لحسابات السائقين فقط"
                    } else {
                        session = signedIn
                        sessionVault.save(signedIn)
                        DriverSyncScheduler.enqueue(context)
                        refreshPendingCount()
                        runCatching { api.loadDriverLookups(signedIn) }
                            .onSuccess { lookups ->
                                expenses = lookups.first
                                clients = lookups.second
                                vehicles = lookups.third
                                refreshShift(signedIn)
                            }
                            .onFailure { message = it.message ?: "تعذر تحميل بيانات السائق" }
                    }
                }
                .onFailure { message = it.message ?: "تعذر تسجيل الدخول" }
            busy = false
        }
    }

    fun submitEntry() {
        val s = session ?: return
        if (kind == "c" && !s.canRecordCustody) { message = "صلاحية تسجيل العهد غير مفعّلة لهذا الحساب"; return }
        if (kind == "x" && !s.canRecordExpenses) { message = "صلاحية تسجيل المصروفات غير مفعّلة لهذا الحساب"; return }
        busy = true; message = ""
        scope.launch {
            runCatching {
                DriverFormValidation.ledgerError(kind, date, amount, source, sourceName, expense, note)?.let { error(it) }
                val value = amount.toDoubleOrNull() ?: error("أدخل مبلغًا صحيحًا")
                val requestId = UUID.randomUUID().toString()
                try {
                    api.insertLedger(s, kind, date, value, note, source, sourceName, expense, requestId)
                    message = "تم تسجيل الحركة بنجاح"
                } catch (error: Exception) {
                    if (error is SupabaseApiException) throw error
                    val payload = api.ledgerPayload(s, kind, date, value, note, source, sourceName, expense, requestId)
                    outbox.enqueue(requestId, "ledger", payload, s.email)
                    DriverSyncScheduler.enqueue(context)
                    refreshPendingCount()
                    message = "تم حفظ الحركة على الجهاز وستتم مزامنتها تلقائيًا عند عودة الإنترنت"
                }
            }.onSuccess {
                amount = ""; note = ""; sourceName = ""
            }.onFailure { message = it.message ?: "تعذر تسجيل الحركة" }
            busy = false
        }
    }

    fun submitShipment() {
        val s = session ?: return
        busy = true; message = ""
        scope.launch {
            runCatching {
                DriverFormValidation.shipmentError(date, client, vehicle, item, trips, cubic, price)?.let { error(it) }
                val count = trips.toIntOrNull() ?: error("أدخل عدد النقلات")
                val volume = cubic.toDoubleOrNull() ?: error("أدخل الكمية بالمتر المكعب")
                val rate = price.toDoubleOrNull() ?: error("أدخل سعر المتر")
                val requestId = UUID.randomUUID().toString()
                try {
                    api.insertShipment(s, date, client, vehicle, item, count, volume, rate, requestId)
                    message = "تم تسجيل الشحنة بنجاح"
                } catch (error: Exception) {
                    if (error is SupabaseApiException) throw error
                    val payload = api.shipmentPayload(s, date, client, vehicle, item, count, volume, rate, requestId)
                    outbox.enqueue(requestId, "shipments", payload, s.email)
                    DriverSyncScheduler.enqueue(context)
                    refreshPendingCount()
                    message = "تم حفظ الشحنة على الجهاز وستتم مزامنتها تلقائيًا عند عودة الإنترنت"
                }
            }.onSuccess {
                trips = "1"; cubic = ""; price = ""
            }.onFailure { message = it.message ?: "تعذر تسجيل الشحنة" }
            busy = false
        }
    }

    fun startShift() {
        val s = session ?: return
        if (!s.canUseGps) { message = "صلاحية GPS غير مفعّلة لهذا الحساب"; return }
        val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!granted) {
            locationPermission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
            return
        }
        if (!consent) { message = "يجب الموافقة على مشاركة الموقع أولًا"; return }
        busy = true; message = ""
        scope.launch {
            runCatching {
                DriverFormValidation.shiftStartError(vehicle, odometer, fuel)?.let { error(it) }
                api.startShift(s, vehicle, odometer.toDoubleOrNull() ?: error("أدخل قراءة العداد"), fuel.toDoubleOrNull(), condition)
            }.onSuccess { shift ->
                activeShift = shift
                beginLocationService(s, shift)
                message = "بدأت الوردية وتم تفعيل خدمة الموقع"
            }.onFailure { message = it.message ?: "تعذر بدء الوردية" }
            busy = false
        }
    }

    fun finishShift() {
        val s = session ?: return
        val shiftId = activeShift?.get("id")?.jsonPrimitive?.contentOrNull ?: return
        busy = true; message = ""
        scope.launch {
            runCatching {
                val startReading = activeShift?.get("odometer_start")?.jsonPrimitive?.contentOrNull
                DriverFormValidation.shiftEndError(startReading, endOdometer, endFuel)?.let { error(it) }
                api.endShift(s, shiftId, endOdometer.toDoubleOrNull() ?: error("أدخل قراءة العداد عند التسليم"),
                    endFuel.toDoubleOrNull(), endCondition, endNote)
            }.onSuccess {
                context.stopService(Intent(context, DriverLocationService::class.java))
                activeShift = null
                message = "تم إنهاء الوردية وإيقاف GPS"
            }.onFailure { message = it.message ?: "تعذر إنهاء الوردية" }
            busy = false
        }
    }

    Scaffold(topBar = {
        TopAppBar(title = { Text("Driver-wizard · السائق") }, actions = {
            if (session != null) TextButton(onClick = {
                if (activeShift != null) {
                    message = "لا يمكن تسجيل الخروج أثناء وردية مفتوحة. أنهِ الوردية أولًا حتى لا يتوقف تتبع GPS."
                } else {
                    context.stopService(Intent(context, DriverLocationService::class.java))
                    sessionVault.clear()
                    session = null; password = ""; message = "تم تسجيل الخروج"
                }
            }) { Text("خروج") }
        })
    }) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (session == null) {
                Text("تسجيل دخول السائق", style = MaterialTheme.typography.headlineSmall)
                OutlinedTextField(username, { username = it }, label = { Text("اسم المستخدم") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(password, { password = it }, label = { Text("كلمة السر") },
                    visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(), singleLine = true)
                Button(onClick = { login() }, enabled = !busy, modifier = Modifier.fillMaxWidth()) {
                    Text(if (busy) "جارٍ الدخول..." else "دخول")
                }
            } else {
                Text("مرحبًا ${session?.driverName.orEmpty()}", style = MaterialTheme.typography.headlineSmall)
                Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(12.dp)) { Text("حالة المزامنة", style = MaterialTheme.typography.titleSmall); Text(if (pendingCount == 0) "لا توجد عمليات معلقة" else "$pendingCount عملية بانتظار المزامنة"); if (blockedCount > 0) { Text("$blockedCount عملية موقوفة بسبب رفض الخادم — راجع سبب الرفض قبل إعادة المحاولة"); OutlinedButton(onClick = { outbox.retryBlocked(); refreshPendingCount(); DriverSyncScheduler.enqueue(context) }) { Text("إعادة محاولة العمليات الموقوفة") } }; OutlinedButton(onClick = { DriverSyncScheduler.enqueue(context); refreshPendingCount() }) { Text("مزامنة الآن") } } }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (session?.canRecordCustody == true || session?.canRecordExpenses == true) FilterChip(selected = page == "entry", onClick = { page = "entry" }, label = { Text("العهد والمصروفات") })
                    FilterChip(selected = page == "shipment", onClick = { page = "shipment" }, label = { Text("الشحنات") })
                    if (session?.canUseGps == true || activeShift != null) FilterChip(selected = page == "shift", onClick = { page = "shift" }, label = { Text("الوردية وGPS") })
                }
                when (page) {
                    "shipment" -> {
                        Text("تسجيل شحنة عميل", style = MaterialTheme.typography.titleLarge)
                        ChoiceField("العميل", clients, client) { client = it }
                        ChoiceField("السيارة", vehicles, vehicle) { vehicle = it }
                        ChoiceField("الصنف", listOf("رمل", "سن1", "سن2"), item) { item = it }
                        Field("التاريخ (YYYY-MM-DD)", date) { date = it }
                        Field("عدد النقلات", trips) { trips = it }
                        Field("الكمية بالمتر المكعب", cubic) { cubic = it }
                        Field("سعر المتر بالجنيه", price) { price = it }
                        Text("الإجمالي: ${((trips.toDoubleOrNull() ?: 0.0) * (cubic.toDoubleOrNull() ?: 0.0) * (price.toDoubleOrNull() ?: 0.0)).toInt()} جنيه")
                        Button(onClick = { submitShipment() }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("حفظ الشحنة") }
                    }
                    "shift" -> {
                        Text("إدارة الوردية والسيارة", style = MaterialTheme.typography.titleLarge)
                        if (activeShift == null && session?.canUseGps != true) {
                            Text("صلاحية بدء الوردية ومشاركة الموقع غير مفعّلة لهذا الحساب. تواصل مع الإدارة.")
                        } else if (activeShift == null) {
                            ChoiceField("السيارة", vehicles, vehicle) { vehicle = it }
                            Field("قراءة العداد عند الاستلام", odometer) { odometer = it }
                            Field("الوقود عند الاستلام (%)", fuel) { fuel = it }
                            Field("حالة السيارة", condition) { condition = it }
                            Row {
                                Checkbox(consent, { consent = it })
                                Text("أوافق على مشاركة موقعي مع الإدارة أثناء الوردية")
                            }
                            Button(onClick = { startShift() }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("بدء الوردية") }
                        } else {
                            Text("السيارة: ${activeShift?.get("vehicle")?.jsonPrimitive?.contentOrNull.orEmpty()}")
                            Text("الوردية مفتوحة · خدمة GPS نشطة عند منح الصلاحية")
                            Field("قراءة العداد عند التسليم", endOdometer) { endOdometer = it }
                            Field("الوقود عند التسليم (%)", endFuel) { endFuel = it }
                            Field("حالة السيارة عند التسليم", endCondition) { endCondition = it }
                            Field("ملاحظات التسليم", endNote) { endNote = it }
                            Button(onClick = { finishShift() }, enabled = !busy,
                                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                                modifier = Modifier.fillMaxWidth()) { Text("إنهاء الوردية") }
                        }
                        OutlinedButton(onClick = { session?.let { refreshShift(it) } }, modifier = Modifier.fillMaxWidth()) { Text("تحديث حالة الوردية") }
                    }
                    else -> {
                        if (session?.canRecordCustody != true && session?.canRecordExpenses != true) {
                            Text("لا توجد لديك صلاحية تسجيل العهد أو المصروفات. تواصل مع الإدارة.")
                        } else {
                        if (kind == "c" && session?.canRecordCustody != true) kind = "x"
                        if (kind == "x" && session?.canRecordExpenses != true) kind = "c"
                        Text(if (kind == "c") "تسجيل عهدة مستلمة" else "تسجيل مصروف", style = MaterialTheme.typography.titleLarge)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (session?.canRecordCustody == true) FilterChip(selected = kind == "c", onClick = { kind = "c" }, label = { Text("عهدة") })
                            if (session?.canRecordExpenses == true) FilterChip(selected = kind == "x", onClick = { kind = "x" }, label = { Text("مصروف") })
                        }
                        Field("التاريخ (YYYY-MM-DD)", date) { date = it }
                        if (kind == "c") {
                            ChoiceField("مصدر العهدة", listOf("ow", "cl", "dr", "ot"), source) {
                                source = it
                                sourceName = ""
                            }
                            Text(when (source) { "ow" -> "الشركة"; "cl" -> "عميل"; "dr" -> "سائق آخر"; else -> "جهة أخرى" })
                            if (source == "cl") {
                                ChoiceField("اسم العميل", clients, sourceName) { sourceName = it }
                            } else if (source != "ow") {
                                Field(if (source == "dr") "اسم السائق (مطابق للسجل)" else "اسم الجهة", sourceName) { sourceName = it }
                            }
                        } else ChoiceField("بند المصروف", expenses, expense) { expense = it }
                        Field("المبلغ بالجنيه", amount) { amount = it }
                        Field("ملاحظة", note) { note = it }
                        Button(onClick = { submitEntry() }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("حفظ الحركة") }
                        }
                    }
                }
            }
            if (message.isNotBlank()) Text(message, color = MaterialTheme.colorScheme.primary)
            if (busy) LinearProgressIndicator(Modifier.fillMaxWidth())
        }
    }
}

@Composable
private fun Field(label: String, value: String, onValue: (String) -> Unit) {
    OutlinedTextField(value, onValue, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), singleLine = true)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ChoiceField(label: String, values: List<String>, selected: String, onSelect: (String) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = !expanded }) {
        OutlinedTextField(
            value = selected, onValueChange = {}, readOnly = true, label = { Text(label) },
            modifier = Modifier.menuAnchor().fillMaxWidth()
        )
        ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            values.forEach { value ->
                DropdownMenuItem(text = { Text(value) }, onClick = { onSelect(value); expanded = false })
            }
        }
    }
}

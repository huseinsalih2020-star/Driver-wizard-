package com.driverwizard.app.data

import java.math.BigDecimal
import java.time.LocalDate

object DriverFormValidation {
    private fun decimal(value: String): BigDecimal? = value.trim().toBigDecimalOrNull()
    private fun validDate(value: String): Boolean = runCatching { LocalDate.parse(value.trim()) }.isSuccess

    fun ledgerError(kind: String, date: String, amount: String, source: String, sourceName: String, expense: String, note: String): String? {
        if (!validDate(date)) return "أدخل تاريخًا صحيحًا بصيغة YYYY-MM-DD"
        val money = decimal(amount) ?: return "أدخل مبلغًا صحيحًا"
        if (money <= BigDecimal.ZERO) return "المبلغ يجب أن يكون أكبر من صفر"
        if (note.length > 500) return "الملاحظة تتجاوز الحد المسموح (500 حرف)"
        return when (kind) {
            "c" -> when (source) {
                "ow" -> null
                "cl", "dr", "ot" -> if (sourceName.isBlank()) "أدخل مصدر العهدة" else null
                else -> "مصدر العهدة غير صحيح"
            }
            "x" -> if (expense.isBlank()) "اختر بند المصروف" else null
            else -> "نوع الحركة غير صحيح"
        }
    }

    fun shipmentError(date: String, client: String, vehicle: String, item: String, trips: String, cubic: String, price: String): String? {
        if (!validDate(date)) return "أدخل تاريخًا صحيحًا بصيغة YYYY-MM-DD"
        if (client.isBlank() || vehicle.isBlank()) return "اختر العميل والسيارة"
        if (item !in setOf("رمل", "سن1", "سن2")) return "الصنف غير صحيح"
        val count = trips.trim().toIntOrNull() ?: return "أدخل عدد النقلات"
        if (count <= 0) return "عدد النقلات يجب أن يكون أكبر من صفر"
        val volume = decimal(cubic) ?: return "أدخل الكمية بالمتر المكعب"
        if (volume <= BigDecimal.ZERO) return "الكمية يجب أن تكون أكبر من صفر"
        val rate = decimal(price) ?: return "أدخل سعر المتر"
        if (rate < BigDecimal.ZERO) return "سعر المتر لا يمكن أن يكون سالبًا"
        return null
    }

    fun shiftStartError(vehicle: String, odometer: String, fuel: String): String? {
        if (vehicle.isBlank()) return "اختر السيارة"
        val reading = decimal(odometer) ?: return "أدخل قراءة العداد"
        if (reading < BigDecimal.ZERO) return "قراءة العداد لا يمكن أن تكون سالبة"
        return fuelError(fuel)
    }

    fun shiftEndError(startOdometer: String?, endOdometer: String, fuel: String): String? {
        val start = startOdometer?.let(::decimal)
        val end = decimal(endOdometer) ?: return "أدخل قراءة العداد عند التسليم"
        if (end < BigDecimal.ZERO) return "قراءة العداد لا يمكن أن تكون سالبة"
        if (start != null && end < start) return "قراءة التسليم لا يمكن أن تقل عن قراءة الاستلام"
        return fuelError(fuel)
    }

    private fun fuelError(value: String): String? {
        if (value.isBlank()) return null
        val fuel = decimal(value) ?: return "أدخل نسبة وقود صحيحة"
        return if (fuel < BigDecimal.ZERO || fuel > BigDecimal(100)) "نسبة الوقود يجب أن تكون بين 0 و100" else null
    }
}

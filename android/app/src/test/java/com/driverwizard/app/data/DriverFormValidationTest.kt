package com.driverwizard.app.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DriverFormValidationTest {
    @Test fun custodyRequiresPositiveAmountAndSource() {
        assertNull(DriverFormValidation.ledgerError("c", "2026-12-28", "1250.50", "cl", "عميل تجريبي", "", ""))
        assertEquals("أدخل مصدر العهدة", DriverFormValidation.ledgerError("c", "2026-12-28", "1250", "dr", "", "", ""))
        assertEquals("المبلغ يجب أن يكون أكبر من صفر", DriverFormValidation.ledgerError("c", "2026-12-28", "0", "ow", "", "", ""))
    }

    @Test fun expenseRequiresAnExpenseItem() {
        assertEquals("اختر بند المصروف", DriverFormValidation.ledgerError("x", "2026-12-28", "80", "ow", "", "", ""))
        assertNull(DriverFormValidation.ledgerError("x", "2026-12-28", "80", "ow", "", "وقود", ""))
    }

    @Test fun shipmentRejectsInvalidQuantitiesAndAcceptsZeroPrice() {
        assertNull(DriverFormValidation.shipmentError("2026-12-28", "عميل", "س-123", "رمل", "2", "24", "0"))
        assertEquals("عدد النقلات يجب أن يكون أكبر من صفر", DriverFormValidation.shipmentError("2026-12-28", "عميل", "س-123", "رمل", "0", "24", "10"))
        assertEquals("الصنف غير صحيح", DriverFormValidation.shipmentError("2026-12-28", "عميل", "س-123", "أسمنت", "2", "24", "10"))
    }

    @Test fun shiftValidatesFuelAndMonotonicOdometer() {
        assertNull(DriverFormValidation.shiftStartError("س-123", "1200", "75"))
        assertEquals("نسبة الوقود يجب أن تكون بين 0 و100", DriverFormValidation.shiftStartError("س-123", "1200", "101"))
        assertEquals("قراءة التسليم لا يمكن أن تقل عن قراءة الاستلام", DriverFormValidation.shiftEndError("1200", "1199", "50"))
        assertNull(DriverFormValidation.shiftEndError("1200", "1225", "45"))
    }

    @Test fun datesMustBeIsoCalendarDates() {
        assertEquals("أدخل تاريخًا صحيحًا بصيغة YYYY-MM-DD", DriverFormValidation.ledgerError("c", "2026-02-30", "10", "ow", "", "", ""))
    }
}

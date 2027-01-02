import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

const app = readFileSync(new URL("../assets/js/core.js", import.meta.url), "utf8");
const start = app.indexOf("function jl(){");
const end = app.indexOf("\nfunction acc()", start);
assert.ok(start >= 0 && end > start, "Could not locate the accounting journal generator.");
const source = app.slice(start, end);
const journal = runInNewContext(source + "\njl", {
  st: {
    ship: [["2027-01-02", "عميل تجريبي", "رمل", "رمل", 101, "سائق تجريبي", "سيارة 1", 1, 10, 50]],
    led: [
      { d: "2027-01-03", k: "c", dr: "سائق تجريبي", a: 100, s: "ow", n: "", g: "ow", gn: "" },
      { d: "2027-01-04", k: "x", dr: "سائق تجريبي", a: 25, c: "وقود", t: "", v: "" }
    ],
    pay: [{ d: "2027-01-05", client: "عميل تجريبي", method: "نقدي", a: 30, note: "" }],
    inp: { "سائق تجريبي": { d: 100, a: 50, b: 20, o: 10, e: [5] } },
    adv: { "عميل تجريبي": 40 },
    m: { ex: ["وقود"] }
  },
  SN: { ow: "الشركة" },
  cost: row => Number(row[8]) * Number(row[9])
});

const rows = journal();
assert.ok(rows.length >= 7, "Expected dated activity and opening entries.");
assert.ok(rows.some(row => row.m.startsWith("شحنة رقم") && row.d === "2027-01-02"), "Shipment must retain its transaction date.");
assert.ok(rows.some(row => row.m.startsWith("عهدة") && row.d === "2027-01-03"), "Custody must retain its transaction date.");
assert.ok(rows.some(row => row.m.startsWith("مصروف ") && row.d === "2027-01-04"), "Expense must retain its transaction date.");
assert.ok(rows.some(row => row.m.startsWith("تحصيل من") && row.d === "2027-01-05"), "Client receipt must retain its transaction date.");

const openingRows = rows.filter(row =>
  row.m.startsWith("رصيد افتتاحي") ||
  row.m.startsWith("مصروفات إجمالية") ||
  row.m.startsWith("دفعات بدون تاريخ")
);
assert.equal(openingRows.length, 3, "Expected opening custody, opening expenses, and undated client advances.");
assert.ok(openingRows.every(row => row.d === ""), "Opening balances must remain undated and outside period movements.");

for (const row of rows) {
  const debit = row.l.reduce((sum, line) => sum + Number(line[1] || 0), 0);
  const credit = row.l.reduce((sum, line) => sum + Number(line[2] || 0), 0);
  assert.ok(Math.abs(debit - credit) < 0.000001, "Unbalanced journal entry: " + row.m);
}

console.log("Accounting regression checks passed: dated movements, undated opening balances, and double-entry balance.");

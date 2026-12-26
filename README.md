# تجميع العهدة لكل سواق والسيارات — نسخة Supabase

تطبيق ويب ثابت (`index.html`) يقرأ ويكتب في قاعدة بيانات Supabase بعد تسجيل الدخول باسم مستخدم وكلمة سر.

## النشر
1. ارفع `index.html` إلى المستودع (يستبدل النسخة القديمة) وفعّل GitHub Pages: Deploy from a branch ← `main` / `(root)`.
2. ادخل بحساب المدير `admin`، ثم من تبويب «الإدارة ← المستخدمون» غيّر كلمة السر وأضف الفريق.
3. من Supabase ← Authentication عطّل «Allow new users to sign up».

## الميزات الجديدة
- تنبيهات العهد (تجاوز أو استهلاك 80% فأكثر)، وتبديل المظهر، والطباعة، ووقت آخر تحديث.
- فلتر تاريخ في لوحة التحكم.
- ترتيب جداول السواقين والشحنات، وصفحات للشحنات (50 في الصفحة)، وتحديد وحذف جماعي.
- تصدير ملفات Excel (xlsx) من كل الشاشات، وزر «تصدير كل البيانات» في لوحة التحكم (بدون مكتبات خارجية). النسخة الكاملة للحفظ والرجوع إليها، ولا يوجد استيراد تلقائي منها.
- طباعة إقرار تصفية العهدة من صفحة السائق.
- سعر المتر الافتراضي = آخر سعر لنفس العميل ونفس الصنف، وإن لم يوجد يطلب كتابته.
- نموذج إضافة الشحنة يبقى مفتوحًا ويتذكر آخر اختيارات.
- النصوص القادمة من قاعدة البيانات لا يمكن أن تُنفَّذ ككود داخل الصفحة.
- تحصيلات العملاء بتاريخ (من «السيارات والعملاء»): تسجيل وحذف وفلترة حسب العميل وتصدير، وزر «كشف» يفتح كشف حساب العميل.
- صافي مستحق العميل = قيمة الشحنات − (دفعات بدون تاريخ + ما استلمه السواقين منه + التحصيلات المباشرة). ويظهر إجماليه في لوحة التحكم.
- التحصيلات تدخل في كشف الحساب وميزان المراجعة ومراكز التتبع والنسخة الكاملة.

## بوابة السائق (جاهزة لاختبار التكامل)
- دور `driver` مخصص لإدخال العهدة المستلمة والمصروفات فقط من شاشة مستقلة.
- اسم السائق يُؤخذ من حساب الدخول ويجب أن يطابق حرفيًا قيمة `drivers.name`.
- بنود المصروفات تُحمّل من `expense_items` ولا يُسمح للسائق بإنشاء بنود جديدة.
- لا تُحمّل بوابة السائق بيانات الشحنات أو العملاء أو المستخدمين، ولا تعرض سجل الحركات.
- **حالة RLS:** أكد المسؤول اعتماد سياسات RLS. يظل اختبارها من جلسة `authenticated` بحساب سائق فعلي شرطًا قبل الاستخدام التشغيلي؛ نجاح CI لا يختبر سياسات Supabase.
- ملف `supabase/driver-portal-preflight.sql` للقراءة فقط. شغّله في Supabase SQL Editor واحتفظ بنتائج السياسات والدوال والقيود قبل إعداد أي migration.
- لا تشغّل أي SQL يغيّر السياسات أو القيود قبل مراجعة نتائج الفحص؛ لا يحتوي ملف preflight على أوامر تعديل.

## قاعدة البيانات
تحتاج التحصيلات جدول `client_payments`. **إن كنت شغّلت الأمر من قبل فلا تشغّله مرة أخرى.** وعند إنشاء مشروع جديد يُشغَّل في SQL Editor بعد بقية الجداول:

```sql
-- تحصيلات العملاء بتاريخ: يضيف جدولًا جديدًا فقط ولا يغيّر البيانات القديمة
create table public.client_payments (
  id         bigint generated always as identity primary key,
  paid_on    date not null,
  client     text not null references public.clients(name) on update cascade,
  amount     numeric(14,2) not null check (amount > 0),
  method     text,
  note       text,
  created_by text default (auth.jwt() ->> 'email'),
  created_at timestamptz not null default now()
);

alter table public.client_payments enable row level security;

create policy client_payments_read on public.client_payments
  for select to authenticated
  using (exists (select 1 from public.team_members t
                 where t.email = auth.jwt() ->> 'email'));

create policy client_payments_write on public.client_payments
  for all to authenticated
  using (exists (select 1 from public.team_members t
                 where t.email = auth.jwt() ->> 'email'
                   and t.role::text in ('owner','editor')))
  with check (exists (select 1 from public.team_members t
                 where t.email = auth.jwt() ->> 'email'
                   and t.role::text in ('owner','editor')));

grant select, insert, update, delete on public.client_payments to authenticated;
```

## ملاحظات
- المفتاح العام (Publishable key) مضمّن في أول الملف داخل `SB_KEY`، وهو آمن لأن الحماية بقواعد RLS. لا تضع مفتاح `secret` أو `service_role` أبدًا.
- الأدوار: owner (كل شيء مع إدارة المستخدمين)، editor (إضافة وتعديل وحذف)، viewer (قراءة فقط)، driver (بوابة إدخال العهد والمصروفات فقط؛ تخضع صلاحياته الفعلية لـ RLS).
- كلمة السر من 4 أحرف على الأقل، ويُفضّل 6 فأكثر.

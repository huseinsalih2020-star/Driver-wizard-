# تجميع العهدة لكل سواق والسيارات — نسخة Supabase

تطبيق ويب ثابت (`index.html`) يقرأ ويكتب في قاعدة بيانات Supabase بعد تسجيل الدخول باسم مستخدم وكلمة سر.

## الإعداد
1. افتح `index.html` وابحث عن `PASTE_PUBLISHABLE_KEY_HERE` واستبدله بالمفتاح العام (Publishable key) من Supabase ← Project Settings ← API Keys.
   المفتاح العام آمن داخل الصفحة بفضل قواعد RLS. لا تضع مفتاح `service_role` أبدًا.
2. ارفع `index.html` إلى المستودع (يستبدل النسخة القديمة) وفعّل GitHub Pages: Deploy from a branch ← `main` / `(root)`.
3. ادخل بالمستخدم `admin` وكلمة السر المؤقتة، ثم من تبويب «الإدارة ← المستخدمون» غيّر كلمة السر وأضف الفريق.
4. من Supabase ← Authentication عطّل «Allow new users to sign up».

## الأدوار
- owner: كل شيء مع إدارة المستخدمين.
- editor: إضافة وتعديل وحذف البيانات.
- viewer: قراءة فقط.

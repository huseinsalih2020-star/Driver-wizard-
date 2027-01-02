import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appFiles = ["core.js", "auth.js", "driver-portal.js", "gps.js"];
const appSources = appFiles.map(file => readFileSync(new URL("../assets/js/" + file, import.meta.url), "utf8"));
const appSource = appSources.join("\n");
const driverRlsMigration = readFileSync(new URL("../supabase/migrations/20261228000310_allow_server_stamped_driver_entries.sql", import.meta.url), "utf8");
const driverShipmentMigration = readFileSync(new URL("../supabase/migrations/20261228021500_driver_shipment_entry.sql", import.meta.url), "utf8");
const driverCustodySourceMigration = readFileSync(new URL("../supabase/migrations/20261228001155_driver_custody_source.sql", import.meta.url), "utf8");
const driverPermissionsMigration = readFileSync(new URL("../supabase/migrations/20270102010000_per_user_driver_permissions.sql", import.meta.url), "utf8");
const atomicOpeningMigration = readFileSync(new URL("../supabase/migrations/20270102030000_atomic_driver_opening_save.sql", import.meta.url), "utf8");
const shipmentPermissionsMigration = readFileSync(new URL("../supabase/migrations/20270102040000_driver_shipment_permissions_and_cancellation.sql", import.meta.url), "utf8");
assert.equal(appSources.length, 4, "All four application modules must be present.");
assert.match(html, /assets\/css\/app\.css/, "Application stylesheet must be externalized.");
for (const file of appFiles) assert.ok(html.includes("./assets/js/" + file), "Missing application asset reference: " + file);
assert.doesNotMatch(html, /<script defer>\s*[\s\S]*?<\/script>/i, "Application code must not remain inline.");
for (const [index, source] of appSources.entries()) {
  new Script(source, { filename: "assets/js/" + appFiles[index] });
}
assert.match(appSources[0], /function setLoading\(b\)\{const login=\$\('#lg'\);\$\('#ld'\)\.hidden=!b\|\|!!\(login&&!login\.hidden\)\}/, "Loading overlay must not cover an interactive login form.");
const loginCss = readFileSync(new URL("../assets/css/app.css", import.meta.url), "utf8");
assert.match(loginCss, /#lg\{position:fixed;inset:0;z-index:60;/, "Login overlay must remain above the loading overlay.");
const orderedScripts = appFiles.map(file => html.indexOf('./assets/js/' + file));
assert.ok(orderedScripts.every((position, index) => position >= 0 && (index === 0 || position > orderedScripts[index - 1])), "Application scripts must load in dependency order.");
assert.equal((html.match(/<script defer src=\"\.\/assets\/js\//g) || []).length, appFiles.length, "All application scripts must use deferred loading.");

const forbiddenSecrets = [
  /sb_secret_[A-Za-z0-9_-]+/i,
  /github_pat_[A-Za-z0-9_]+/i,
  /service_role\s*[:=]\s*["'][^"']{12,}["']/i,
  /SUPABASE_SERVICE_ROLE_KEY\s*=/i
];

for (const pattern of forbiddenSecrets) {
  assert.equal(pattern.test(appSource), false, "Potential privileged credential found: " + pattern);
}

assert.match(appSource, /sb_publishable_[A-Za-z0-9_-]+/, "Expected a Supabase publishable key configuration.");
assert.match(appSource, /auth\.signInWithPassword\s*\(/, "Supabase password sign-in flow is missing.");

assert.ok(appSource.includes("replace(/&/g,'&amp;')"), "HTML output encoding must escape ampersands.");
assert.ok(appSource.includes("replace(/</g,'&lt;')"), "HTML output encoding must escape angle brackets.");
assert.match(appSource, /const canWrite=\(\)=>!!CU&&\['owner','editor'\]\.includes\(CU\.role\)/, "Application write-role guard is missing.");
assert.match(appSource, /const canManageUsers=\(\)=>!!CU&&CU\.role==='owner'/, "Owner-only user-management guard is missing.");
assert.match(appSource, /\['owner','editor','viewer','driver'\]\.map\(r=>/, "Owner user creation must offer the restricted driver role.");
assert.match(appSource, /async function run\(fn,m\)\{if\(!canWrite\(\)\)/, "Write operations must pass through the role guard.");
assert.match(appSource, /p_driver:r==='driver'\?d:null/, "Driver account creation must pass the selected driver to the existing RPC.");
assert.match(appSource, /if\(r==='driver'&&!d\)/, "Driver account creation must require an explicit driver binding.");
assert.match(appSource, /select\('username,role,driver_name,allow_custody,allow_expenses,allow_gps,allow_shipments,allow_cancel_shipments'\)/, "Authenticated team member context must include individual driver permissions.");
assert.match(appSource, /async function saveOpen\(n\)\{if\(!canWrite\(\)\)/, "Opening-balance writes must enforce the role guard.");

assert.match(appSource, /if\(!CU\|\|CU\.role!=='driver'\)return loadAllOriginal\(\)/, "Driver role must use the restricted data loader.");
assert.match(appSource, /sb\.from\('drivers'\)\.select\('name'\)\.eq\('name',CU\.driver_name\)/, "Driver identity must resolve through the authenticated team member driver_name binding.");
assert.match(appSource, /sb\.from\('expense_items'\)\.select\('name,sort_order'\)/, "Driver expense choices must come from existing expense items.");
assert.match(appSource, /driver:CU\.driver_name/, "Driver ledger entries must use the authenticated driver_name binding.");
assert.match(appSource, /const row=\{entry_date:date,kind:kind,driver:CU\.driver_name,amount:amount,note:note\|\|null\}/, "Driver submissions must bind the authenticated driver_name and submitted fields.");
assert.match(appSource, /sb\.from\('ledger'\)\.insert\(row\)/, "Driver portal must submit ledger entries.");
const driverPortal = appSource.split("/* واجهة السائق: الإدخال فقط؛ فرض الصلاحيات النهائي يتطلب RLS */")[1]?.split("/* Driver shifts + consent-based mobile GPS.")[0] ?? "";
assert.ok(driverPortal.length > 0, "Driver portal implementation must be present.");
assert.doesNotMatch(driverPortal, /\.from\(['"](?:client_payments|client_advances|team_members)['"]\)/, "Driver portal must not query unrelated business or user data.");
assert.match(driverPortal, /\.from\(['"]shipments['"]\)\.insert\(/, "Driver portal must insert shipment rows.");
assert.match(driverPortal, /\.from\(['"]shipments['"]\)\.select\s*\(/, "Driver portal must read its own shipment cancellation history.");
assert.match(driverPortal, /\.from\(['"]shipments['"]\)\.update\s*\(/, "Driver portal must soft-cancel shipments with an audit reason.");
assert.doesNotMatch(driverPortal, /\.from\(['"]shipments['"]\)\.delete\s*\(/, "Driver portal must never hard-delete shipments.");
assert.doesNotMatch(driverPortal, /\.from\(['"]ledger['"]\)\.(?:update|delete)\s*\(/, "Driver portal must not update or delete ledger entries.");
assert.match(driverPortal, /!expenseItems\.some\(x=>O\(x\)===exp\)/, "Driver expenses must use an existing expense item.");
assert.match(driverPortal, /driver-source/, "Driver custody entries must capture the source.");
assert.match(driverPortal, /driver-shipment-client/, "Driver shipment entries must capture a customer.");
assert.match(driverPortal, /driver-shipment-vehicle/, "Driver shipment entries must capture a vehicle.");
assert.match(driverPortal, /const canRegister=!!\(CU\.allow_custody\|\|CU\.allow_expenses\|\|CU\.allow_shipments\)/, "The transaction entry panel must be hidden when a driver has no transaction permissions.");
assert.match(driverPortal, /\(canRegister\?\x27<section class="driver-panel"><h2>تسجيل حركة جديدة/, "GPS-only and cancellation-only drivers must not see an empty transaction form.");
assert.match(driverShipmentMigration, /create policy drivers_insert_shipments[\s\S]*?for insert to authenticated/i, "Drivers must have a scoped shipment INSERT policy.");
assert.match(driverShipmentMigration, /driver = \(select private\.my_driver\(\)\)/, "Driver shipments must be bound to the authenticated driver's identity.");
assert.match(driverShipmentMigration, /create policy drivers_read_clients/i, "Drivers must be able to select registered clients.");
assert.match(driverShipmentMigration, /create policy drivers_read_vehicles/i, "Drivers must be able to select registered vehicles.");
assert.match(driverShipmentMigration, /shipments_assign_serial/i, "Shipment serials must be generated centrally.");
assert.match(driverCustodySourceMigration, /source_type = any \(array\['ow'::text, 'cl'::text, 'dr'::text, 'ot'::text\]\)/i, "Driver custody source must support company, client, driver, and other.");
assert.match(driverCustodySourceMigration, /created_by = \(select auth\.uid\(\)\)/, "Custody entries must remain bound to the authenticated user.");
assert.match(driverPortal, /document\.body\.dataset\.role=CU\?CU\.role:''/, "Leaving the driver portal must restore the active role state.");
assert.match(appSource, /sb\.auth\.signOut\(\)/, "The visible logout control must sign out from Supabase.");
assert.match(appSource, /showLogin\('تم تسجيل الخروج'\)/, "Successful logout must return to the login screen.");
assert.doesNotMatch(appSource, /\$\('#rs'\)\.onclick=e=>\{const b=e\.target;if\(b\.dataset\.c\)/, "The logout control must not reset application data instead of signing out.");
assert.doesNotMatch(appSource, /alter\s+table/i, "The application must not instruct users to alter the database.");

assert.match(driverRlsMigration, /create policy editors_insert on public\.ledger[\s\S]*?for insert to authenticated/i, "Ledger must use the consolidated authenticated INSERT policy.");
assert.match(driverRlsMigration, /driver = \(select private\.my_driver\(\)\)/, "Driver inserts must be bound to the authenticated driver's linked identity.");
assert.match(driverRlsMigration, /created_by = \(select auth\.uid\(\)\)/, "Driver inserts must be bound to the authenticated user ID.");
assert.doesNotMatch(driverRlsMigration, /entered_by\s*=/, "The BEFORE INSERT trigger owns entered_by stamping; do not check it before trigger execution.");
assert.match(driverRlsMigration, /kind = 'c'[\s\S]*?kind = 'x'/, "Driver policy must allow only the custody and expense entry shapes.");
assert.doesNotMatch(driverRlsMigration, /create policy driver_portal_insert/i, "Do not add a second permissive ledger INSERT policy.");
assert.match(appSource, /ok=d=>!!d&&\(!AA\.f\|\|d>=AA\.f\)/, "Undated opening balances must not enter period movements.");
assert.match(appSource, /J\.filter\(e=>!e\.d\|\|\(AA\.f&&e\.d<AA\.f\)\)/, "Undated opening balances must remain in pre-period balances.");
assert.match(appSource, /Object\.values\(B\)\.concat\(Object\.values\(T\)\)/, "Closing balances must combine opening and period movements.");
assert.match(appSource, /Rv-Ex/, "Operating result must be derived from transport revenue less recorded transport expenses.");


assert.match(appSource, /data-uperm=/, "Owner user management must expose individual driver permission controls.");
assert.match(appSource, /data-perm="allow_custody"/, "Custody permission control is missing.");
assert.match(appSource, /data-perm="allow_expenses"/, "Expense permission control is missing.");
assert.match(appSource, /data-perm="allow_gps"/, "GPS permission control is missing.");
assert.match(appSource, /data-perm="allow_shipments"/, "Shipment creation permission control is missing.");
assert.match(appSource, /data-perm="allow_cancel_shipments"/, "Shipment cancellation permission control is missing.");
assert.match(appSource, /driver_has_permission|allow_custody/, "Driver portal must consume server-managed permission fields.");
assert.match(driverPermissionsMigration, /allow_custody boolean not null default true/i, "Existing driver custody access must be preserved during migration.");
assert.match(driverPermissionsMigration, /alter column allow_custody set default false/i, "New driver accounts must default to no custody permission.");
assert.match(driverPermissionsMigration, /alter column allow_expenses set default false/i, "New driver accounts must default to no expense permission.");
assert.match(driverPermissionsMigration, /alter column allow_gps set default false/i, "New driver accounts must default to no GPS permission.");
assert.match(driverPermissionsMigration, /create or replace function private\.driver_has_permission/i, "RLS must resolve permissions server-side.");
assert.match(driverPermissionsMigration, /and \(select private\.driver_has_permission\('custody'\)\)/i, "Custody inserts must be checked by RLS.");
assert.match(driverPermissionsMigration, /source_type = any \(array\['ow'::text, 'cl'::text, 'dr'::text, 'ot'::text\]\)/i, "Per-driver permission policy must preserve all four custody sources.");
assert.doesNotMatch(driverPermissionsMigration, /entered_by\s+is\s+null/i, "The BEFORE INSERT trigger must stamp entered_by before persistence.");
assert.match(driverPermissionsMigration, /and \(select private\.driver_has_permission\('expenses'\)\)/i, "Expense inserts must be checked by RLS.");
assert.match(driverPermissionsMigration, /and \(select private\.driver_has_permission\('gps'\)\)/i, "GPS writes must be checked by RLS.");
assert.match(driverPermissionsMigration, /ended_at is not null or \(select private\.driver_has_permission\('gps'\)\)/i, "Drivers must be able to close an already-open shift after GPS revocation.");

assert.ok(appSource.includes("sb.rpc('app_save_driver_opening'"), "Opening balances must be saved through one atomic Supabase RPC.");
assert.ok(!appSource.includes("sb.from('driver_openings').upsert"), "Opening balances must not be split across client-side writes.");
assert.ok(!appSource.includes("sb.from('opening_expenses').upsert"), "Opening expenses must share the atomic RPC transaction.");
assert.match(atomicOpeningMigration, /security invoker/i, "Atomic opening RPC must execute with caller privileges.");
assert.ok(atomicOpeningMigration.includes("private.team_role() not in ('owner', 'editor')"), "Atomic opening RPC must enforce owner/editor roles.");
assert.ok(atomicOpeningMigration.includes("revoke all on function public.app_save_driver_opening") && atomicOpeningMigration.includes("from public, anon"), "Atomic opening RPC must not be executable by public or anon.");
assert.ok(atomicOpeningMigration.includes("grant execute on function public.app_save_driver_opening") && atomicOpeningMigration.includes("to authenticated"), "Atomic opening RPC must be executable by authenticated users.");
assert.ok(atomicOpeningMigration.includes("on conflict (driver) do update"), "Driver opening row must be idempotently upserted.");
assert.ok(atomicOpeningMigration.includes("on conflict (driver, item) do update"), "Opening expense rows must be idempotently upserted.");

assert.match(shipmentPermissionsMigration, /allow_shipments boolean not null default true/i, "Existing driver shipment creation must be preserved during migration.");
assert.match(shipmentPermissionsMigration, /alter column allow_shipments set default false/i, "New accounts must default to no shipment creation permission.");
assert.match(shipmentPermissionsMigration, /driver_has_permission\('shipments'\)/i, "Shipment creation must be enforced by RLS.");
assert.match(shipmentPermissionsMigration, /driver_has_permission\('cancel_shipments'\)/i, "Shipment cancellation must be enforced by RLS.");
assert.match(shipmentPermissionsMigration, /driver_read_own_shipments/i, "Drivers may read only their own shipment history.");
assert.match(shipmentPermissionsMigration, /driver_cancel_own_shipments/i, "Drivers may cancel only their own shipments.");
assert.match(shipmentPermissionsMigration, /guard_driver_shipment_cancellation/i, "A database trigger must prevent edits to shipment business fields during cancellation.");
assert.match(shipmentPermissionsMigration, /cancellation_reason/i, "Cancellation must preserve a reason for audit.");
console.log("Quality checks passed: " + appSources.length + " external application script(s) parsed; privileged-secret scan clean.");

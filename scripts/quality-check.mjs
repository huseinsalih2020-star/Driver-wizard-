import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const driverRlsMigration = readFileSync(new URL("../supabase/migrations/20261228000310_allow_server_stamped_driver_entries.sql", import.meta.url), "utf8");
const driverShipmentMigration = readFileSync(new URL("../supabase/migrations/20261228021500_driver_shipment_entry.sql", import.meta.url), "utf8");
const driverCustodySourceMigration = readFileSync(new URL("../supabase/migrations/20261228001155_driver_custody_source.sql", import.meta.url), "utf8");
const driverPermissionsMigration = readFileSync(new URL('../supabase/migrations/20270102000000_per_driver_feature_permissions.sql', import.meta.url), 'utf8');
const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim());

assert.ok(inlineScripts.length > 0, "No inline application scripts were found.");

for (const [index, [, , source]] of inlineScripts.entries()) {
  new Script(source, { filename: "index.html:inline-script-" + (index + 1) });
}

const forbiddenSecrets = [
  /sb_secret_[A-Za-z0-9_-]+/i,
  /github_pat_[A-Za-z0-9_]+/i,
  /service_role\s*[:=]\s*["'][^"']{12,}["']/i,
  /SUPABASE_SERVICE_ROLE_KEY\s*=/i
];

for (const pattern of forbiddenSecrets) {
  assert.equal(pattern.test(html), false, "Potential privileged credential found: " + pattern);
}

assert.match(html, /sb_publishable_[A-Za-z0-9_-]+/, "Expected a Supabase publishable key configuration.");
assert.match(html, /auth\.signInWithPassword\s*\(/, "Supabase password sign-in flow is missing.");

assert.ok(html.includes("replace(/&/g,'&amp;')"), "HTML output encoding must escape ampersands.");
assert.ok(html.includes("replace(/</g,'&lt;')"), "HTML output encoding must escape angle brackets.");
assert.match(html, /const canWrite=\(\)=>!!CU&&\['owner','editor'\]\.includes\(CU\.role\)/, "Application write-role guard is missing.");
assert.match(html, /const canManageUsers=\(\)=>!!CU&&CU\.role==='owner'/, "Owner-only user-management guard is missing.");
assert.match(html, /\['owner','editor','viewer','driver'\]\.map\(r=>/, "Owner user creation must offer the restricted driver role.");
assert.match(html, /async function run\(fn,m\)\{if\(!canWrite\(\)\)/, "Write operations must pass through the role guard.");
assert.match(html, /app_create_driver_user_with_permissions/, 'Driver account creation must use the permission-aware RPC.');
assert.match(html, /app_update_driver_permissions/, 'Existing driver permissions must be editable by the owner.');
assert.match(html, /can_record_custody,can_record_expenses,can_use_gps/, 'User management must load all per-driver permission flags.');
assert.match(html, /if\(r==='driver'&&!d\)/, "Driver account creation must require an explicit driver binding.");
assert.match(html, /select\('username,role,driver_name,email,can_record_custody,can_record_expenses,can_use_gps'\)/, 'Authenticated team member context must include driver identity and permissions.');
assert.match(html, /async function saveOpen\(n\)\{if\(!canWrite\(\)\)/, "Opening-balance writes must enforce the role guard.");

assert.match(html, /if\(!CU\|\|CU\.role!=='driver'\)return loadAllOriginal\(\)/, "Driver role must use the restricted data loader.");
assert.match(html, /sb\.from\('drivers'\)\.select\('name'\)\.eq\('name',CU\.driver_name\)/, "Driver identity must resolve through the authenticated team member driver_name binding.");
assert.match(html, /sb\.from\('expense_items'\)\.select\('name,sort_order'\)/, "Driver expense choices must come from existing expense items.");
assert.match(html, /driver:CU\.driver_name/, "Driver ledger entries must use the authenticated driver_name binding.");
assert.match(html, /const row=\{entry_date:date,kind:kind,driver:CU\.driver_name,amount:amount,note:note\|\|null\}/, "Driver submissions must bind the authenticated driver_name and submitted fields.");
assert.match(html, /sb\.from\('ledger'\)\.insert\(row\)/, "Driver portal must submit ledger entries.");
const driverPortal = html.split("/* واجهة السائق: الإدخال فقط؛ فرض الصلاحيات النهائي يتطلب RLS */")[1]?.split("</script>")[0] ?? "";
assert.ok(driverPortal.length > 0, "Driver portal implementation must be present.");
assert.doesNotMatch(driverPortal, /\.from\(['"](?:client_payments|client_advances)['"]\)/, "Driver portal must not query unrelated business data.");
assert.match(html, /from\('team_members'\)\.select\('role,can_use_gps'\)/, "Driver portal must recheck GPS permission and role before sending location.");
assert.match(driverPortal, /from\('team_members'\)\.select\('role,can_record_custody,can_record_expenses'\)/, "Driver portal must recheck ledger permissions and role before recording.");
assert.match(driverPortal, /\.from\(['"]shipments['"]\)\.insert\(/, "Driver portal must insert shipment rows.");
assert.doesNotMatch(driverPortal, /\.from\(['"]shipments['"]\)\.(?:select|update|delete)\s*\(/, "Driver portal must not read, update, or delete shipment rows.");
assert.doesNotMatch(driverPortal, /\.from\(['"]ledger['"]\)\.(?:update|delete)\s*\(/, "Driver portal must not update or delete ledger entries.");
assert.match(driverPortal, /!expenseItems\.some\(x=>O\(x\)===exp\)/, "Driver expenses must use an existing expense item.");
assert.match(driverPortal, /driver-source/, "Driver custody entries must capture the source.");
assert.match(driverPortal, /can_record_custody===true/, 'Web driver portal must hide custody entry when permission is disabled.');
assert.match(driverPortal, /can_record_expenses===true/, 'Web driver portal must hide expense entry when permission is disabled.');
assert.match(html, /CU\.can_use_gps!==true/, 'Web driver portal must stop GPS when permission is disabled.');
assert.match(driverPortal, /driver-shipment-client/, "Driver shipment entries must capture a customer.");
assert.match(driverPortal, /driver-shipment-vehicle/, "Driver shipment entries must capture a vehicle.");
assert.match(driverShipmentMigration, /create policy drivers_insert_shipments[\s\S]*?for insert to authenticated/i, "Drivers must have a scoped shipment INSERT policy.");
assert.match(driverShipmentMigration, /driver = \(select private\.my_driver\(\)\)/, "Driver shipments must be bound to the authenticated driver's identity.");
assert.match(driverShipmentMigration, /create policy drivers_read_clients/i, "Drivers must be able to select registered clients.");
assert.match(driverShipmentMigration, /create policy drivers_read_vehicles/i, "Drivers must be able to select registered vehicles.");
assert.match(driverShipmentMigration, /shipments_assign_serial/i, "Shipment serials must be generated centrally.");
assert.match(driverCustodySourceMigration, /source_type = any \(array\['ow'::text, 'cl'::text, 'dr'::text, 'ot'::text\]\)/i, "Driver custody source must support company, client, driver, and other.");
assert.match(driverCustodySourceMigration, /created_by = \(select auth\.uid\(\)\)/, "Custody entries must remain bound to the authenticated user.");
assert.match(driverPermissionsMigration, /can_record_custody boolean not null default false/, 'New drivers must default to no custody permission.');
assert.match(driverPermissionsMigration, /can_record_expenses boolean not null default false/, 'New drivers must default to no expense permission.');
assert.match(driverPermissionsMigration, /can_use_gps boolean not null default false/, 'New drivers must default to no GPS permission.');
assert.match(driverPermissionsMigration, /private\.driver_has_permission\('custody'\)/, 'Custody permission must be enforced by RLS.');
assert.match(driverPermissionsMigration, /private\.driver_has_permission\('expense'\)/, 'Expense permission must be enforced by RLS.');
assert.match(driverPermissionsMigration, /private\.driver_has_permission\('gps'\)/, 'GPS permission must be enforced by RLS.');
assert.match(driverPermissionsMigration, /app_create_driver_user_with_permissions/, 'The secure create-user RPC must persist selected permissions.');
assert.match(driverPermissionsMigration, /app_update_driver_permissions/, 'The secure update-permissions RPC must be present.');
assert.doesNotMatch(driverPermissionsMigration, /entered_by\s+is\s+null/i, 'Ledger permission policy must remain compatible with the server-side entered_by trigger.');
assert.match(driverPortal, /document\.body\.dataset\.role=CU\?CU\.role:''/, "Leaving the driver portal must restore the active role state.");
assert.match(html, /sb\.auth\.signOut\(\)/, "The visible logout control must sign out from Supabase.");
assert.match(html, /showLogin\('تم تسجيل الخروج'\)/, "Successful logout must return to the login screen.");
assert.doesNotMatch(html, /\$\('#rs'\)\.onclick=e=>\{const b=e\.target;if\(b\.dataset\.c\)/, "The logout control must not reset application data instead of signing out.");
assert.doesNotMatch(html, /alter\s+table/i, "The application must not instruct users to alter the database.");

assert.match(driverRlsMigration, /create policy editors_insert on public\.ledger[\s\S]*?for insert to authenticated/i, "Ledger must use the consolidated authenticated INSERT policy.");
assert.match(driverRlsMigration, /driver = \(select private\.my_driver\(\)\)/, "Driver inserts must be bound to the authenticated driver's linked identity.");
assert.match(driverRlsMigration, /created_by = \(select auth\.uid\(\)\)/, "Driver inserts must be bound to the authenticated user ID.");
assert.doesNotMatch(driverRlsMigration, /entered_by\s*=/, "The BEFORE INSERT trigger owns entered_by stamping; do not check it before trigger execution.");
assert.match(driverRlsMigration, /kind = 'c'[\s\S]*?kind = 'x'/, "Driver policy must allow only the custody and expense entry shapes.");
assert.doesNotMatch(driverRlsMigration, /create policy driver_portal_insert/i, "Do not add a second permissive ledger INSERT policy.");
assert.match(html, /ok=d=>!!d&&\(!AA\.f\|\|d>=AA\.f\)/, "Undated opening balances must not enter period movements.");
assert.match(html, /J\.filter\(e=>!e\.d\|\|\(AA\.f&&e\.d<AA\.f\)\)/, "Undated opening balances must remain in pre-period balances.");
assert.match(html, /Object\.values\(B\)\.concat\(Object\.values\(T\)\)/, "Closing balances must combine opening and period movements.");
assert.match(html, /Rv-Ex/, "Operating result must be derived from transport revenue less recorded transport expenses.");

console.log("Quality checks passed: " + inlineScripts.length + " inline script(s) parsed; privileged-secret scan clean.");

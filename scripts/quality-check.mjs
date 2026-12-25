import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim());

assert.ok(inlineScripts.length > 0, "No inline application scripts were found.");

for (const [index, [, , source]] of inlineScripts.entries()) {
  new Script(source, { filename: \`index.html:inline-script-\${index + 1}\` });
}

const forbiddenSecrets = [
  /sb_secret_[A-Za-z0-9_-]+/i,
  /github_pat_[A-Za-z0-9_]+/i,
  /service_role\s*[:=]\s*["'][^"']{12,}["']/i,
  /SUPABASE_SERVICE_ROLE_KEY\s*=/i
];

for (const pattern of forbiddenSecrets) {
  assert.equal(pattern.test(html), false, \`Potential privileged credential found: \${pattern}\`);
}

assert.match(html, /sb_publishable_[A-Za-z0-9_-]+/, "Expected a Supabase publishable key configuration.");
assert.match(html, /auth\.signInWithPassword\s*\(/, "Supabase password sign-in flow is missing.");

assert.match(html, /replace\(\/&\/g, '&amp;'\)/, "HTML output encoding must escape ampersands.");
assert.match(html, /replace\(\/<\/g, '&lt;'\)/, "HTML output encoding must escape angle brackets.");
assert.match(html, /const canWrite=\(\)=>!!CU&&\['owner','editor'\]\.includes\(CU\.role\)/, "Application write-role guard is missing.");
assert.match(html, /const canManageUsers=\(\)=>!!CU&&CU\.role==='owner'/, "Owner-only user-management guard is missing.");
assert.match(html, /async function run\(fn,m\)\{if\(!canWrite\(\)\)/, "Write operations must pass through the role guard.");
assert.match(html, /async function saveOpen\(n\)\{if\(!canWrite\(\)\)/, "Opening-balance writes must enforce the role guard.");
assert.doesNotMatch(html, /alter\\s+table/i, "The application must not instruct users to alter the database.");

console.log(\`Quality checks passed: \${inlineScripts.length} inline script(s) parsed; privileged-secret scan clean.\`);

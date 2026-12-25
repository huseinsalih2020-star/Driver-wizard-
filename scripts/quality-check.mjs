import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const inlineScripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)]
  .filter(([, attrs, body]) => !/\\bsrc\\s*=/.test(attrs) && body.trim());

assert.ok(inlineScripts.length > 0, "No inline application scripts were found.");

for (const [, , source] of inlineScripts.entries()) {
  new Script(source, { filename: `index.html:inline-script-${inlineScripts.indexOf(source) + 1}` });
}

const forbiddenSecrets = [
  /sb_secret_[A-Za-z0-9_-]+/i,
  /github_pat_[A-Za-z0-9_]+/i,
  /service_role\\s*[:=]\\s*["'][^"']{12,}["']/i,
  /SUPABASE_SERVICE_ROLE_KEY\\s*=/i
];

for (const pattern of forbiddenSecrets) {
  assert.equal(pattern.test(html), false, `Potential privileged credential found: ${pattern}`);
}

assert.match(html, /sb_publishable_[A-Za-z0-9_-]+/, "Expected a Supabase publishable key configuration.");
assert.match(html, /auth\\.signInWithPassword\\s*\\(/, "Supabase password sign-in flow is missing.");

console.log(`Quality checks passed: ${inlineScripts.length} inline script(s) parsed; privileged-secret scan clean.`);

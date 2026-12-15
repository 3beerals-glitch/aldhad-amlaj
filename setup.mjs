// إعداد النشر لأول مرة: node setup.mjs (أو npm run setup)
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
const win = process.platform === "win32";
const run = (args, opt = {}) => spawnSync(win ? "npx.cmd" : "npx", ["wrangler", ...args], { encoding: "utf8", shell: win, stdio: "inherit", ...opt });
const fail = (m) => { console.error("\n✗ " + m); process.exit(1); };
const rl = createInterface({ input: process.stdin, output: process.stdout });

console.log("\n1) تسجيل الدخول إلى Cloudflare (سيفتح المتصفح)");
if (run(["login"]).status) fail("لم يكتمل تسجيل الدخول.");

console.log("\n2) قاعدة البيانات");
const info = () => { const r = run(["d1", "list", "--json"], { stdio: "pipe" }); try { return JSON.parse(r.stdout.slice(r.stdout.indexOf("["))).find((d) => d.name === "aldhad-db")?.uuid; } catch { return null; } };
let id = info();
if (!id) { if (run(["d1", "create", "aldhad-db"], { input: "n\n", stdio: ["pipe", "inherit", "inherit"] }).status) fail("تعذّر إنشاء قاعدة البيانات."); id = info(); }
if (!id) fail("لم أجد معرّف قاعدة البيانات. انسخيه يدويًّا إلى wrangler.jsonc في خانة database_id.");
writeFileSync("wrangler.jsonc", readFileSync("wrangler.jsonc", "utf8").replace(/"database_id":\s*"[^"]*"/, `"database_id": "${id}"`));

console.log("\n3) كلمة مرور المشرفة");
let pw = "";
while (pw.length < 10) pw = (await rl.question("اكتبي كلمة مرور من 10 أحرف فأكثر: ")).trim();
rl.close();

console.log("\n4) النشر");
if (run(["deploy"]).status) fail("تعذّر النشر. راجعي الرسالة أعلاه.");
if (run(["secret", "put", "ADMIN_PASSWORD"], { input: pw + "\n", stdio: ["pipe", "inherit", "inherit"] }).status) fail("نُشر الموقع لكن لم تُحفظ كلمة المرور. نفّذي: npx wrangler secret put ADMIN_PASSWORD");
console.log("\n✓ تمّ. الرابط العام هو العنوان المنتهي بـ workers.dev أعلاه، ولوحة المشرفة على نفس الرابط مع /admin");

// خادم «الضاد.. حكاية لغة وهوية» — Cloudflare Worker مع قاعدة بيانات D1
const SECTIONS = ["site", "wonders", "sciences", "scholars", "facts", "beauty", "quiz", "words", "gallery", "graduates"];
const SECTION_OF = { word: "words", creative: "gallery", graduate: "graduates" };
const KINDS = ["خاطرة", "قصيدة", "عبارة أدبية", "نص إبداعي قصير", "إضاءة لغوية"];
const ROLES = ["طالبة", "معلمة"];
const SESSION_HOURS = 8;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created INTEGER NOT NULL, reviewed INTEGER)`,
  `CREATE INDEX IF NOT EXISTS sub_status ON submissions(status, created)`,
  `CREATE TABLE IF NOT EXISTS items (section TEXT NOT NULL, id TEXT NOT NULL, data TEXT, hidden INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, PRIMARY KEY (section, id))`,
  `CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL)`
];
let ready;
const ensureSchema = (db) => (ready ??= db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e) => { ready = undefined; throw e; }));

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

/* ---------- التحقق من المدخلات ---------- */
const strip = (s) => s.replace(/[ً-ٰٟـ]/g, "");
function text(v, label, min, max, multi) {
  if (typeof v !== "string") throw new Bad(`حقل «${label}» مطلوب.`);
  let s = v.normalize("NFC").replace(/[\u0000-\u0009\u000B-\u001F\u007F​‪-‮⁦-⁩]/g, " ");
  s = multi ? s.replace(/[ ]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() : s.replace(/\s+/g, " ").trim();
  if (s.length < min) throw new Bad(min > 1 ? `حقل «${label}» قصير جدًّا.` : `حقل «${label}» مطلوب.`);
  if (s.length > max) throw new Bad(`حقل «${label}» أطول من ${max} حرفًا.`);
  return s;
}
const arabic = (s, label) => { if (!/[ء-ي]/.test(s)) throw new Bad(`اكتبي «${label}» بالعربية.`); return s; };
function noContact(s, label) {
  if (/@|https?:|www\.|[0-9٠-٩۰-۹]{6,}/i.test(s)) throw new Bad(`لا تكتبي روابط أو أرقامًا أو بريدًا في «${label}» حفاظًا على الخصوصية.`);
  return s;
}
function validate(type, d) {
  d = d && typeof d === "object" ? d : {};
  const name = noContact(text(d.name, "اسم المشاركة", 2, type === "graduate" ? 46 : 40), "اسم المشاركة");
  if (/[0-9٠-٩]/.test(name)) throw new Bad("اكتبي الاسم بلا أرقام.");
  if (type === "word") {
    const word = arabic(text(d.word, "الكلمة", 2, 40), "الكلمة");
    if (!/^[ء-ْٰٱ ]+$/.test(word)) throw new Bad("اكتبي الكلمة بحروف عربية فقط.");
    return { name, word,
      meaning: noContact(arabic(text(d.meaning, "المعنى", 3, 300), "المعنى"), "المعنى"),
      example: noContact(arabic(text(d.example, "المثال", 5, 300), "المثال"), "المثال") };
  }
  if (type === "creative") {
    if (!KINDS.includes(d.kind)) throw new Bad("اختاري نوع المشاركة.");
    return { name, role: ROLES.includes(d.role) ? d.role : ROLES[0], kind: d.kind, text: noContact(arabic(text(d.text, "النص", 5, 2000, true), "النص"), "النص") };
  }
  if (type === "graduate") {
    if (!/^[\p{L}\p{M}\u0640 .'-]+$/u.test(name)) throw new Bad("اكتبي الاسم بالحروف فقط.");
    return { name, honor: d.honor === "نعم" ? "نعم" : "" };
  }
  throw new Bad("نوع المشاركة غير معروف.");
}
function cleanItem(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw new Bad("محتوى غير صالح.");
  const out = {};
  for (const [k, v] of Object.entries(d).slice(0, 20)) if (/^[a-z]{1,20}$/i.test(k) && typeof v === "string") out[k] = v.slice(0, 4000);
  return out;
}
async function body(req) {
  if (Number(req.headers.get("content-length") || 0) > 32768) throw new Bad("النص أكبر من المسموح.", 413);
  const t = await req.text();
  if (t.length > 32768) throw new Bad("النص أكبر من المسموح.", 413);
  try { return JSON.parse(t || "{}"); } catch { throw new Bad("طلب غير صالح."); }
}

/* ---------- الجلسة والحماية ---------- */
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function isAdmin(req, env) {
  const m = /(?:^|;\s*)dhad_admin=(\d+)\.([\w-]+)/.exec(req.headers.get("cookie") || "");
  return !!(m && env.ADMIN_PASSWORD && Number(m[1]) > Date.now() && same(m[2], await hmac(env.ADMIN_PASSWORD, "session:" + m[1])));
}
const cookie = (url, v, age) => `dhad_admin=${v}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${url.protocol === "https:" ? "; Secure" : ""}`;
// يُحفظ أثر مُرمَّز مؤقت للحدّ من الإغراق، لا عنوان IP نفسه
async function limit(req, env, name, max, minutes) {
  const now = Date.now(), slot = Math.floor(now / (minutes * 6e4));
  const k = name + ":" + (await hmac(env.ADMIN_PASSWORD || "dhad", (req.headers.get("cf-connecting-ip") || "local") + slot)).slice(0, 22);
  const row = await env.DB.prepare("INSERT INTO rate (k,n,exp) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n").bind(k, now + minutes * 6e4).first();
  if (row.n === 1) await env.DB.prepare("DELETE FROM rate WHERE exp < ?").bind(now).run();
  if (row.n > max) throw new Bad("محاولات كثيرة في وقت قصير. انتظري قليلًا ثم أعيدي المحاولة.", 429);
}

/* ---------- الواجهة البرمجية ---------- */
const parse = (r) => ({ ...r, data: r.data ? JSON.parse(r.data) : null });
const upsert = (db, section, id, data, hidden) =>
  db.prepare("INSERT INTO items (section,id,data,hidden,updated) VALUES (?,?,?,?,?) ON CONFLICT(section,id) DO UPDATE SET data=excluded.data, hidden=excluded.hidden, updated=excluded.updated")
    .bind(section, id, data ? JSON.stringify(data) : null, hidden ? 1 : 0, Date.now());

// الشهادة تصل إلى الحائط تلقائيًّا. رمز الجهاز السري يمنع تكرار الاسم، ولا يُحفظ منه إلا بصمته.
async function graduate(db, data, token) {
  if (!/^[\w-]{20,64}$/.test(token || "")) throw new Bad("طلب غير صالح.");
  const id = "g" + (await hmac("graduate", token)).replace(/[^\w]/g, "").slice(0, 30);
  const [old, site] = await Promise.all([
    db.prepare("SELECT data,status,created FROM submissions WHERE id=?").bind(id).first(),
    db.prepare("SELECT data FROM items WHERE section='site' AND id='home'").first()
  ]);
  const same = old && JSON.parse(old.data).name === data.name;
  const review = site?.data && JSON.parse(site.data).wall === "بعد مراجعتي";
  const status = old?.status === "rejected" ? (same ? "rejected" : "pending") : review ? (same ? old.status : "pending") : "approved";
  const created = old?.created || Date.now();
  await db.batch([
    db.prepare("INSERT INTO submissions (id,type,data,status,created) VALUES (?,'graduate',?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, status=excluded.status").bind(id, JSON.stringify(data), status, created),
    status === "approved" ? upsert(db, "graduates", "sub-" + id, { ...data, date: String(created) }, false) : db.prepare("DELETE FROM items WHERE section='graduates' AND id=?").bind("sub-" + id)
  ]);
  return json({ ok: true, status }, 201);
}

async function api(req, env, url) {
  const db = env.DB, path = url.pathname.slice(5).split("/").map(decodeURIComponent), m = req.method;
  await ensureSchema(db);
  if (m !== "GET") {
    const o = req.headers.get("origin");
    if (o && o !== url.origin) throw new Bad("طلب مرفوض.", 403);
  }
  if (m === "GET" && path[0] === "public") {
    const { results } = await db.prepare("SELECT section,id,data,hidden FROM items ORDER BY updated").all();
    return json({ items: results.map(parse) });
  }
  if (m === "POST" && path[0] === "submissions") {
    const b = await body(req);
    if (b.website) return json({ ok: true }, 201); // مصيدة الرسائل الآلية
    const data = validate(b.type, b.data);
    // حدود مرتفعة لأن طالبات المدرسة يتشاركن عنوان شبكة واحدًا
    await limit(req, env, b.type === "graduate" ? "grad" : "sub", b.type === "graduate" ? 900 : 500, 60);
    if (b.type === "graduate") return graduate(db, data, b.token);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO submissions (id,type,data,created) VALUES (?,?,?,?)").bind(id, b.type, JSON.stringify(data), Date.now()).run();
    return json({ ok: true, id }, 201);
  }
  if (m === "POST" && path[0] === "visit") {
    await limit(req, env, "visit", 600, 60);
    const day = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10); // بتوقيت الرياض
    await db.prepare("INSERT INTO visits (day,n) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET n=n+1").bind(day).run();
    return json({ ok: true });
  }
  if (path[0] !== "admin") throw new Bad("غير موجود.", 404);

  if (m === "POST" && path[1] === "login") {
    if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 10) throw new Bad("لم تُضبط كلمة مرور المشرفة على الخادم بعد (10 أحرف فأكثر).", 503);
    await limit(req, env, "login", 10, 15);
    const { password } = await body(req);
    const [a, b2] = await Promise.all([hmac("cmp", String(password ?? "")), hmac("cmp", env.ADMIN_PASSWORD)]);
    if (!same(a, b2)) throw new Bad("كلمة المرور غير صحيحة.", 401);
    const exp = Date.now() + SESSION_HOURS * 36e5;
    return json({ ok: true }, 200, { "set-cookie": cookie(url, exp + "." + (await hmac(env.ADMIN_PASSWORD, "session:" + exp)), SESSION_HOURS * 3600) });
  }
  if (m === "POST" && path[1] === "logout") return json({ ok: true }, 200, { "set-cookie": cookie(url, "", 0) });
  if (!(await isAdmin(req, env))) throw new Bad("سجّلي الدخول أولًا.", 401);

  if (m === "GET" && path[1] === "submissions") {
    const { results } = await db.prepare("SELECT * FROM submissions ORDER BY created DESC").all();
    return json({ submissions: results.map(parse) });
  }
  if (m === "GET" && path[1] === "stats") {
    const { results } = await db.prepare("SELECT day,n FROM visits ORDER BY day DESC LIMIT 14").all();
    const t = await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM visits").first();
    return json({ total: t.n, days: results.reverse() });
  }
  if (path[1] === "submissions" && path[2]) {
    const row = await db.prepare("SELECT * FROM submissions WHERE id=?").bind(path[2]).first();
    if (!row) throw new Bad("المشاركة غير موجودة.", 404);
    const section = SECTION_OF[row.type], itemId = "sub-" + row.id;
    const unpublish = db.prepare("DELETE FROM items WHERE section=? AND id=?").bind(section, itemId);
    if (m === "DELETE") { await db.batch([db.prepare("DELETE FROM submissions WHERE id=?").bind(row.id), unpublish]); return json({ ok: true }); }
    if (m === "PATCH") {
      const b = await body(req);
      if (!["pending", "approved", "rejected"].includes(b.status)) throw new Bad("حالة غير معروفة.");
      const data = b.data ? validate(row.type, b.data) : JSON.parse(row.data);
      const pub = row.type === "word" ? { word: data.word, root: "", meaning: data.meaning, syn: "", ant: "", example: data.example, by: data.name, date: String(row.created) } : { ...data, date: String(row.created) };
      await db.batch([
        db.prepare("UPDATE submissions SET status=?, data=?, reviewed=? WHERE id=?").bind(b.status, JSON.stringify(data), Date.now(), row.id),
        b.status === "approved" ? upsert(db, section, itemId, pub, false) : unpublish
      ]);
      return json({ ok: true });
    }
  }
  if (path[1] === "items" && SECTIONS.includes(path[2]) && /^[\w-]{1,64}$/.test(path[3] || "")) {
    if (m === "PUT") { const b = await body(req); await upsert(db, path[2], path[3], b.data ? cleanItem(b.data) : null, b.hidden).run(); return json({ ok: true }); }
    if (m === "DELETE") { await db.prepare("DELETE FROM items WHERE section=? AND id=?").bind(path[2], path[3]).run(); return json({ ok: true }); }
  }
  throw new Bad("غير موجود.", 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(req, env, url); }
      catch (e) {
        if (e instanceof Bad) return json({ error: e.message }, e.status);
        console.error(e);
        return json({ error: "تعذّر تنفيذ الطلب الآن. أعيدي المحاولة بعد قليل." }, 500);
      }
    }
    if (url.pathname === "/admin" || url.pathname === "/admin/") return Response.redirect(url.origin + "/#admin", 302);
    return Response.redirect(url.origin + "/", 302);
  }
};

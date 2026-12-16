// طبقة البيانات: واجهة واحدة تعمل مع خادم المشروع أو مع قاعدة بيانات نسخة العرض على Claude.
(function () {
  "use strict";
  var asBlob = function (x) { return x instanceof Blob ? x : new Blob([x], { type: "text/csv;charset=utf-8" }); };
  function ServerStore() {
    async function call(method, path, body) {
      var r;
      try { r = await fetch("/api/" + path, { method: method, credentials: "same-origin", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined }); }
      catch (e) { throw new Error("لا يوجد اتصال بالخادم. تحققي من الشبكة ثم أعيدي المحاولة."); }
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok) { var err = new Error(j.error || "تعذّر تنفيذ الطلب."); err.status = r.status; throw err; }
      return j;
    }
    return {
      needsPassword: true,
      load: async function () { return (await call("GET", "public")).items; },
      submit: function (type, data, website) { return call("POST", "submissions", { type: type, data: data, website: website }); },
      graduate: function (data, token) { return call("POST", "submissions", { type: "graduate", data: data, token: token }); },
      visit: function () { return call("POST", "visit"); },
      login: function (p) { return call("POST", "admin/login", { password: p }); },
      logout: function () { return call("POST", "admin/logout"); },
      list: async function () { return (await call("GET", "admin/submissions")).submissions; },
      review: function (s, status, data) { return call("PATCH", "admin/submissions/" + s.id, { status: status, data: data }); },
      remove: function (s) { return call("DELETE", "admin/submissions/" + s.id); },
      putItem: function (sec, id, data, hidden) { return call("PUT", "admin/items/" + sec + "/" + id, { data: data, hidden: hidden }); },
      delItem: function (sec, id) { return call("DELETE", "admin/items/" + sec + "/" + id); },
      stats: function () { return call("GET", "admin/stats"); },
      save: async function (name, text) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(asBlob(text));
        a.download = name; document.body.append(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      }
    };
  }

  // نسخة العرض: الصلاحيات تفرضها المنصة (المالكة والمحررات فقط يقرأن المشاركات غير المعتمدة).
  function ArtifactStore() {
    var use = function (n) { return window.claude && window.claude.use ? window.claude.use(n) : Promise.resolve(null); };
    var dbp;
    async function db() {
      var d = await (dbp = dbp || use("db"));
      if (!d) throw new Error("حفظ المشاركات في نسخة العرض يتطلب تسجيل الدخول إلى Claude وصلاحية المشاركة من صاحبة الصفحة.");
      return d;
    }
    async function guard(fn) {
      try { return await fn(); }
      catch (e) { if (/[ء-ي]/.test(e.message || "")) throw e; var x = new Error("لم تسمح المنصة بهذه العملية لحسابك في نسخة العرض."); x.status = 401; throw x; }
    }
    var rows = function (snap) { return snap.docs.map(function (d) { return Object.assign({}, d.data(), { key: d.id }); }); };
    var path = function (sec, id) { return "items/" + sec + "__" + id; };
    var put = async function (sec, id, data, hidden) { return (await db()).doc(path(sec, id)).set({ section: sec, id: id, data: data || null, hidden: !!hidden }); };
    // سجلّ واحد لكل زائرة: تكتب في سجلّها وحده، وتقرأ المشرفة السجلات كلها
    async function box(uid, change) {
      var ref = (await db()).doc("inbox/" + uid), snap = await ref.get();
      var subs = Object.assign({}, snap.exists ? snap.data().subs : {});
      change(subs); await ref.set({ subs: subs });
    }
    var SEC = { word: "words", creative: "gallery", graduate: "graduates" };
    return {
      needsPassword: false,
      graduate: async function (data) { await this.submit("graduate", data); return { status: "pending" }; },
      load: async function () { var d = await db(); return rows(await d.collection("items").limit(1000).get()); },
      submit: function (type, data) {
        return guard(async function () {
          var u = await use("user"), uid = u && await u.id();
          if (!uid) throw new Error("سجّلي الدخول إلى Claude لإرسال مشاركتك في نسخة العرض.");
          var id = crypto.randomUUID();
          await box(uid, function (subs) { subs[id] = { id: id, type: type, data: data, status: "pending", created: Date.now() }; });
          return { ok: true, id: id };
        });
      },
      visit: function () { return Promise.resolve(); },
      logout: function () { return Promise.resolve(); },
      list: function () {
        return guard(async function () {
          var all = rows(await (await db()).collection("inbox").limit(1000).get()), out = [];
          all.forEach(function (r) { Object.keys(r.subs || {}).forEach(function (k) { out.push(Object.assign({}, r.subs[k], { uid: r.key })); }); });
          return out.sort(function (a, b) { return b.created - a.created; });
        });
      },
      review: function (s, status, data) {
        return guard(async function () {
          var d = data || s.data, sec = SEC[s.type];
          if (status === "approved") await put(sec, "sub-" + s.id, s.type === "word" ? { word: d.word, root: "", meaning: d.meaning, syn: "", ant: "", example: d.example, by: d.name, date: String(s.created) } : Object.assign({}, d, { date: String(s.created) }), false);
          else await (await db()).doc(path(sec, "sub-" + s.id)).delete();
          await box(s.uid, function (subs) { subs[s.id] = { id: s.id, type: s.type, data: d, status: status, created: s.created, reviewed: Date.now() }; });
        });
      },
      remove: function (s) {
        return guard(async function () {
          await (await db()).doc(path(SEC[s.type], "sub-" + s.id)).delete();
          await box(s.uid, function (subs) { delete subs[s.id]; });
        });
      },
      putItem: function (sec, id, data, hidden) { return guard(function () { return put(sec, id, data, hidden); }); },
      delItem: function (sec, id) { return guard(async function () { await (await db()).doc(path(sec, id)).delete(); }); },
      stats: function () { return Promise.resolve(null); },
      save: async function (name, text) {
        var d = await use("downloads");
        if (!d) throw new Error("التنزيل غير متاح في هذه النسخة.");
        await d.save({ filename: name, data: asBlob(text) });
      }
    };
  }
  window.DhadStore = window.DHAD_MODE === "artifact" ? ArtifactStore() : ServerStore();
})();

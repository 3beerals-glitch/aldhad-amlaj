// لوحة تحكم المشرفة
(function () {
  "use strict";
  var D = window.Dhad, $ = D.$, $$ = D.$$, esc = D.esc, store = D.store;
  var STATUS = { pending: "بانتظار المراجعة", approved: "معتمدة", rejected: "مرفوضة" };
  var SECTIONS = {
    site: ["نصوص الصفحة الرئيسية", { slogan: "العبارة الرئيسية", intro: "المقدمة*", notice: "إعلان أعلى الصفحة (اتركيه فارغًا لإخفائه)", theme: "موضوع الشهر في قاعة بصمتنا*", wall: "حائط الشهادات: متى يظهر الاسم؟", org: "اسم المدرسة", principal: "مديرة المدرسة", counselor: "الموجهة الطلابية" }],
    gallery: ["بصمة مدرستنا: أعمال الجدار", { name: "الاسم", role: "الصفة", kind: "نوع المشاركة", featured: "العمل المختار في الصدارة", text: "النص*" }],
    wonders: ["عجائب العربية", { title: "العنوان", art: "الكلمة الكبيرة في اللوحة (اختياري)", cat: "التصنيف", teaser: "سطر التشويق", body: "الشرح*" }],
    sciences: ["علوم اللغة", { title: "العلم", teaser: "وصف قصير", body: "التعريف*", extra: "معلومة إضافية*" }],
    scholars: ["العلماء", { name: "الاسم", seal: "الاسم المختصر داخل المحراب (اختياري)", dates: "التاريخ", title: "اللقب", body: "النبذة*", works: "الإسهامات*" }],
    facts: ["الحقائق", { title: "العنوان", figure: "الرقم أو الكلمة البارزة", cat: "التصنيف", body: "الشرح*" }],
    beauty: ["الجماليات", { cat: "الباب: شعر، قرآن، بلاغة، عبارات", by: "القائل أو الموضع", text: "النص*", body: "الشرح*" }],
    quiz: ["هل تعرفين؟", { cat: "النوع: سؤال، حقيقة، لغز، تحدٍّ", q: "السؤال*", choices: "الخيارات، كل خيار في سطر (اختياري)*", answer: "الإجابة", body: "التفسير*", accept: "إجابات مقبولة للكتابة، بينها «،» (اختياري)" }]
  };
  var WORD = { word: "الكلمة", root: "الجذر", meaning: "المعنى*", syn: "المرادفات، بينها «،»", ant: "الأضداد، بينها «،»", example: "مثال*" };
  var SUBF = { word: { name: "اسم المشاركة", word: "الكلمة", meaning: "المعنى*", example: "المثال*" }, creative: { name: "اسم المشاركة", role: "الصفة", kind: "نوع المشاركة", text: "النص*" } };
  var subs = [], tab = "home";

  window.dhadAdmin = async function (el) {
    el.innerHTML = '<div class="wrap"><p class="lead">جارٍ التحقق…</p></div>';
    var box = $(".wrap", el);
    try { subs = await store.list(); }
    catch (e) { return store.needsPassword && e.status === 401 ? login(box) : fail(box, e); }
    await D.reload(); shell(box);
  };
  function fail(box, e) { box.innerHTML = '<h1 tabindex="-1">لوحة المشرفة</h1><div class="empty"><p>' + esc(e.message) + (store.needsPassword ? "" : "<br>لوحة المشرفة في نسخة العرض متاحة لصاحبة الصفحة ومحرّراتها فقط.") + "</p></div>"; }
  function login(box) {
    box.innerHTML = '<form class="login"><h1 tabindex="-1">دخول المشرفة</h1><div><label for="pw">كلمة المرور</label><input type="password" id="pw" autocomplete="current-password" required></div><p class="err" role="alert"></p><button class="btn dark">دخول</button></form>';
    $("form", box).onsubmit = async function (e) {
      e.preventDefault(); var b = $("button", box); b.disabled = true;
      try { await store.login($("#pw", box).value); subs = await store.list(); await D.reload(); shell(box); }
      catch (err) { $(".err", box).textContent = err.message; b.disabled = false; }
    };
  }
  async function act(fn, ok) {
    try { await fn(); subs = await store.list(); await D.reload(); if (ok) D.toast(ok); return true; }
    catch (e) { D.toast(e.message); if (e.status === 401 && store.needsPassword) window.dhadAdmin($(".admin")); return false; }
  }
  var count = function (t, s) { return subs.filter(function (x) { return x.type === t && (!s || x.status === s); }).length; };

  function shell(box) {
    var tabs = [["home", "نظرة عامة"], ["word", "الكلمات الجديدة"], ["creative", "النصوص الإبداعية"], ["graduate", "حائط الشهادات"], ["words", "القاموس"], ["content", "محتوى المعرض"]];
    box.innerHTML = '<div class="row between"><h1 tabindex="-1">لوحة المشرفة</h1>' + (store.needsPassword ? '<button class="btn line small" id="out">تسجيل الخروج</button>' : "") + '</div><div class="tabs chips" role="group" aria-label="أقسام اللوحة">' + tabs.map(function (t) { return '<button class="chip" data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '"></button>'; }).join("") + '</div><section id="ad"></section>';
    function labels() { $$(".tabs .chip", box).forEach(function (c, i) { var n = count(tabs[i][0], "pending"); c.textContent = tabs[i][1] + (n ? " (" + n + ")" : ""); }); }
    var pane = $("#ad", box);
    function show() { labels(); pane.onclick = pane.oninput = null; ({ home: home, word: review, creative: review, graduate: wall, words: words, content: content })[tab](pane, show); }
    $(".tabs", box).onclick = function (e) { var c = e.target.closest(".chip"); if (c) { tab = c.dataset.t; D.press(this, c); show(); } };
    if ($("#out", box)) $("#out", box).onclick = async function () { try { await store.logout(); } catch (e) { /* */ } login(box); };
    show();
  }

  /* نظرة عامة وتصدير */
  async function home(p) {
    p.innerHTML = '<div class="nums">' + [["كلمات بانتظار المراجعة", count("word", "pending")], ["نصوص بانتظار المراجعة", count("creative", "pending")], ["مشاركات معتمدة", count("word", "approved") + count("creative", "approved")], ["شهادات على الحائط", D.list("graduates").length], ["كل المشاركات", subs.length], ["كلمات القاموس", D.list("words").length]].map(function (n) { return "<div><b>" + n[1] + "</b>" + n[0] + "</div>"; }).join("") +
      '</div><h2 class="h2" style="margin-top:28px">الزيارات</h2><div id="vis"></div><h2 class="h2" style="margin-top:28px">تصدير المشاركات</h2><p class="lead">ملف CSV يُفتح مباشرة في Excel بالعربية.</p><div class="row" style="justify-content:flex-start;margin-top:10px"><button class="btn dark small" data-x="">كل المشاركات</button><button class="btn line small" data-x="word">الكلمات فقط</button><button class="btn line small" data-x="creative">النصوص فقط</button><button class="btn line small" data-x="graduate">أسماء الحائط</button></div>';
    p.onclick = async function (e) {
      var b = e.target.closest("[data-x]"); if (!b) return;
      var L = subs.filter(function (s) { return !b.dataset.x || s.type === b.dataset.x; });
      if (!L.length) return D.toast("لا توجد مشاركات لتصديرها بعد.");
      try { await store.save("مشاركات-الضاد.csv", csv(L)); D.toast("جُهّز الملف للتنزيل."); } catch (err) { D.toast(err.message || "لم يكتمل التنزيل."); }
    };
    try {
      var s = await store.stats(), v = $("#vis", p); if (!v) return;
      if (!s) v.innerHTML = '<p class="lead">عدّاد الزيارات يعمل في الموقع المنشور على خادم المشروع، وغير متاح في نسخة العرض هذه.</p>';
      else { var m = Math.max.apply(null, s.days.map(function (d) { return d.n; }).concat(1)); v.innerHTML = '<p class="lead">المجموع: ' + +s.total + ". يُحسب كل جهاز مرة واحدة في اليوم.</p><ul class=\"bars\">" + s.days.map(function (d) { return "<li><span>" + esc(d.day) + '</span><i style="width:' + (d.n / m * 100) + '%"></i><b>' + +d.n + "</b></li>"; }).join("") + "</ul>"; }
    } catch (e) { $("#vis", p).textContent = e.message; }
  }
  var date = function (t) { return new Date(+t).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short" }); };
  function csv(L) {
    var cell = function (v) { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = [["النوع", "اسم المشاركة", "الكلمة أو نوع النص", "المعنى أو النص", "المثال", "الحالة", "تاريخ الإرسال"]].concat(L.map(function (s) { var d = s.data; return [{ word: "كلمة", creative: "نص إبداعي", graduate: "شهادة" }[s.type], d.name, d.word || d.kind, d.meaning || d.text, d.example, STATUS[s.status], date(s.created)]; }));
    return "﻿" + rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
  }

  /* حقول التحرير */
  function fields(def, d, pre) {
    return '<div class="edit">' + Object.keys(def).map(function (k) {
      var big = /\*$/.test(def[k]), id = pre + "-" + k, v = esc(d[k] || "");
      var opts = { kind: D.kinds, role: D.roles, featured: ["لا", "نعم"], wall: ["تلقائي", "بعد مراجعتي"] }[k];
      var c = opts ? '<select id="' + id + '" data-f="' + k + '">' + opts.map(function (x) { return "<option" + (x === d[k] ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select>" : big ? '<textarea id="' + id + '" data-f="' + k + '" rows="' + (k === "text" ? 6 : 3) + '">' + v + "</textarea>" : '<input type="text" id="' + id + '" data-f="' + k + '" value="' + v + '">';
      return '<div class="' + (big ? "full" : "") + '"><label for="' + id + '">' + esc(def[k].replace("*", "")) + "</label>" + c + "</div>";
    }).join("") + "</div>";
  }
  var readF = function (el) { var o = {}; $$("[data-f]", el).forEach(function (i) { o[i.dataset.f] = i.value.trim(); }); return o; };
  // زر حذف بضغطتين بدل نوافذ التأكيد
  function sure(b) { if (b.dataset.sure) return true; var t = b.textContent; b.dataset.sure = 1; b.textContent = "اضغطي مرة أخرى للتأكيد"; setTimeout(function () { if (b.isConnected) { delete b.dataset.sure; b.textContent = t; } }, 4000); return false; }

  /* المراجعة */
  var filt = "pending";
  function review(p, refresh) {
    var type = tab, L = subs.filter(function (s) { return s.type === type && (filt === "all" || s.status === filt); });
    p.innerHTML = '<div class="chips" style="margin-bottom:18px">' + [["pending", "بانتظار المراجعة"], ["approved", "المعتمدة"], ["rejected", "المرفوضة"], ["all", "الكل"]].map(function (f) { return '<button class="chip" data-fl="' + f[0] + '" aria-pressed="' + (f[0] === filt) + '">' + f[1] + "</button>"; }).join("") + "</div>" +
      (L.map(function (s) { return '<article class="sub" data-id="' + esc(s.id) + '"><p class="meta"><span class="st">' + STATUS[s.status] + "</span><span>" + esc(date(s.created)) + "</span></p>" + fields(SUBF[type], s.data, "s" + s.id) + '<div class="row" style="justify-content:flex-start"><button class="btn dark small" data-a="approved">' + (s.status === "approved" ? "حفظ التعديل" : "اعتماد ونشر") + "</button>" + (s.status !== "rejected" ? '<button class="btn line small" data-a="rejected">' + (s.status === "approved" ? "إلغاء النشر والرفض" : "رفض") + "</button>" : "") + '<button class="btn line small" data-a="del">حذف نهائي</button></div></article>'; }).join("") || '<div class="empty"><p>لا توجد مشاركات في هذه القائمة.</p></div>');
    p.onclick = async function (e) {
      var f = e.target.closest("[data-fl]"), b = e.target.closest("[data-a]");
      if (f) { filt = f.dataset.fl; return refresh(); }
      if (!b) return;
      var art = b.closest(".sub"), s = subs.find(function (x) { return x.id === art.dataset.id; }), a = b.dataset.a;
      if (a === "del") { if (!sure(b)) return; }
      var d = readF(art);
      if (a === "approved") { var bad = Object.keys(d).map(function (k) { return D.rules[k](d[k]); }).find(Boolean); if (bad) return D.toast(bad); }
      b.disabled = true;
      if (await act(function () { return a === "del" ? store.remove(s) : store.review(s, a, a === "approved" ? d : undefined); }, a === "approved" ? "نُشرت المشاركة." : a === "del" ? "حُذفت المشاركة." : "رُفضت المشاركة ولن تظهر في المعرض.")) refresh(); else b.disabled = false;
    };
  }

  /* حائط الشهادات */
  function wall(p) {
    var q = "", max = 80;
    p.innerHTML = '<p class="lead">تظهر الأسماء على الحائط تلقائيًّا عند حفظ الشهادة. لتراجعيها قبل ظهورها، غيّري الخيار من «محتوى المعرض» ← «نصوص الصفحة الرئيسية».</p><form class="tools" id="gadd" style="margin:16px 0"><div><label for="gn">إضافة اسم يدويًّا</label><input type="text" id="gn" maxlength="46" autocomplete="off"></div><button class="btn dark">إضافة إلى الحائط</button></form><div><label for="gs">بحث عن اسم</label><input type="search" id="gs" autocomplete="off"></div><div id="gt" style="margin-top:16px"></div>';
    function rows() {
      var r = subs.filter(function (s) { return s.type === "graduate"; }).map(function (s) { return { id: s.id, name: s.data.name, st: s.status, t: s.created, s: s }; });
      D.list("graduates", true).forEach(function (g) { if (g.id.indexOf("sub-") !== 0) r.push({ id: g.id, name: g.name, st: "approved", t: +g.date || 0 }); });
      return r.sort(function (a, b) { return (a.st === "pending" ? 0 : 1) - (b.st === "pending" ? 0 : 1) || b.t - a.t; });
    }
    function draw() {
      var all = rows(), n = D.norm(q), L = all.filter(function (r) { return !n || D.norm(r.name).indexOf(n) >= 0; }), w = all.filter(function (r) { return r.st === "pending"; }).length;
      $("#gt", p).innerHTML = '<div class="row between" style="margin-bottom:10px"><span>عدد الأسماء: ' + all.length + "</span>" + (w ? '<button class="btn dark small" data-all>اعتماد كل المنتظرة (' + w + ")</button>" : "") + "</div>" + (L.length ? '<table class="tbl"><thead><tr><th>الاسم</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' + L.slice(0, max).map(function (r) {
        return '<tr data-id="' + esc(r.id) + '" class="' + (r.st === "rejected" ? "off" : "") + '"><td>' + esc(r.name) + "</td><td>" + (r.st === "approved" ? "على الحائط" : r.st === "pending" ? "بانتظار المراجعة" : "مخفي") + '</td><td class="act">' + (r.s ? '<button class="btn line small" data-g="' + (r.st === "approved" ? "rejected" : "approved") + '">' + (r.st === "approved" ? "إخفاء" : "إظهار") + "</button> " : "") + '<button class="btn line small" data-g="del">حذف</button></td></tr>';
      }).join("") + "</tbody></table>" + (L.length > max ? '<p class="row" style="margin-top:12px"><button class="btn line" data-more>عرض المزيد</button></p>' : "") : '<div class="empty"><p>لا توجد أسماء بعد.</p></div>');
    }
    $("#gs", p).oninput = function () { q = this.value; draw(); };
    $("#gadd", p).onsubmit = async function (e) {
      e.preventDefault(); var i = $("#gn", p), v = i.value.trim().replace(/\s+/g, " "); if (v.length < 2) return D.toast("اكتبي الاسم أولًا.");
      if (await act(function () { return store.putItem("graduates", "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { name: v, honor: "", date: String(Date.now()) }, false); }, "أُضيف الاسم إلى الحائط.")) { i.value = ""; draw(); }
    };
    p.onclick = async function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if ("more" in b.dataset) { max += 120; return draw(); }
      if ("all" in b.dataset) { var P = rows().filter(function (r) { return r.st === "pending"; }); b.disabled = true; if (!await act(async function () { for (var i = 0; i < P.length; i++) await store.review(P[i].s, "approved"); }, "ظهرت الأسماء على الحائط.")) b.disabled = false; return draw(); }
      if (!b.dataset.g) return;
      var r = rows().find(function (x) { return x.id === b.closest("tr").dataset.id; }), a = b.dataset.g;
      if (a === "del" && !sure(b)) return;
      b.disabled = true;
      await act(function () { return a === "del" ? (r.s ? store.remove(r.s) : store.delItem("graduates", r.id)) : store.review(r.s, a); }, a === "del" ? "حُذف الاسم." : a === "approved" ? "ظهر الاسم على الحائط." : "أُخفي الاسم عن الحائط."); draw();
    };
    draw();
  }

  /* محرر عام للقاموس والمحتوى */
  function editor(p, sec, def, titleOf, back) {
    var single = sec === "site", q = "", max = 50, all = D.list(sec, true);
    p.innerHTML = (single ? "" : '<div class="tools"><div><label for="aq">بحث</label><input type="search" id="aq" autocomplete="off"></div><button class="btn dark" data-new>إضافة جديد</button></div>') + '<div id="ed" style="margin-top:18px"></div><div id="tb" style="margin-top:18px"></div>';
    var ed = $("#ed", p), tb = $("#tb", p);
    function table() {
      if (single) return;
      var n = D.norm(q), L = all.filter(function (x) { return !n || D.norm(Object.values(x).join(" ")).indexOf(n) >= 0; });
      tb.innerHTML = '<p class="hint" style="margin-bottom:8px">عدد العناصر: ' + L.length + '</p><table class="tbl"><thead><tr><th>العنصر</th><th>التفاصيل</th><th>إجراءات</th></tr></thead><tbody>' + L.slice(0, max).map(function (x) {
        return '<tr class="' + (x.hidden ? "off" : "") + '" data-id="' + esc(x.id) + '"><td>' + esc(titleOf(x)) + "</td><td>" + esc((x.meaning || x.body || x.text || "").slice(0, 90)) + '</td><td class="act"><button class="btn line small" data-e>تعديل</button> <button class="btn line small" data-h>' + (x.hidden ? "إظهار" : "إخفاء") + "</button>" + (x.added ? ' <button class="btn line small" data-d>حذف</button>' : x.edited ? ' <button class="btn line small" data-d>استعادة الأصل</button>' : "") + "</td></tr>";
      }).join("") + "</tbody></table>" + (L.length > max ? '<p class="row" style="margin-top:14px"><button class="btn line" data-more>عرض المزيد</button></p>' : "");
    }
    function edit(x) {
      ed.innerHTML = '<form class="sub">' + fields(def, x || {}, "e") + '<p class="err" role="alert"></p><div class="row" style="justify-content:flex-start"><button class="btn dark small">حفظ</button>' + (single ? (x.edited ? '<button type="button" class="btn line small" data-reset>استعادة النص الأصلي</button>' : "") : '<button type="button" class="btn line small" data-cancel>إلغاء</button>') + "</div></form>";
      if (!single) { ed.scrollIntoView({ block: "center" }); $("[data-f]", ed).focus(); }
      $("form", ed).onsubmit = async function (e) {
        e.preventDefault(); var d = readF(ed), need = sec === "words" ? ["word", "meaning"] : sec === "site" ? ["slogan"] : sec === "quiz" ? ["cat", "q", "answer"] : Object.keys(def).filter(function (k) { return ["extra", "art", "seal", "featured"].indexOf(k) < 0; });
        if (need.some(function (k) { return !d[k]; })) { $(".err", ed).textContent = "أكملي الحقول الأساسية أولًا."; return; }
        if (d.choices && d.choices.split("\n").map(function (c) { return c.trim(); }).indexOf(d.answer) < 0) { $(".err", ed).textContent = "يجب أن تطابق الإجابة أحد الخيارات."; return; }
        if (x && x.by && sec === "words") d.by = x.by;
        if (x && x.date) d.date = x.date; else if (sec === "gallery") d.date = String(Date.now());
        var id = x ? x.id : "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        if (await act(function () { return store.putItem(sec, id, d, x && x.hidden); }, "حُفظ التعديل، ويظهر للزائرات عند فتح الصفحة.")) back();
      };
      var c = $("[data-cancel]", ed), r = $("[data-reset]", ed);
      if (c) c.onclick = function () { ed.innerHTML = ""; };
      if (r) r.onclick = async function () { if (await act(function () { return store.delItem(sec, x.id); }, "استُعيد النص الأصلي.")) back(); };
    }
    if (single) return edit(all[0]);
    $("#aq", p).oninput = function () { q = this.value; max = 50; table(); };
    p.onclick = async function (e) {
      if (e.target.closest("[data-new]")) return edit(null);
      if (e.target.closest("[data-more]")) { max += 50; return table(); }
      var tr = e.target.closest("tr[data-id]"), b = e.target.closest("button"); if (!tr || !b) return;
      var x = all.find(function (i) { return i.id === tr.dataset.id; });
      if ("e" in b.dataset) return edit(x);
      var data = null; if (x.added || x.edited) { var o = D.overrides().find(function (i) { return i.section === sec && i.id === x.id; }); data = o && o.data; }
      if ("d" in b.dataset && !sure(b)) return;
      if (await act(function () { return "d" in b.dataset ? store.delItem(sec, x.id) : store.putItem(sec, x.id, data, !x.hidden); }, "d" in b.dataset ? "تمّ." : x.hidden ? "صار ظاهرًا للزائرات." : "أُخفي عن الزائرات.")) { all = D.list(sec, true); table(); }
    };
    table();
  }
  function words(p, refresh) { editor(p, "words", WORD, function (x) { return x.word; }, refresh); }
  var sec = "site";
  function content(p) {
    p.innerHTML = '<label for="sec">القسم</label><select id="sec" style="max-width:340px;margin-bottom:18px">' + Object.keys(SECTIONS).map(function (k) { return '<option value="' + k + '"' + (k === sec ? " selected" : "") + ">" + SECTIONS[k][0] + "</option>"; }).join("") + '</select><div id="cp"></div>';
    function go() { var old = $("#cp", p), c = old.cloneNode(false); old.replaceWith(c); editor(c, sec, SECTIONS[sec][1], function (x) { return sec === "gallery" ? x.name + (x.featured === "نعم" ? " ★" : "") : x.name || x.title || x.q || x.text; }, go); }
    $("#sec", p).onchange = function () { sec = this.value; go(); };
    go();
  }
})();

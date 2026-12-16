// الضاد: التنقل بين القاعات وعرضها
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var AR = function (t) { return String(t == null ? "" : t).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
  var rawEsc = window.dhadEsc, esc = function (t) { return rawEsc(String(t == null ? "" : t).replace(/(^|[^A-Za-z])([0-9]+)/g, function (_, a, n) { return a + AR(n); })); }, press = window.dhadPress, store = window.DhadStore;
  var main = $("#main"), overrides = [], loadState = "wait";

  // المحطات الخمس: goal عدد ما تنجزه الطالبة لتحصل على الختم
  var HALLS = [
    { id: "discover", img: "discover", name: "اكتشفي", glyph: "ع", tone: "navy", goal: 3, seal: "ختم الاكتشاف", title: "عجائب وحقائق", sub: "أشياء مدهشة في لغتك لم تكوني تعرفينها.", task: "افتحي ٣ بطاقات" },
    { id: "sciences", img: "spelling", name: "تعلّمي", glyph: "ن", tone: "black", goal: 2, seal: "ختم المعرفة", title: "علوم العربية وعلماؤها", sub: "جرّبي العلوم بلمسة، وتعرّفي إلى من خدموا لغتنا.", task: "جرّبي علمين مختلفين" },
    { id: "beauty", img: "rhetoric", name: "تذوّقي", glyph: "ج", tone: "black", goal: 2, seal: "ختم الجمال", title: "جماليات العربية", sub: "اقرئي اللوحة، ثم اكشفي لماذا هي جميلة.", task: "اكشفي سرّ لوحتين" },
    { id: "dictionary", img: "dictionary", name: "ابحثي", glyph: "ق", tone: "mist", goal: 3, seal: "ختم الكلمات", title: "القاموس التفاعلي", sub: "ابحثي عن كلمة، أو المسي حرفًا لتتجوّلي في مفرداته.", task: "افتحي ٣ كلمات" },
    { id: "challenge", img: "quiz", name: "تحدّي", glyph: "؟", tone: "navy", goal: 5, seal: "ختم التحدي", title: "هل تعرفين؟", sub: "أسئلة وألغاز خفيفة بلا وقت ولا درجات.", task: "أجيبي عن ٥ بطاقات" },
    { id: "school", img: "school", name: "بصمتنا", glyph: "ب", tone: "sky", seal: "ختم البصمة", title: "بصمة مدرستنا في لغة الضاد", sub: "هنا تُعلَّق إبداعات طالباتنا ومعلماتنا، ويكبر الجدار معنا طوال العام." }
  ];
  var STOPS = HALLS.filter(function (h) { return h.goal; }), SCHOOL = HALLS[5];
  var ALIAS = { wonders: "discover", facts: "discover", scholars: "sciences", create: "school", contribute: "dictionary", quiz: "challenge", graduates: "wall" };
  var LETTERS = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي".split(" ");
  var KINDS = ["خاطرة", "قصيدة", "عبارة أدبية", "نص إبداعي قصير", "إضاءة لغوية"], ROLES = ["طالبة", "معلمة"];

  /* ---------- البيانات: المحتوى الأصلي + تعديلات المشرفة + المشاركات المعتمدة ---------- */
  function base(sec) { return sec === "words" ? window.DHAD_WORDS : window.DHAD_CONTENT[sec] || []; }
  function list(sec, withHidden) {
    var map = {}, seen = {};
    overrides.forEach(function (o) { if (o.section === sec) map[o.id] = o; });
    var out = base(sec).map(function (x) { seen[x.id] = 1; var o = map[x.id]; return o ? Object.assign({}, x, o.data || {}, { id: x.id, hidden: !!o.hidden, edited: true }) : x; });
    overrides.forEach(function (o) { if (o.section === sec && !seen[o.id] && o.data) out.push(Object.assign({}, o.data, { id: o.id, hidden: !!o.hidden, added: true })); });
    return withHidden ? out : out.filter(function (x) { return !x.hidden; });
  }
  var norm = function (s) { return String(s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, " ").trim().toLowerCase(); };
  async function reload() {
    try { overrides = (await store.load()) || []; loadState = "ok"; }
    catch (e) { loadState = "fail"; }
    buildIndex();
  }
  var index = [];
  function buildIndex() { index = list("words").map(function (w) { return { w: w, k: norm(w.word), s: norm(w.syn), r: norm(w.root), m: norm(w.meaning) }; }).sort(function (a, b) { return a.k.localeCompare(b.k, "ar"); }); }

  /* ---------- أدوات ---------- */
  var SM = matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth";
  var tt;
  function toast(t) { var el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove("on"); }, 3600); }
  var MARK = '<svg viewBox="-230 -230 460 460" aria-hidden="true"><use href="#mark"/></svg>';
  function toggle(card) { var o = card.dataset.open !== "true"; card.dataset.open = o; var b = card.querySelector("button"); b.setAttribute("aria-expanded", o); var m = card.querySelector(".more,.pm"); if (m) m.textContent = m.classList.contains("pm") ? (o ? "−" : "+") : (o ? "إغلاق" : "اكشفي المزيد"); }
  function cats(items, all) { var c = []; items.forEach(function (x) { if (c.indexOf(x.cat) < 0) c.push(x.cat); }); return (all ? [all] : []).concat(c); }
  function chipRow(list, on, label) { return '<div class="chips" role="group" aria-label="' + esc(label) + '">' + list.map(function (c) { return '<button class="chip" data-c="' + esc(c) + '" aria-pressed="' + (c === on) + '">' + esc(c) + "</button>"; }).join("") + "</div>"; }
  var draft = { get: function (k) { try { return JSON.parse(sessionStorage.getItem("dhad-" + k) || "{}"); } catch (e) { return {}; } }, set: function (k, v) { try { v ? sessionStorage.setItem("dhad-" + k, JSON.stringify(v)) : sessionStorage.removeItem("dhad-" + k); } catch (e) { /* التخزين غير متاح */ } } };

  var GL = window.DHAD_GLYPHS || {};
  function star(R, r) { var o = []; for (var i = 0; i < 16; i++) { var a = Math.PI * i / 8, q = i % 2 ? r : R; o.push((q * Math.sin(a)).toFixed(1) + " " + (-q * Math.cos(a)).toFixed(1)); } return "M" + o.join("L") + "Z"; }
  function medal(c) { return '<svg class="medal" viewBox="-110 -110 220 220" aria-hidden="true"><path class="m1" d="' + star(108, 82) + '"/><path class="m2" d="' + star(98, 75) + '"/><circle class="m3" r="66"/><path class="m4" transform="scale(.86)" d="' + (GL[c] || "") + '"/></svg>'; }
  // ختم المحطة مجسّم ثلاثي الأبعاد: صورة ثابتة، وشريط لقطات يدور عند فتح المحطة
  function medal3d(h) { return '<span class="medal m3d" data-turn="' + h.img + '"><img src="seals/' + h.img + '.webp" width="400" height="400" alt="' + h.seal + '"><i aria-hidden="true"></i></span>'; }
  function turn(box) {
    if (!box || SM === "auto") return;
    var pic = new Image(), strip = box.querySelector("i");
    pic.onload = function () {
      var t0 = 0, T = 1500;
      strip.style.backgroundImage = "url(" + pic.src + ")"; box.classList.add("go");
      requestAnimationFrame(function step(t) {
        if (!box.isConnected) return;
        t0 = t0 || t; var k = Math.min(1, (t - t0) / T), f = 7 + 7 * Math.sin(k * Math.PI * 2) * (1 - k * .35);
        strip.style.backgroundPositionX = Math.round(f) / 14 * 100 + "%";
        if (k < 1) requestAnimationFrame(step); else box.classList.remove("go");
      });
    };
    pic.src = "seals/" + box.dataset.turn + "-turn.webp";
  }

  /* ---------- رحلة الأختام: تُحفظ على الجهاز نفسه فقط ---------- */
  var trip = (function () { try { return JSON.parse(localStorage.getItem("dhad-trip")) || {}; } catch (e) { return {}; } })();
  function saveTrip() { try { localStorage.setItem("dhad-trip", JSON.stringify(trip)); } catch (e) { /* تبقى في الذاكرة */ } }
  function got(h) { return !h.goal ? 0 : Math.min(h.goal, (trip[h.id] || []).length); }
  function done(h) { return h.goal ? got(h) >= h.goal : !!trip.school; } // ختم البصمة شرفي لمن شاركت
  function seals() { return STOPS.filter(done).length; }
  function tick(id, what) {
    var h = STOPS.find(function (x) { return x.id === id; }), a = trip[id] = trip[id] || [], was = done(h);
    if (a.indexOf(what) < 0) { a.push(what); saveTrip(); }
    if (!was && done(h)) { turn($(".m3d")); toast(seals() === STOPS.length ? "اكتملت أختامك الخمسة! شهادتك جاهزة." : "حصلتِ على " + h.seal + "."); }
    drawTrip();
  }
  function honor() { var was = trip.school; trip.school = true; saveTrip(); drawTrip(); if (!was) toast("نلتِ ختم البصمة الشرفي على شهادتك."); }
  function seal(h) { return '<span class="seal' + (done(h) ? " on" : "") + '"><img src="seals/' + h.img + '-s.webp" width="112" height="112" alt=""></span>'; }
  function drawTrip() {
    var n = seals(), t = $("#trip");
    t.innerHTML = STOPS.map(seal).join("") + "<b>" + (n === STOPS.length ? "شهادتك جاهزة" : AR(n + " من " + STOPS.length)) + "</b>";
    t.setAttribute("aria-label", "رحلتك: " + n + " من " + STOPS.length + " أختام. افتحي صفحة الشهادة");
    t.classList.toggle("full", n === STOPS.length);
    var m = $("#mission"); if (!m) return;
    if (m.dataset.h === "school") { m.classList.toggle("ok", done(SCHOOL)); m.innerHTML = seal(SCHOOL) + "<p><b>" + (done(SCHOOL) ? "نلتِ ختم البصمة" : "اتركي بصمتك لتنالي ختمًا شرفيًّا") + "</b><span>" + (done(SCHOOL) ? "سيظهر على شهادتك عند اكتمال رحلتك." : "اختياري، ويظهر على شهادتك.") + '</span></p><button class="btn small" data-write>اكتبي الآن</button>'; return; }
    var i = STOPS.findIndex(function (x) { return x.id === m.dataset.h; }), h = STOPS[i], next = STOPS[i + 1];
    m.classList.toggle("ok", done(h));
    m.innerHTML = seal(h) + "<p><b>" + (done(h) ? "نلتِ " + h.seal : "مهمتك: " + h.task) + "</b><span>" + (done(h) ? (n === STOPS.length ? "اكتملت رحلتك، وشهادتك بانتظارك." : "تجوّلي كما تشائين، أو تابعي رحلتك.") : AR("أنجزتِ " + got(h) + " من " + h.goal)) + "</span></p>" +
      (done(h) ? '<a class="btn small" href="#' + (n === STOPS.length || !next ? "certificate" : next.id) + '">' + (n === STOPS.length ? "استلمي شهادتك" : next ? "المحطة التالية: " + next.name : "تابعي أختامك") + "</a>" : "");
  }

  /* ---------- الرئيسية ---------- */
  var views = {};
  function pickWork() { var w = list("gallery").sort(byDate); return w.find(function (x) { return x.featured === "نعم"; }) || w[0]; }
  function byDate(a, b) { return (+b.date || 0) - (+a.date || 0); }
  function homeSchool() {
    var w = pickWork(), s = list("site")[0] || base("site")[0];
    return "<div><h2>بصمة مدرستنا في لغة الضاد</h2>" + (w ? "<blockquote>" + esc(w.text.length > 170 ? w.text.slice(0, 170).replace(/\s+\S*$/, "") + "…" : w.text) + '</blockquote><p class="by">' + esc(w.kind) + " بقلم " + (w.role === "معلمة" ? "المعلمة " : "") + esc(w.name) + "</p>" : '<p class="lead">' + esc(s.theme) + "</p>") + '</div><a class="btn" href="#school">' + (w ? "ادخلي قاعة بصمتنا" : "اتركي أول بصمة") + "</a>";
  }
  views.home = function (el) {
    var s = list("site")[0] || base("site")[0], words = index.map(function (x) { return x.w; });
    el.innerHTML = (s.notice ? '<p class="notice">' + esc(s.notice) + "</p>" : "") +
      '<section class="official"><div class="wrap"><img src="school-logo.png" width="868" height="726" alt="شعار ' + esc(s.org) + '"><div><p class="sn">' + esc(s.org) + "</p><p>تُقدّم معرضها الرقمي احتفاءً باليوم العالمي للغة العربية</p></div></div></section>" +
      '<section class="hero"><div class="wrap lobby"><div class="say-hi"><p class="day">١٨ ديسمبر</p><h1 tabindex="-1">الضاد<span>حكاية لغة وهوية</span></h1><p class="slogan">' + esc(s.slogan) + '</p><p class="intro">' + esc(s.intro) + '</p><a class="btn" id="go"></a></div><div id="emb"></div></div>' +
      '<nav class="arcade wrap" aria-label="محطات الرحلة">' + HALLS.map(function (h) { return '<a class="door' + (done(h) ? " done" : "") + '" href="#' + h.id + '">' + '<img src="seals/' + h.img + '.webp" width="400" height="400" alt="">' + "<span>" + h.name + "<small>" + (h === SCHOOL ? "جدارٌ حيّ لمدرستنا" : done(h) ? "نلتِ الختم" : h.title) + "</small></span></a>"; }).join("") + "</nav></section>" +
      '<section class="ours"><div class="wrap">' + homeSchool() + "</div></section>" +
      '<section class="prize"><div class="wrap"><div><h2>خمس محطات، وشهادة باسمك</h2><p>في كل محطة مهمة قصيرة تمنحك ختمًا. اجمعي الأختام الخمسة، ثم اكتبي اسمك واحفظي شهادتك صورةً تطبعينها أو تشاركينها.</p><p class="row"><a class="btn dark" href="#certificate">رحلتي وشهادتي</a><a class="btn line" href="#wall">حائط الشهادات</a></p></div><canvas id="mini" width="1240" height="877" role="img" aria-label="نموذج للشهادة"></canvas></div></section>';
    $("#emb", el).append($("#emblem").content.cloneNode(true));
    var nx = STOPS.find(function (h) { return !done(h); }), go = $("#go", el);
    go.textContent = !nx ? "استلمي شهادتك" : seals() || got(nx) ? "أكملي رحلتك" : "ابدئي رحلة الاكتشاف"; go.href = "#" + (nx ? nx.id : "certificate");
    window.dhadCertificate($("#mini", el), { name: "اسمك هنا", org: s.org, principal: s.principal, counselor: s.counselor });
  };

  /* ---------- اكتشفي: عجائب وحقائق ---------- */
  views.discover = function (el) {
    var tail2 = function (x) { return '</button><div class="fold"><div><p>' + esc(x.body) + "</p></div></div></article>"; };
    var card = function (x) { return '<article class="card" data-id="' + rawEsc(x.id) + '"><button aria-expanded="false"><span class="art" aria-hidden="true" data-n="' + Math.min(4, Math.ceil((x.art || x.title).length / 4)) + '">' + esc(x.art || x.title) + "</span><h3>" + esc(x.title) + '</h3><p class="tease">' + esc(x.teaser) + '</p><span class="more">اكشفي المزيد</span>' + tail2(x); };
    var fact = function (x) { return '<article class="fact" data-id="' + rawEsc(x.id) + '"><button aria-expanded="false"><span class="fig' + (/^[0-9][0-9 \/]*م?$/.test(x.figure) ? " num" : "") + '">' + esc(x.figure) + "</span><h3>" + esc(x.title) + '</h3><span class="more">اكشفي المزيد</span>' + tail2(x); };
    var W = list("wonders"), F = list("facts"), plus = function (L, k, t) { var n = L.filter(function (x) { return x.more; }).length; return n ? '<p class="row"><button class="btn line small" data-all="' + k + '">' + t + AR(" (" + n + ")") + "</button></p>" : ""; };
    var core = function (x) { return !x.more; }, rest = function (x) { return x.more; };
    el.innerHTML = '<div class="wall" id="ww">' + W.filter(core).map(card).join("") + "</div>" + plus(W, "ww", "اعرضي بقية العجائب") +
      '<h2 class="h2">العربية في أرقام</h2><div class="facts" id="ff">' + F.filter(core).map(fact).join("") + "</div>" + plus(F, "ff", "اعرضي بقية الحقائق") +
      '<details class="ask" id="labs"><summary><b>جرّبي بنفسك</b><span>شجرة الجذر، ورحلة الحرف من الجوف إلى الشفتين</span></summary><div class="in"><div class="duo"><section class="panel" id="tree"></section><section class="panel zonep" id="zones"></section></div></div></details>';
    window.dhadTree($("#tree", el)); window.dhadZones($("#zones", el));
    el.addEventListener("click", function (e) {
      var k = e.target.closest(".card,.fact"), a = e.target.closest("[data-all]");
      if (k && e.target.closest("button")) { toggle(k); tick("discover", k.dataset.id); }
      else if (a) { var w = a.dataset.all === "ww"; $("#" + a.dataset.all, el).insertAdjacentHTML("beforeend", (w ? W : F).filter(rest).map(w ? card : fact).join("")); a.parentElement.remove(); }
    });
  };

  /* ---------- العلوم ---------- */
  views.sciences = function (root) {
    root.innerHTML = '<div id="sci"></div><h2 class="h2">علماء خدموا العربية</h2><div id="sch"></div>';
    scholars($("#sch", root));
    var el = $("#sci", root), items = list("sciences"), k = 0;
    el.innerHTML = '<div class="sci"><div role="tablist" aria-label="علوم اللغة" aria-orientation="vertical">' + items.map(function (s, i) { return '<button role="tab" id="t-' + esc(s.id) + '" aria-controls="sci-p" data-k="' + i + '"><b>' + esc(s.title) + "</b><span>" + esc(s.teaser) + "</span></button>"; }).join("") + '</div><section id="sci-p" role="tabpanel" tabindex="0"></section></div>';
    function show(i) {
      k = i; var s = items[i], p = $("#sci-p", el);
      $$("[role=tab]", el).forEach(function (t, j) { t.setAttribute("aria-selected", j === i); t.tabIndex = j === i ? 0 : -1; });
      if (!s) return;
      p.setAttribute("aria-labelledby", "t-" + s.id);
      p.innerHTML = '<h2 class="h2">' + esc(s.title) + ": " + esc(s.teaser) + '</h2><p class="def">' + esc(s.body) + '</p><p class="extra">' + esc(s.extra) + "</p>" + (window.dhadDemos[s.id] ? '<div class="demo"></div>' : "");
      if (window.dhadDemos[s.id]) { var dm = $(".demo", p); window.dhadDemos[s.id](dm); dm.addEventListener("click", function (e) { if (e.target.closest("button")) tick("sciences", s.id); }); }
    }
    var tl = $("[role=tablist]", el);
    tl.onclick = function (e) { var b = e.target.closest("[data-k]"); if (b) { show(+b.dataset.k); if (innerWidth < 820) $("#sci-p", el).scrollIntoView({ block: "start", behavior: SM }); } };
    tl.onkeydown = arrows(function (d) { show((k + d + items.length) % items.length); $$("[role=tab]", el)[k].focus(); });
    show(0);
  };
  function arrows(fn) { return function (e) { var d = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); fn(d); } }; }

  /* ---------- العلماء ---------- */
  function scholars(el) {
    var all = list("scholars"), items = all.filter(function (x) { return !x.more || el.dataset.full; }), k = 0;
    el.innerHTML = '<div class="niches" role="tablist" aria-label="العلماء بترتيب زمني">' + items.map(function (s, i) { return '<button class="niche" role="tab" data-k="' + i + '" aria-controls="bio"><i aria-hidden="true"><em>' + esc(s.seal || s.name) + "</em></i><b>" + esc(s.name) + "</b><span>" + esc(s.dates.split("/")[0]) + "</span></button>"; }).join("") + '</div><section class="bio" id="bio" role="tabpanel" aria-live="polite"></section>' + (all.length > items.length ? '<p class="row" style="margin-top:18px"><button class="btn line small" data-all>' + AR("اعرضي بقية العلماء (" + (all.length - items.length) + ")") + "</button></p>" : "");
    function show(i, scroll) {
      k = i; var s = items[i]; if (!s) return;
      $$(".niche", el).forEach(function (n, j) { n.setAttribute("aria-selected", j === i); n.tabIndex = j === i ? 0 : -1; });
      $("#bio", el).innerHTML = "<header><h2>" + esc(s.name) + "</h2><p>" + esc(s.title) + '</p><p style="font-size:18px">' + esc(s.dates) + "</p></header><div><p>" + esc(s.body) + "</p><h3>أبرز إسهاماته</h3><p>" + esc(s.works) + '</p><nav aria-label="تنقّل بين العلماء"><button class="btn line small" data-s="-1"' + (i ? "" : " disabled") + '>السابق</button><button class="btn dark small" data-s="1"' + (i < items.length - 1 ? "" : " disabled") + ">التالي</button></nav></div>";
      if (s.name === "عائشة عبد الرحمن") $("#bio h3", el).textContent = "أبرز إسهاماتها";
      if (scroll) { var n = $$(".niche", el)[i], box = n.parentElement; box.scrollBy({ left: n.getBoundingClientRect().left + n.offsetWidth / 2 - box.getBoundingClientRect().left - box.offsetWidth / 2, behavior: SM }); }
    }
    el.onclick = function (e) { var n = e.target.closest("[data-k]"), s = e.target.closest("[data-s]"); if (e.target.closest("[data-all]")) { el.dataset.full = 1; scholars(el); } else if (n) show(+n.dataset.k, true); else if (s) show(k + +s.dataset.s, true); };
    $(".niches", el).onkeydown = arrows(function (d) { show((k + d + items.length) % items.length, true); $$(".niche", el)[k].focus({ preventScroll: true }); });
    show(0);
  }

  /* ---------- الجماليات ---------- */
  views.beauty = function (el) {
    el.classList.add("stack");
    var items = list("beauty"), names = { "شعر": "روائع الشعر", "قرآن": "من بلاغة القرآن", "بلاغة": "تشبيه واستعارة وكناية", "عبارات": "عبارات أدبية" }, cs = cats(items), cat = cs[0], k = 0, open = false;
    el.innerHTML = '<div class="chips" role="group" aria-label="أبواب الجمال">' + cs.map(function (c, i) { return '<button class="chip" data-c="' + esc(c) + '" aria-pressed="' + !i + '">' + esc(names[c] || c) + "</button>"; }).join("") + '</div><figure class="folio" aria-live="polite"></figure><div class="row between"><button class="btn line" data-s="-1">اللوحة السابقة</button><span class="pos"></span><button class="btn dark" data-s="1">اللوحة التالية</button></div>';
    var f = $(".folio", el);
    function draw() {
      var L = items.filter(function (x) { return x.cat === cat; }), x = L[k = (k + L.length) % L.length], q = x.cat === "قرآن";
      f.classList.toggle("q", q);
      var ls = x.text.split("\n"), pair = ls.length === 2;
      f.innerHTML = MARK + '<blockquote class="' + (pair ? "pair" : "") + '">' + (pair ? "<span>" + esc(ls[0]) + "</span><span>" + esc(ls[1]) + "</span>" : (q ? "﴿" : "") + esc(x.text) + (q ? "﴾" : "")) + '</blockquote><figcaption class="by">' + esc(x.by) + "</figcaption>" + (open ? '<p class="why">' + esc(x.body) + "</p>" : "") + '<div class="row"><button class="btn line small" data-why aria-expanded="' + open + '">' + (open ? "أخفي الشرح" : "اكشفي سرّ الجمال") + "</button></div>";
      $(".pos", el).textContent = AR("اللوحة " + (k + 1) + " من " + L.length);
    }
    el.onclick = function (e) {
      var c = e.target.closest(".chip"), s = e.target.closest("[data-s]");
      if (c) { cat = c.dataset.c; k = 0; open = false; press(c.parentElement, c); draw(); }
      else if (s) { k += +s.dataset.s; open = false; draw(); }
      else if (e.target.closest("[data-why]")) { open = !open; draw(); $("[data-why]", el).focus({ preventScroll: true }); if (open) tick("beauty", $("blockquote", f).textContent.slice(0, 24)); }
    };
    draw();
  };

  /* ---------- القاموس ---------- */
  var dictState = { q: "", letter: "ض", max: 8 };
  function search(q) {
    var n = norm(q), bare = n.replace(/^ال(?=..)/, "");
    if (!n) return [];
    return index.map(function (x) {
      var s = x.k === n || x.k === bare ? 0 : x.k.indexOf(bare) === 0 ? 1 : x.k.indexOf(bare) > 0 ? 2 : x.s.split("، ").indexOf(bare) >= 0 ? 3 : x.r === bare ? 3 : x.s.indexOf(bare) >= 0 ? 4 : bare.length > 2 && x.m.indexOf(bare) >= 0 ? 5 : 9;
      return [s, x.w];
    }).filter(function (a) { return a[0] < 9; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (a) { return a[1]; });
  }
  views.dictionary = function (root) {
    root.innerHTML = '<div id="dic"></div><details class="ask" id="addw"><summary><b>أثري قاموسنا بكلمة</b><span>أضيفي كلمة تعرفينها لتظهر هنا بعد مراجعة المشرفة (اختياري)</span></summary><div class="in"></div></details>';
    contribute($("#addw .in", root));
    var el = $("#dic", root), st = dictState;
    el.innerHTML = '<div class="dict"><aside><label for="q">ابحثي عن كلمة أو معنى أو مرادف</label><input type="search" id="q" autocomplete="off" enterkeyhint="search" placeholder="مثال: غيث"><div class="keys" role="group" aria-label="الحروف العربية">' + LETTERS.map(function (l) { return '<button data-l="' + l + '" aria-pressed="false" aria-label="حرف ' + l + '">' + (l === "ه" ? "هـ" : l) + "</button>"; }).join("") + '</div></aside><section aria-live="polite"><h2 class="h2" id="dh"></h2><div id="res"></div></section></div>';
    var q = $("#q", el), res = $("#res", el);
    q.value = st.q;
    function links(s) { return '<span class="links">' + s.split("،").map(function (t) { t = t.trim(); return '<button data-find="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") + "</span>"; }
    function draw() {
      var L = st.q ? search(st.q) : index.filter(function (x) { return x.k[0] === st.letter; }).map(function (x) { return x.w; });
      $$(".keys button", el).forEach(function (b) { b.setAttribute("aria-pressed", !st.q && b.dataset.l === st.letter); });
      $("#dh", el).textContent = (st.q ? "نتائج «" + st.q + "»: " : "حرف " + (st.letter === "ه" ? "الهاء" : "«" + st.letter + "»") + "، عدد الكلمات: ") + AR(L.length);
      res.innerHTML = L.length ? L.slice(0, st.max).map(function (w, i) {
        var o = false;
        return '<article class="entry" data-id="' + rawEsc(w.id) + '" data-open="' + o + '"><button aria-expanded="' + o + '"><span class="hw">' + esc(w.word) + '</span><span class="mn">' + esc(w.meaning) + '</span><span class="pm" aria-hidden="true">' + (o ? "−" : "+") + '</span></button><div class="fold"><div><dl>' +
          (w.root ? "<dt>الجذر</dt><dd>" + esc(w.root.split("").join(" ")) + "</dd>" : "") + (w.syn ? "<dt>المرادفات</dt><dd>" + links(w.syn) + "</dd>" : "") + (w.ant ? "<dt>الأضداد</dt><dd>" + links(w.ant) + "</dd>" : "") + (w.example ? "<dt>مثال</dt><dd>" + esc(w.example) + "</dd>" : "") + (w.by ? "<dt>أضافتها</dt><dd>" + esc(w.by) + "</dd>" : "") + "</dl></div></div></article>";
      }).join("") + (L.length > st.max ? '<p class="row" style="margin-top:18px"><button class="btn line" data-more>اعرضي المزيد</button></p>' : "") :
        '<div class="empty"><p>لم نجد «' + esc(st.q || st.letter) + '» في القاموس بعد.<br>جرّبي كتابتها بلا تشكيل، أو كوني أول من تضيفها.</p><button class="btn dark" data-add>أضيفي كلمة</button></div>';
    }
    var t; q.oninput = function () { clearTimeout(t); t = setTimeout(function () { st.q = q.value.trim(); st.max = 8; draw(); }, 120); };
    el.onclick = function (e) {
      var l = e.target.closest("[data-l]"), f = e.target.closest("[data-find]"), en = e.target.closest(".entry");
      if (l) { st.letter = l.dataset.l; st.q = q.value = ""; st.max = 8; draw(); if (innerWidth < 940) $("#dh", el).scrollIntoView({ behavior: SM }); }
      else if (f) { st.q = q.value = f.dataset.find; st.max = 8; draw(); $("#dh", el).scrollIntoView({ block: "center" }); }
      else if (e.target.closest("[data-more]")) { st.max += 24; draw(); }
      else if (e.target.closest("[data-add]")) { var a = $("#addw"); a.open = true; a.scrollIntoView({ behavior: SM }); }
      else if (en && e.target.closest("button")) { toggle(en); if (en.dataset.open === "true") tick("dictionary", en.dataset.id); }
    };
    draw();
  };

  /* ---------- النماذج ---------- */
  function field(id, label, hint, html) { return '<div><label for="' + id + '">' + label + (hint ? '<span class="hint">' + hint + "</span>" : "") + "</label>" + html + '<p class="err" id="' + id + '-e"></p></div>'; }
  var nameField = function (p) { return field(p + "-name", "اسم المشاركة", "الاسم الأول أو اسم مستعار. يظهر مع المشاركة عند نشرها.", '<input type="text" id="' + p + '-name" name="name" maxlength="40" autocomplete="off" aria-describedby="' + p + '-name-e">'); };
  var ar = /[ء-ي]/, contact = /@|https?:|www\.|[0-9٠-٩]{6,}/i;
  var rules = {
    name: function (v) { return v.length < 2 ? "اكتبي اسمك الأول أو اسمًا مستعارًا." : /[0-9٠-٩@]/.test(v) ? "اكتبي الاسم بلا أرقام أو رموز." : ""; },
    word: function (v) { return v.length < 2 ? "اكتبي الكلمة." : !/^[ء-ْٰٱ ]+$/.test(v) ? "اكتبي الكلمة بحروف عربية فقط." : ""; },
    meaning: function (v) { return v.length < 3 || !ar.test(v) ? "اكتبي معنى الكلمة بالعربية." : contact.test(v) ? "لا تكتبي روابط أو أرقام تواصل." : ""; },
    example: function (v) { return v.length < 5 || !ar.test(v) ? "اكتبي جملة قصيرة فيها الكلمة." : contact.test(v) ? "لا تكتبي روابط أو أرقام تواصل." : ""; },
    text: function (v) { return v.length < 5 || !ar.test(v) ? "اكتبي نصّك بالعربية." : contact.test(v) ? "لا تكتبي روابط أو أرقام تواصل." : ""; },
    role: function () { return ""; },
    kind: function (v) { return v ? "" : "اختاري نوع المشاركة."; }
  };
  function bindForm(form, key, type, names, thanks, onInput, again) {
    var d = draft.get(key);
    var read = function () { var o = {}; names.forEach(function (n) { o[n] = String(form.elements[n].value || "").trim(); }); return o; };
    names.forEach(function (n) { if (d[n]) form.elements[n].value = d[n]; });
    var mark = function (n, msg) { var c = form.elements[n]; c.setAttribute("aria-invalid", !!msg); $("#" + c.id + "-e").textContent = msg; };
    form.oninput = function (e) { draft.set(key, read()); if (e.target.getAttribute("aria-invalid") === "true") mark(e.target.name, rules[e.target.name](e.target.value.trim())); onInput(read()); };
    onInput(read());
    form.onsubmit = async function (e) {
      e.preventDefault();
      var o = read(), bad = names.filter(function (n) { var m = rules[n](o[n]); mark(n, m); return m; });
      if (bad.length) { form.elements[bad[0]].focus(); return; }
      var b = $("[type=submit]", form), label = b.textContent; b.disabled = true; b.textContent = "جارٍ الحفظ…"; $(".send-err", form).textContent = "";
      try {
        await store.submit(type, o, form.elements.website.value);
        draft.set(key, null); honor();
        var t = document.createElement("div"); t.className = "thanks"; t.tabIndex = -1; t.setAttribute("role", "status");
        t.innerHTML = MARK + "<h2>" + esc(thanks[0].replace("%", o.name)) + "</h2><p>" + esc(thanks[1]) + '</p><button class="btn dark">' + esc(thanks[2]) + "</button>";
        form.replaceWith(t); t.focus({ preventScroll: true }); t.scrollIntoView({ block: "center", behavior: SM });
        $("button", t).onclick = again;
      } catch (err) { $(".send-err", form).textContent = err.message + " نصّك محفوظ هنا ولم يُفقد."; b.disabled = false; b.textContent = label; }
    };
  }
  var tail = '<div class="hp" aria-hidden="true"><label>لا تملئي هذا الحقل<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div><p class="err send-err" role="alert"></p>';

  function contribute(el) {
    el.innerHTML = '<form class="sheet two" novalidate>' + nameField("c") +
      field("c-word", "الكلمة العربية", "", '<input type="text" id="c-word" name="word" maxlength="40" autocomplete="off" aria-describedby="c-word-e">') +
      field("c-meaning", "معناها", "", '<textarea id="c-meaning" name="meaning" rows="2" maxlength="300" aria-describedby="c-meaning-e"></textarea>') +
      field("c-example", "مثال على استخدامها", "", '<textarea id="c-example" name="example" rows="2" maxlength="300" aria-describedby="c-example-e"></textarea>') + tail +
      '<p class="hint full" id="dup" aria-live="polite"></p><button class="btn dark full" type="submit">أرسلي الكلمة للمراجعة</button></form>';
    var fresh = function () { contribute(el); };
    bindForm($("form", el), "word", "word", ["name", "word", "meaning", "example"], ["شكرًا يا %، أثريتِ قاموسنا بكلمة", "وصلت كلمتك إلى المشرفة، وستظهر في القاموس بعد اعتمادها.", "أضيفي كلمة أخرى"], function (o) {
      var n = norm(o.word); $("#dup", el).textContent = n && index.some(function (x) { return x.k === n; }) ? "هذه الكلمة موجودة في القاموس. يمكنك إرسالها إن كان لها معنى آخر." : "";
    }, fresh);
  }

  /* ---------- بصمة مدرستنا في لغة الضاد ---------- */
  var MONTHS = "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر".split(" ");
  var month = function (t) { var d = new Date(+t || 0); return d.getFullYear() * 12 + d.getMonth(); }, monthName = function (m) { return AR(MONTHS[m % 12] + " " + Math.floor(m / 12)); };
  var author = function (w) { return (w.role === "معلمة" ? "المعلمة " : "") + esc(w.name); };
  views.school = function (el) {
    var s = list("site")[0] || base("site")[0], works = list("gallery").sort(byDate), gifts = list("words").filter(function (w) { return w.by; }).sort(byDate), top = pickWork(), who = "الكل", q = "", mon = "", max = 9;
    var names = {}; works.forEach(function (w) { names[norm(w.name)] = 1; }); gifts.forEach(function (w) { names[norm(w.by)] = 1; });
    var months = works.map(function (w) { return month(w.date); }).filter(function (m, i, a) { return m > 12 && a.indexOf(m) === i; });
    el.innerHTML = '<section class="theme"><div><p>موضوع الشهر' + (s.org ? " في " + esc(s.org) : "") + "</p><h2>" + esc(s.theme) + '</h2></div><button class="btn dark" data-write>اكتبي فيه</button></section>' +
      (top ? '<figure class="crown">' + MARK + "<blockquote>" + esc(top.text) + "</blockquote><figcaption><b>" + author(top) + "</b><span>" + esc(top.kind) + (top.featured === "نعم" ? "، العمل المختار" : "، أحدث عمل") + "</span></figcaption></figure>" : "") +
      (works.length + gifts.length ? '<dl class="pulse"><div><dt>عمل إبداعي</dt><dd>' + AR(works.length) + "</dd></div><div><dt>كلمة أُهديت للقاموس</dt><dd>" + AR(gifts.length) + "</dd></div><div><dt>اسم ترك بصمته</dt><dd>" + AR(Object.keys(names).length) + "</dd></div></dl>" : "") +
      (works.length ? '<h2 class="h2">جدار البصمات</h2><div class="sift">' + chipRow(["الكل", "الطالبات", "المعلمات"], "الكل", "صاحبات الأعمال") + '<div><label class="sr" for="mo">الشهر</label><select id="mo"><option value="">كل الأشهر</option>' + months.map(function (m) { return '<option value="' + m + '">' + monthName(m) + "</option>"; }).join("") + '</select></div><div><label class="sr" for="wq">ابحثي في الأعمال</label><input type="search" id="wq" autocomplete="off" placeholder="ابحثي بالاسم أو النوع أو النص"></div></div><div id="wl" aria-live="polite"></div>' :
        '<h2 class="h2">الجدار ينتظر بصمتك</h2><div class="frames">' + [["قصيدة", "إطارٌ لأول قصيدة"], ["خاطرة", "إطارٌ لأول خاطرة"], ["إضاءة لغوية", "إطارٌ لإضاءة من معلمة"]].map(function (f) { return '<button data-kind="' + f[0] + '">' + MARK + "<b>" + f[1] + "</b><span>علّقي عملك هنا</span></button>"; }).join("") + "</div>") +
      (gifts.length ? '<h2 class="h2">كلماتٌ أهدتها مدرستنا</h2><ul class="gifts">' + gifts.slice(0, 12).map(function (w) { return "<li><b>" + esc(w.word) + "</b><p>" + esc(w.meaning) + "</p><span>هدية " + esc(w.by) + "</span></li>"; }).join("") + "</ul>" : "") +
      '<details class="ask" id="write"><summary><b>اتركي بصمتك</b><span>اكتبي خاطرة أو قصيدة أو معلومة، وتُعلَّق بعد مراجعة المشرفة</span></summary><div class="in"></div></details>';
    var box = $("#write .in", el);
    function makeForm() {
      box.innerHTML = '<form class="sheet two" novalidate>' + nameField("t") +
        field("t-role", "أنتِ", "", '<select id="t-role" name="role">' + ROLES.map(function (k) { return "<option>" + k + "</option>"; }).join("") + "</select>") +
        '<div class="full">' + field("t-kind", "نوع المشاركة", "", '<select id="t-kind" name="kind" aria-describedby="t-kind-e"><option value="">اختاري النوع</option>' + KINDS.map(function (k) { return "<option>" + k + "</option>"; }).join("") + "</select>") + "</div>" +
        '<div class="full">' + field("t-text", "نصّك", '<span id="cnt"></span>', '<textarea id="t-text" name="text" rows="6" maxlength="2000" aria-describedby="t-text-e"></textarea>') + "</div>" + tail + '<button class="btn dark full" type="submit">أرسلي النص للمراجعة</button></form>';
      bindForm($("form", box), "creative", "creative", ["name", "role", "kind", "text"], ["شكرًا يا %، وصلت بصمتك", "ستقرؤها المشرفة، ثم تُعلَّق على جدار المدرسة بعد اعتمادها.", "اكتبي نصًّا آخر"], function (o) { $("#cnt", box).textContent = AR("الأحرف المتبقية: " + (2000 - o.text.length)); }, makeForm);
    }
    makeForm();
    function write(kind) {
      $("#write", el).open = true; var f = $("form", box); if (!f) { makeForm(); f = $("form", box); }
      if (kind) { f.elements.kind.value = kind; if (kind === "إضاءة لغوية") f.elements.role.value = "معلمة"; }
      $("#write", el).scrollIntoView({ block: "start", behavior: SM }); f.elements.name.focus({ preventScroll: true });
    }
    function draw() {
      if (!works.length) return;
      var n = norm(q), L = works.filter(function (w) { return (who === "الكل" || (w.role === "معلمة") === (who === "المعلمات")) && (!mon || month(w.date) === +mon) && (!n || norm(w.text + " " + w.name + " " + w.kind).indexOf(n) >= 0); });
      $("#wl", el).innerHTML = L.length ? '<div class="works">' + L.slice(0, max).map(function (w) { return '<article class="work' + (w.role === "معلمة" ? " t" : "") + '"><p class="k">' + esc(w.kind) + "</p><pre>" + esc(w.text) + "</pre><footer><b>" + author(w) + "</b>" + (+w.date ? "<span>" + monthName(month(w.date)) + "</span>" : "") + "</footer></article>"; }).join("") + "</div>" + (L.length > max ? '<p class="row"><button class="btn line" data-more>اعرضي المزيد</button></p>' : "") : '<div class="empty"><p>لا توجد أعمال تطابق اختيارك.</p></div>';
    }
    if (works.length) { $("#wq", el).oninput = function () { q = this.value; draw(); }; $("#mo", el).onchange = function () { mon = this.value; draw(); }; }
    el.closest(".hall").onclick = function (e) {
      var c = e.target.closest(".chip[data-c]"), k = e.target.closest("[data-kind]");
      if (c) { who = c.dataset.c; press(c.parentElement, c); draw(); } else if (k) write(k.dataset.kind); else if (e.target.closest("[data-write]")) write(); else if (e.target.closest("[data-more]")) { max += 12; draw(); }
    };
    draw();
  };

  /* ---------- هل تعرفين؟ ---------- */
  views.challenge = function (el) {
    var items = list("quiz"), groups = cats(items).map(function (c) { return items.filter(function (i) { return i.cat === c; }); }), L = [], k = 0, x, tried;
    for (var i = 0; L.length < items.length; i++) groups.forEach(function (b) { if (b[i]) L.push(b[i]); });
    L = L.filter(function (q) { return !q.more; }).concat(L.filter(function (q) { return q.more; }));
    var seen = (trip.challenge || []), f0 = L.findIndex(function (q) { return seen.indexOf(q.id) < 0; }); if (f0 > 0) k = f0;
    el.innerHTML = '<section class="stage" aria-live="polite"></section><div class="row between" style="max-width:860px;margin-inline:auto"><button class="btn line" data-s="-1">السابقة</button><span class="pos"></span><button class="btn" data-s="1">البطاقة التالية</button></div>';
    var st = $(".stage", el);
    function draw() {
      x = L[k = (k + L.length) % L.length]; if (!x) return; tried = !x.choices && !x.accept;
      st.innerHTML = '<p class="cat">' + esc(x.cat) + "</p><h2>" + esc(x.q) + "</h2>" +
        (x.choices ? '<div class="opts">' + x.choices.split("\n").filter(Boolean).map(function (c) { return '<button data-o="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + "</div>" : "") +
        (x.accept ? '<form class="try"><label class="sr" for="try">إجابتك</label><input type="text" id="try" autocomplete="off" placeholder="اكتبي محاولتك"><button class="btn dark">تحقّقي</button></form><p class="fb" role="status"></p>' : "") +
        '<div class="a"></div>' + (x.choices ? "" : '<div><button class="btn line small" data-show>أظهري الإجابة</button></div>');
      $(".pos", el).textContent = AR("البطاقة " + (k + 1));
      var f = $(".try", st);
      if (f) f.onsubmit = function (e) {
        e.preventDefault(); var v = norm($("#try", st).value); if (!v) { $(".fb", st).textContent = "اكتبي محاولتك أولًا."; $("#try", st).focus(); return; }
        tried = true;
        var ok = x.accept.split("،").some(function (a) { return norm(a) === v; });
        $(".fb", st).textContent = ok ? "أحسنتِ! «" + $("#try", st).value.trim() + "» إجابة صحيحة." : "ليست في قائمتنا. جرّبي كلمة أخرى، أو أظهري الإجابة.";
        if (ok) reveal();
      };
    }
    function reveal() { $(".a", st).innerHTML = '<div class="ans"><b>' + esc(x.answer) + "</b><p>" + esc(x.body) + "</p></div>"; var b = $("[data-show]", st); if (b) b.hidden = true; $$(".opts button", st).forEach(function (o) { o.disabled = true; if (o.dataset.o === x.answer) o.className = "yes"; }); if (tried) tick("challenge", x.id); }
    el.onclick = function (e) {
      var s = e.target.closest("[data-s]"), o = e.target.closest("[data-o]");
      if (s) { k += +s.dataset.s; draw(); }
      else if (o) { if (o.dataset.o !== x.answer) o.className = "no"; tried = true; reveal(); }
      else if (e.target.closest("[data-show]")) { if (!tried) { $(".fb", st).textContent = "جرّبي كتابة محاولة واحدة أولًا، ثم أظهري الإجابة."; $("#try", st).focus(); } else reveal(); }
    };
    draw();
  };

  /* ---------- الرحلة والشهادة ---------- */
  // بمجرد حفظ الشهادة يُعلَّق الاسم على الحائط
  async function hang(name, note) {
    if (!trip.token) { var a = new Uint8Array(18); crypto.getRandomValues(a); trip.token = Array.from(a, function (n) { return n.toString(16).padStart(2, "0"); }).join(""); saveTrip(); }
    note.hidden = false; note.textContent = "جارٍ تعليق شهادتك على الحائط…";
    try {
      var r = await store.graduate({ name: name, honor: trip.school ? "نعم" : "" }, trip.token);
      trip.hung = true; saveTrip();
      note.innerHTML = r.status === "approved" ? 'عُلّقت شهادتك على حائط الشهادات. <a href="#wall">شاهديها الآن</a>' : "وصلت شهادتك، وستظهر على الحائط بعد مراجعة المشرفة.";
      reload();
    } catch (e) { note.textContent = "لم تصل شهادتك إلى الحائط: " + e.message + " اضغطي «احفظي الشهادة» مرة أخرى."; }
  }

  /* ---------- حائط الشهادات ---------- */
  views.wall = function (el) {
    var q = "", max = 60, known = null, timer, big = el.closest(".hall");
    el.innerHTML = '<div class="wallbar"><p class="total" aria-live="polite"></p><div><label class="sr" for="gq">ابحثي عن اسمك</label><input type="search" id="gq" autocomplete="off" placeholder="ابحثي عن اسمك"></div><button class="btn dark" id="full">عرض على شاشة كبيرة</button></div><div id="gl"></div>';
    function draw() {
      var all = list("graduates").sort(byDate), n = norm(q), L = all.filter(function (g) { return !n || norm(g.name).indexOf(n) >= 0; }), fresh = {};
      if (known) all.forEach(function (g) { if (!known[g.id]) fresh[g.id] = 1; });
      known = {}; all.forEach(function (g) { known[g.id] = 1; });
      $(".total", el).innerHTML = "<b>" + AR(all.length) + "</b> " + (all.length === 1 ? "شهادة على الحائط" : all.length === 2 ? "شهادتان على الحائط" : all.length > 2 && all.length < 11 ? "شهادات على الحائط" : "شهادة على الحائط");
      $("#gl", el).innerHTML = L.length ? '<ul class="certs">' + L.slice(0, max).map(function (g) { return '<li class="' + (fresh[g.id] ? "fresh" : "") + '">' + MARK + "<span>شهادة إتمام</span><b>" + esc(g.name) + "</b>" + (g.honor === "نعم" ? "<em>ختم البصمة الشرفي</em>" : "<em>أتمّت رحلة الضاد</em>") + "</li>"; }).join("") + "</ul>" + (L.length > max ? '<p class="row"><button class="btn line" data-more>اعرضي المزيد</button></p>' : "") :
        '<div class="empty"><p>' + (all.length ? "لم نجد هذا الاسم على الحائط." : loadState === "fail" ? "تعذّر تحميل الحائط الآن. أعيدي فتح الصفحة بعد قليل." : "الحائط ينتظر أول شهادة. أكملي الرحلة وكوني أول اسم هنا.") + '</p><a class="btn dark" href="#certificate">رحلتي وشهادتي</a></div>';
    }
    $("#gq", el).oninput = function () { q = this.value; max = 60; draw(); };
    el.onclick = function (e) { if (e.target.closest("[data-more]")) { max += 120; draw(); } };
    var fs = $("#full", el), off = function () { var on = big.classList.contains("screen"); fs.textContent = on ? "إنهاء العرض" : "عرض على شاشة كبيرة"; };
    fs.onclick = function () {
      var on = !big.classList.contains("screen"); big.classList.toggle("screen", on); max = on ? 400 : 60; off(); draw();
      try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (x) { /* يبقى العرض داخل الصفحة */ }
    };
    document.addEventListener("fullscreenchange", function out() { if (!el.isConnected) return document.removeEventListener("fullscreenchange", out); if (!document.fullscreenElement && big.classList.contains("screen")) { big.classList.remove("screen"); max = 60; off(); draw(); } });
    // الأسماء الجديدة تظهر وحدها دون تحديث الصفحة
    timer = setInterval(async function () { if (!el.isConnected) return clearInterval(timer); if (document.hidden) return; await reload(); if (el.isConnected) draw(); }, 30000);
    draw(); if (known && !list("graduates").length) known = null;
    reload().then(function () { if (el.isConnected) { known = null; draw(); } });
  };

  views.certificate = function (el) {
    var s = list("site")[0] || base("site")[0], full = seals() === STOPS.length;
    el.innerHTML = (full ? '<form class="sheet cform" novalidate><div><label for="cn">اسمك كما تحبّين أن يظهر في الشهادة<span class="hint">عند الحفظ يظهر هذا الاسم للجميع على حائط الشهادات. يكفي اسمك الأول واسم العائلة.</span></label><input type="text" id="cn" maxlength="46" autocomplete="name"></div><button class="btn dark">احفظي الشهادة</button><p class="err full" role="alert"></p><p class="onwall full" role="status" hidden></p></form>' : "") +
      '<div class="certbox"><ol class="stops">' + HALLS.map(function (h) { return '<li class="' + (done(h) ? "ok" : "") + '">' + seal(h) + "<p><b>" + h.seal + "</b><span>" + (h === SCHOOL ? (done(h) ? "شرفي، ويظهر على شهادتك" : "اختياري: شاركي بنص أو كلمة") : done(h) ? "تمّ" : esc(h.task) + AR("، أنجزتِ " + got(h) + " من " + h.goal)) + "</span></p>" + (done(h) ? "" : '<a class="btn line small" href="#' + h.id + '">اذهبي</a>') + "</li>"; }).join("") + '</ol><figure><canvas id="cert" width="2480" height="1754" role="img" aria-label="الشهادة"></canvas><img id="cimg" alt="شهادتك جاهزة للحفظ" hidden>' + (full ? "" : "<figcaption>تُفتح الشهادة بعد جمع الأختام الخمسة.</figcaption>") + "</figure></div>" +
      (seals() || STOPS.some(got) ? '<p><button class="btn line small" id="new">رحلة جديدة لطالبة أخرى</button></p>' : "");
    var cv = $("#cert", el), inp = $("#cn", el), tm;
    var paint = function () { return window.dhadCertificate(cv, { name: (inp && inp.value.trim()) || "اسمك هنا", honor: !!trip.school, org: s.org, principal: s.principal, counselor: s.counselor }); };
    el.querySelector("figure").classList.toggle("locked", !full); paint();
    if (inp) {
      inp.oninput = function () { clearTimeout(tm); $("#cimg", el).hidden = true; cv.hidden = false; tm = setTimeout(paint, 150); };
      $(".cform", el).onsubmit = async function (e) {
        e.preventDefault(); var err = $(".cform .err", el), b = $(".cform .btn", el); err.textContent = "";
        if (inp.value.trim().length < 2) { err.textContent = "اكتبي اسمك أولًا."; inp.focus(); return; }
        if (/[^\p{L}\p{M}\u0640 .'-]/u.test(inp.value.trim())) { err.textContent = "اكتبي الاسم بالحروف فقط، بلا أرقام أو رموز."; inp.focus(); return; }
        b.disabled = true; clearTimeout(tm); hang(inp.value.trim().replace(/\s+/g, " "), $(".onwall", el));
        try {
          await paint();
          var img = $("#cimg", el); img.src = cv.toDataURL("image/png"); img.hidden = false; cv.hidden = true;
          var blob = await new Promise(function (r) { cv.toBlob(r, "image/png"); });
          await store.save("شهادة-الضاد.png", blob); toast("شهادتك جاهزة. مبارك!");
          
        } catch (x) { err.textContent = "لم يكتمل التنزيل التلقائي. اضغطي مطوّلًا على صورة الشهادة ثم اختاري حفظها."; }
        b.disabled = false;
      };
    }
    var nw = $("#new", el);
    if (nw) nw.onclick = function () { if (!nw.dataset.sure) { nw.dataset.sure = 1; nw.textContent = "ستُمحى الأختام الحالية. اضغطي مرة أخرى للتأكيد"; return; } trip = {}; saveTrip(); draft.set("word", null); draft.set("creative", null); location.hash = "#home"; };
  };

  // بيانات المدرسة في الترويسة والتذييل، وتُعدّلها المشرفة من اللوحة
  function identity() {
    var s = list("site")[0] || base("site")[0];
    $$("[data-site]").forEach(function (n) { if (s[n.dataset.site]) n.textContent = s[n.dataset.site]; });
  }

  /* ---------- التوجيه ---------- */
  var first = true;
  function route() {
    var id = (location.hash || "#home").slice(1); id = ALIAS[id] || id; var h = id === "certificate" ? { id: id, tone: "mist", glyph: "ض", title: seals() === STOPS.length ? "مبارك، أتممتِ الرحلة" : "رحلتي وشهادتي", sub: seals() === STOPS.length ? "اكتبي اسمك، وشاهديه يُكتب على شهادتك، ثم احفظيها." : "خمسة أختام تفصلك عن شهادتك." } : id === "wall" ? { id: id, tone: "navy", glyph: "ض", title: "حائط الشهادات", sub: "هنا أسماء طالباتنا اللاتي أتممن رحلة الضاد." } : HALLS.find(function (x) { return x.id === id; });
    if (id === "main") return;
    var admin = id === "admin" && window.dhadAdmin;
    if (!h && !admin) id = "home";
    $$("#nav a").forEach(function (a) { if (a.hash === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    menu(false); identity();
    main.onclick = null; main.innerHTML = "";
    document.title = (h ? h.title + " | " : admin ? "لوحة المشرفة | " : "") + "الضاد.. حكاية لغة وهوية";
    var el = document.createElement("div"); el.className = "hall";
    if (admin) { el.className += " admin"; main.append(el); window.dhadAdmin(el); }
    else if (!h) { main.append(el); views.home(el); }
    else {
      var i = HALLS.indexOf(h), p = i < 0 ? HALLS[HALLS.length - 1] : HALLS[i - 1], n = i < 0 ? null : HALLS[i + 1] || { id: "certificate", title: "رحلتي وشهادتي" };
      el.className += " h-" + h.tone;
      el.innerHTML = '<header class="hall-head"><div class="wrap"><div><h1 tabindex="-1">' + h.title + "</h1><p>" + h.sub + '</p></div>' + (h.img ? medal3d(h) : medal(h.glyph)) + "</div></header>" + (i < 0 ? "" : '<div class="mission" id="mission" data-h="' + h.id + '" aria-live="polite"></div>') + '<div class="room"><div class="wrap"></div></div><nav class="pager" aria-label="المحطة السابقة والتالية"><a href="#' + (p ? p.id : "home") + '"><small>السابق</small>' + (p ? p.title : "الصفحة الرئيسية") + '</a><a href="#' + (n ? n.id : "home") + '"><small>التالي</small>' + (n ? n.title : "الصفحة الرئيسية") + "</a></nav>";
      main.append(el); views[h.id]($(".room .wrap", el)); turn($(".m3d", el));
    }
    drawTrip();
    if (!first) { scrollTo(0, 0); var t = $("h1", el); if (t) t.focus({ preventScroll: true }); }
    first = false;
  }
  var hdr = $(".top"), fixTop = function () { document.documentElement.style.setProperty("--top", hdr.offsetHeight + "px"); };
  if (window.ResizeObserver) new ResizeObserver(fixTop).observe(hdr); fixTop();
  var mb = $("#menu-btn");
  function menu(o) { $("#nav").classList.toggle("open", o); mb.setAttribute("aria-expanded", o); mb.textContent = o ? "إغلاق" : "المحطات"; }
  mb.onclick = function () { menu(mb.getAttribute("aria-expanded") !== "true"); };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mb.getAttribute("aria-expanded") === "true") { menu(false); mb.focus(); } });
  $("#nav").innerHTML = '<a href="#home">الرئيسية</a>' + HALLS.map(function (h) { return '<a href="#' + h.id + '">' + h.name + "<small>" + h.title + "</small></a>"; }).join("") + '<a href="#wall">الحائط<small>حائط الشهادات</small></a>';
  $("#nav").onclick = function (e) { if (e.target.closest("a")) menu(false); };
  $("#skip").onclick = function (e) { e.preventDefault(); main.focus(); };
  addEventListener("hashchange", route);

  window.Dhad = { $: $, $$: $$, esc: rawEsc, list: list, base: base, reload: reload, toast: toast, norm: norm, kinds: KINDS, roles: ROLES, chipRow: chipRow, press: press, store: store, rules: rules, overrides: function () { return overrides; } };
  buildIndex();
  document.addEventListener("DOMContentLoaded", function () {
    route();
    // تُحدَّث القاعة بعد وصول المشاركات، ما لم تبدأ الزائرة الكتابة أو التفاعل
    var touched = false, t = function () { touched = true; };
    addEventListener("pointerdown", t, { once: true }); addEventListener("keydown", t, { once: true });
    reload().then(function () { if (overrides.length && !touched && location.hash !== "#admin") route(); else if (location.hash === "#school" && !touched) route(); });
    try { var day = new Date().toDateString(); if (localStorage.getItem("dhad-visit") !== day) store.visit().then(function () { try { localStorage.setItem("dhad-visit", day); } catch (e) { /* */ } }, function () {}); } catch (e) { /* العدّاد اختياري */ }
  });
})();

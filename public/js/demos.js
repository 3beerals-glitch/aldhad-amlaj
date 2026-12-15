// الأمثلة التفاعلية: شجرة الاشتقاق، مخارج الحروف، وتجارب علوم اللغة الستة
(function () {
  "use strict";
  var esc = window.dhadEsc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var pressOnly = window.dhadPress = function (box, btn) { box.querySelectorAll("[aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn); }); };
  function chips(list, on) { return '<div class="chips">' + list.map(function (t, i) { return '<button class="chip" data-i="' + i + '" aria-pressed="' + (i === on) + '">' + esc(t) + "</button>"; }).join("") + "</div>"; }

  /* شجرة الاشتقاق */
  var ROOTS = [
    { r: "ك ت ب", w: [["كاتِب", "من يقوم بالكتابة"], ["مَكتوب", "ما وقعت عليه الكتابة"], ["مَكتَبة", "مكان الكتب"], ["كِتابة", "مصدر الفعل كتب"], ["كُتَيِّب", "كتاب صغير، تصغير «كتاب»"], ["كَتيبة", "مجموعة من الجنود"], ["مُكاتَبة", "تبادل الرسائل"], ["اِكتَتَبَ", "سجّل اسمه أو طلب أن يُكتب له"]] },
    { r: "ع ل م", w: [["عالِم", "من اتصف بالعلم"], ["مَعلوم", "ما عُرف"], ["عَلّامة", "صاحب علم كثير جدًّا"], ["تَعليم", "مصدر «علّم»"], ["عَلَم", "الراية أو الجبل، لأنه علامة يُهتدى بها"], ["مَعلَم", "ما يُستدل به على المكان"], ["اِستَعلَمَ", "طلب العلم بالشيء"], ["عَلامة", "ما يُعرف به الشيء"]] },
    { r: "س ل م", w: [["سَلام", "الأمان والتحية"], ["سَليم", "الصحيح من الآفات"], ["مُسلِم", "اسم فاعل من «أسلم»"], ["سُلَّم", "ما يُصعد عليه، قيل: سُمّي تفاؤلًا بالسلامة"], ["تَسليم", "مصدر «سلّم»"], ["مُسالِم", "من يميل إلى السلم، اسم فاعل من «سالم»"], ["اِستِسلام", "الانقياد، مصدر «استسلم»"], ["سَلامة", "الأمان من الأذى والعيب"]] }
  ];
  window.dhadTree = function (el) {
    el.innerHTML = "<h2>شجرة الجذر</h2><p>ثلاثة أحرف تصنع كلمات كثيرة. المسي الأغصان.</p>" + chips(ROOTS.map(function (x) { return x.r; }), 0) + '<div class="tree"></div><p class="say" aria-live="polite"></p>';
    var tree = el.querySelector(".tree"), say = el.querySelector(".say");
    function draw(k) {
      var R = ROOTS[k], pts = R.w.map(function (_, i) { var a = Math.PI * 2 * i / R.w.length; return [50 + 39 * Math.sin(a), 50 - 41 * Math.cos(a)]; });
      tree.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#8fa6de" stroke-width=".4">' + pts.map(function (p, i) { var n = pts[(i + 1) % pts.length]; return '<path d="M50 50L' + p + "M" + p + "L" + n + '"/>'; }).join("") + '<circle cx="50" cy="50" r="17" fill="#000e26"/></svg><span class="root">' + esc(R.r) + "</span>" +
        R.w.map(function (w, i) { return '<button aria-pressed="false" data-w="' + i + '" style="left:' + pts[i][0] + "%;top:" + pts[i][1] + '%">' + esc(w[0]) + "</button>"; }).join("");
      pick(0);
    }
    function pick(i) { var k = +el.querySelector(".chip[aria-pressed=true]").dataset.i, w = ROOTS[k].w[i]; pressOnly(tree, tree.querySelector('[data-w="' + i + '"]')); say.innerHTML = "<b>" + esc(w[0]) + ":</b> " + esc(w[1]) + "."; }
    el.onclick = function (e) {
      var c = e.target.closest(".chip"), b = e.target.closest("[data-w]");
      if (c) { pressOnly(el.querySelector(".chips"), c); draw(+c.dataset.i); } else if (b) pick(+b.dataset.w);
    };
    draw(0);
  };

  /* المخارج */
  var ZONES = [
    ["الجوف", "ا و ي", "الفراغ داخل الفم والحلق. تخرج منه حروف المدّ الثلاثة."],
    ["الحلق", "ء هـ ع ح غ خ", "ضعي يدك على حلقك وقولي: ع، ح. ستشعرين بمكان الصوت."],
    ["اللسان", "ق ك ج ش ي ض ل ن ر ط د ت ص ز س ظ ذ ث", "أكثر الحروف تخرج من اللسان: ثمانية عشر حرفًا. والضاد من جانبه."],
    ["الشفتان", "ف ب م و", "قولي: ب، م. ستلتقي شفتاك!"],
    ["الخيشوم", "الغُنّة", "أعلى الأنف. أغلقي أنفك وقولي «نون»، سيتغيّر الصوت!"]
  ];
  window.dhadZones = function (el) {
    el.innerHTML = "<h2>رحلة الحرف من الجوف إلى الشفتين</h2><p>من أين تخرج الحروف؟ اختاري مكانًا وانطقي حروفه.</p><div class=\"zones\">" + ZONES.map(function (z, i) { return '<button aria-pressed="false" data-z="' + i + '"><b>' + z[0] + "</b><em>" + z[1] + "</em></button>"; }).join("") + '</div><p class="say" aria-live="polite"></p>';
    function pick(i) { pressOnly(el, el.querySelector('[data-z="' + i + '"]')); el.querySelector(".say").innerHTML = "<b>" + ZONES[i][0] + ":</b> " + ZONES[i][2]; }
    el.onclick = function (e) { var b = e.target.closest("[data-z]"); if (b) pick(+b.dataset.z); };
    pick(2);
  };

  var D = window.dhadDemos = {};
  /* النحو */
  var SENT = [
    ["جملة ١", [["كتبتْ", "فعل ماضٍ: حدثٌ انتهى."], ["سارةُ", "فاعل: هي التي كتبت. والفاعل مرفوع بالضمة."], ["الدرسَ", "مفعول به: هو الشيء الذي كُتب. وهو منصوب بالفتحة."]]],
    ["جملة ٢", [["تُشرقُ", "فعل مضارع: حدثٌ يحصل الآن أو يتكرر. مرفوع بالضمة."], ["الشمسُ", "فاعل: هي التي تشرق. مرفوع بالضمة."], ["صباحًا", "يخبرنا متى حدث الفعل، واسمه ظرف زمان. منصوب بالفتحة."]]],
    ["جملة ٣", [["البحرُ", "مبتدأ: نبدأ به الجملة ونتحدث عنه. مرفوع بالضمة."], ["جميلٌ", "خبر: يخبرنا شيئًا عن البحر. مرفوع بالضمة."]]],
    ["مع «كان»", [["كانَ", "فعل يدخل على المبتدأ والخبر فيغيّر الخبر."], ["البحرُ", "اسم كان: يبقى مرفوعًا بالضمة."], ["جميلًا", "خبر كان: صار منصوبًا بالفتحة."]]]
  ];
  // عارض عام: مجموعات، ولكل مجموعة كلمات تُلمس فيظهر شرحها
  function tapper(el, title, sets) {
    el.innerHTML = "<h3>" + title + "</h3>" + chips(sets.map(function (s) { return s[0]; }), 0) + '<div class="sentence"></div><p class="say" aria-live="polite"></p>';
    var k = 0, box = el.querySelector(".sentence");
    function draw() { box.innerHTML = sets[k][1].map(function (w, i) { return '<button aria-pressed="false" data-w="' + i + '">' + esc(w[0]) + "</button>"; }).join(""); pick(0); }
    function pick(i) { var w = sets[k][1][i]; pressOnly(box, box.children[i]); el.querySelector(".say").innerHTML = "<b>" + esc(w[0]) + ":</b> " + esc(w[1]); }
    el.onclick = function (e) { var c = e.target.closest(".chip"), b = e.target.closest("[data-w]"); if (c) { k = +c.dataset.i; pressOnly(el.querySelector(".chips"), c); draw(); } else if (b) pick(+b.dataset.w); };
    draw();
  }
  D.nahw = function (el) { tapper(el, "المسي كلمة لتعرفي دورها في الجملة", SENT); };
  /* البلاغة */
  D.balagha = function (el) {
    tapper(el, "المسي أجزاء الصورة", [
      ["تشبيه", [["المعلمةُ", "المشبّه: من نريد أن نصفها."], ["كـ", "أداة التشبيه. ومثلها: كأنّ، ومِثل، ويشبه."], ["الشمعةِ", "المشبّه به: الشيء الذي شبّهناها به."], ["في العطاء", "وجه الشبه: الصفة المشتركة بينهما."]]],
      ["استعارة", [["عانقَ", "العناق يفعله الإنسان، فكيف يعانق الضباب؟ هنا السرّ!"], ["الضبابُ", "تخيّلناه إنسانًا يعانق، من غير أن نقول كلمة «إنسان»."], ["الجبلَ", "صار الجبل كأنه صديق. ما أجمل الصورة!"]]],
      ["كناية", [["فلانةُ", "هي التي نتحدث عنها."], ["بابُها", "باب بيتها."], ["مفتوح", "لا نقصد الباب نفسه، بل نقصد أنها كريمة تستقبل ضيوفها دائمًا."]]]
    ]);
  };
  /* الصرف: الميزان */
  var SCALE = [["كاتب", "ك ا ت ب", "ف ا ع ل", "فاعل", "يدلّ على من قام بالفعل. زدنا الألف."], ["مكتوب", "م ك ت و ب", "م ف ع و ل", "مفعول", "يدلّ على ما وقع عليه الفعل. زدنا الميم والواو."], ["مفتاح", "م ف ت ا ح", "م ف ع ا ل", "مِفعال", "اسم أداة. زدنا الميم والألف."], ["استغفر", "ا س ت غ ف ر", "ا س ت ف ع ل", "استفعل", "طلب المغفرة. زدنا الألف والسين والتاء لمعنى الطلب."], ["تعاون", "ت ع ا و ن", "ت ف ا ع ل", "تفاعُل", "يدلّ على المشاركة بين اثنين أو أكثر. زدنا التاء والألف."], ["متعلّم", "م ت ع لّ م", "م ت ف عّ ل", "مُتَفَعِّل", "من يتعلّم. زدنا الميم والتاء، وشدّدنا اللام."]];
  D.sarf = function (el) {
    el.innerHTML = "<h3>ما الحروف الأصلية في الكلمة؟</h3>" + chips(SCALE.map(function (s) { return s[0]; }), 0) + '<div class="scale"></div><p class="say" aria-live="polite"></p>';
    function draw(k) {
      var s = SCALE[k], a = s[1].split(" "), b = s[2].split(" "), root = [];
      var ok = ["ف", "ع", "ل"], n = 0;
      el.querySelector(".scale").innerHTML = a.map(function (c, i) { var r = b[i][0] === ok[n] && !(s[0] === "استغفر" && i < 3); if (r) { n++; root.push(c[0]); } return '<div class="' + (r ? "r" : "") + '"><b>' + c + "</b><i>" + b[i] + "</i></div>"; }).join("");
      el.querySelector(".say").innerHTML = "<b>" + s[3] + ":</b> " + s[4] + " الحروف الأصلية: " + root.join(" ") + ".";
    }
    el.onclick = function (e) { var c = e.target.closest(".chip"); if (c) { pressOnly(el, c); draw(+c.dataset.i); } };
    draw(0);
  };
  /* العروض */
  var METERS = [
    ["الطويل", "على قدرِ أهلِ العزمِ تأتي العزائمُ", [["عَلى قَدْ", "//o/o", "فعولن"], ["رِ أَهْلِلْعَزْ", "//o/o/o", "مفاعيلن"], ["مِ تَأْتِلْ", "//o/o", "فعولن"], ["عَزائِمو", "//o//o", "مفاعلن"]]],
    ["البسيط", "السيفُ أصدقُ أنباءً من الكتبِ", [["أَسْسَيْفُ أَصْ", "/o/o//o", "مستفعلن"], ["دَقُ أَنْ", "///o", "فَعِلن"], ["باءَنْ مِنَلْ", "/o/o//o", "مستفعلن"], ["كُتُبي", "///o", "فَعِلن"]]],
    ["الكامل", "وإذا صحوتُ فما أقصّرُ عن ندى", [["وَإِذا صَحَوْ", "///o//o", "متفاعلن"], ["تُ فَما أُقَصْ", "///o//o", "متفاعلن"], ["صِرُ عَنْ نَدَنْ", "///o//o", "متفاعلن"]]],
    ["الوافر", "إذا غامرتَ في شرفٍ مرومِ", [["إِذا غامَرْ", "//o/o/o", "مفاعلْتن"], ["تَ في شَرَفِنْ", "//o///o", "مفاعلَتن"], ["مَرومي", "//o/o", "فعولن"]]]
  ];
  var audio, timers = [];
  D.arud = function (el) {
    el.innerHTML = "<h3>اسمعي موسيقى الشعر</h3>" + chips(METERS.map(function (m) { return "بحر " + m[0]; }), 0) + '<p class="def" style="margin-top:14px"></p><div class="feet"></div><div class="row" style="justify-content:flex-start;margin-top:16px"><button class="btn dark small" data-play>اسمعي الإيقاع</button><span class="hint">نقرة قوية للمتحرك، وخافتة للساكن.</span></div>';
    var k = 0;
    function stop() { timers.forEach(clearTimeout); timers = []; el.querySelectorAll(".on").forEach(function (x) { x.classList.remove("on"); }); }
    function draw() { stop(); el.querySelector(".def").textContent = METERS[k][1]; el.querySelector(".feet").innerHTML = METERS[k][2].map(function (f) { return "<div><b>" + f[0] + "</b><code>" + f[1].replace(/o/g, "○") + "</code><span>" + f[2] + "</span></div>"; }).join(""); }
    function play() {
      stop();
      var AC = window.AudioContext || window.webkitAudioContext;
      try { audio = audio || (AC && new AC()); if (audio) audio.resume(); } catch (e) { audio = null; }
      var t = 0, feet = el.querySelectorAll(".feet div");
      METERS[k][2].forEach(function (f, i) {
        timers.push(setTimeout(function () { feet.forEach(function (x, j) { x.classList.toggle("on", i === j); }); }, t));
        f[1].split("").forEach(function (c) { timers.push(setTimeout(function () { beat(c === "/"); }, t)); t += 190; });
        t += 110;
      });
      timers.push(setTimeout(stop, t + 200));
    }
    function beat(strong) { if (!audio) return; var o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime; o.frequency.setValueAtTime(strong ? 210 : 420, n); o.frequency.exponentialRampToValueAtTime(strong ? 70 : 300, n + .12); g.gain.setValueAtTime(strong ? .5 : .1, n); g.gain.exponentialRampToValueAtTime(.001, n + .16); o.connect(g).connect(audio.destination); o.start(n); o.stop(n + .18); }
    el.onclick = function (e) { var c = e.target.closest(".chip"); if (c) { k = +c.dataset.i; pressOnly(el.querySelector(".chips"), c); draw(); } else if (e.target.closest("[data-play]")) play(); };
    draw();
  };
  /* الإملاء: كرسي الهمزة المتوسطة */
  var V = ["كسرة", "ضمة", "فتحة", "سكون"];
  var HAMZA = ["مُتَّكِئين", "سُئِلَ", "سَئِمَ", "أَسْئِلة", "قارِئُون", "شُؤُون", "يَؤُمُّ", "مَسْؤُول", "فِئَة", "مُؤَذِّن", "سَأَلَ", "مَسْأَلة", "بِئْر", "مُؤْمِن", "رَأْس", ""];
  D.imla = function (el) {
    var set = function (name, label, on) { return '<div role="group" aria-label="' + label + '"><p class="lab">' + label + '</p><div class="chips" data-g="' + name + '">' + V.map(function (v, i) { return '<button class="chip" data-v="' + i + '" aria-pressed="' + (i === on) + '">' + v + "</button>"; }).join("") + "</div></div>"; };
    el.innerHTML = "<h3>كيف نكتب الهمزة في وسط الكلمة؟</h3><div class=\"pick\">" + set("h", "حركة الهمزة", 3) + set("b", "حركة الحرف الذي قبلها", 0) + '</div><div class="result" aria-live="polite"></div>';
    var h = 3, b = 0;
    function draw() {
      var m = Math.min(h, b), big = ["ئ", "ؤ", "أ", "ء"][m], r = el.querySelector(".result");
      r.innerHTML = m === 3 ? '<span class="big">؟</span><p>لا تأتي هاتان معًا. غيّري إحدى الحركتين.</p>' :
        '<span class="big">' + big + "</span><p>الأقوى هنا <b>" + ["الكسرة، فنكتبها على نبرة ئـ", "الضمة، فنكتبها على الواو", "الفتحة، فنكتبها على الألف"][m] + "</b>.<br>مثال: <b>" + HAMZA[h * 4 + b] + "</b></p>";
    }
    el.onclick = function (e) { var c = e.target.closest(".chip"); if (!c) return; var g = c.parentElement; pressOnly(g, c); if (g.dataset.g === "h") h = +c.dataset.v; else b = +c.dataset.v; draw(); };
    draw();
    el.insertAdjacentHTML("beforeend", '<p class="hint" style="margin-top:12px">انتبهي، هناك كلمات خاصة نحفظها مثل: قراءة، هيئة.</p>');
  };
  /* المعاجم */
  var LOOK = [["مدرسة", "درس"], ["استخراج", "خرج"], ["مكتوبات", "كتب"], ["انتصار", "نصر"], ["عصافير", "عصفر"]];
  D.maajim = function (el) {
    el.innerHTML = "<h3>أين أجد الكلمة؟</h3>" + chips(LOOK.map(function (l) { return l[0]; }), 0) + '<ol class="steps"></ol>';
    function draw(k) {
      var w = LOOK[k], r = w[1], f = r[0];
el.querySelector(".steps").innerHTML = [["١. الحروف الأصلية", r.split("").join(" "), "احذفي الحروف الزائدة، وأرجعي الجمع إلى المفرد."], ["٢. الحرف الأول", "باب " + f, "افتحي المعجم الوسيط على هذا الحرف."], ["٣. الحرف التالي", r[1] + " ثم " + r[2], "تابعي بالترتيب حتى تجدي الكلمة."]].map(function (s) { return "<li>" + s[0] + "<b>" + s[1] + "</b>" + s[2] + "</li>"; }).join("");
    }
    el.onclick = function (e) { var c = e.target.closest(".chip"); if (c) { pressOnly(el, c); draw(+c.dataset.i); } };
    draw(0);
  };
})();

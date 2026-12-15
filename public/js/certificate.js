// رسم الشهادة على لوحة Canvas بمقاس A4 أفقي
(function () {
  "use strict";
  var W = 2480, H = 1754, C = { navy: "#00173a", blue: "#124890", gold: "#e0a800", sun: "#fcc600", paper: "#ffffff", ink: "#0a1730" };
  var pics = {};
  function load(src) { return pics[src] = pics[src] || new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete pics[src]; no(); }; i.src = src; }); }
  function star(R, r) { var p = new Path2D(); for (var i = 0; i < 16; i++) { var a = Math.PI * i / 8, q = i % 2 ? r : R; p[i ? "lineTo" : "moveTo"](q * Math.sin(a), -q * Math.cos(a)); } p.closePath(); return p; }
  function at(x, c, r, fn) { x.save(); x.translate(c, r); fn(); x.restore(); }
  function fit(x, t, font, size, max) { do { x.font = font.replace("%", size); size -= 4; } while (x.measureText(t).width > max && size > 30); }
  var busy = new WeakMap();
  window.dhadCertificate = function (cv, o) { var p = (busy.get(cv) || Promise.resolve()).then(function () { return paint(cv, o); }); busy.set(cv, p.catch(function () {})); return p; };
  async function paint(cv, o) {
    try { await Promise.all(["700 90px RubikShow", "700 90px Rubik", "400 60px Amiri", "700 60px Amiri"].map(function (f) { return document.fonts.load(f, "ضاد ١٨"); })); } catch (e) { /* خط بديل */ }
    var logo = null;
    try { logo = await load("school-logo.png"); } catch (e) { /* بلا شعار */ }
    var x = cv.getContext("2d"), G = window.DHAD_GLYPHS || {};
    x.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    x.fillStyle = C.navy; x.fillRect(0, 0, W, H);
    // زخرفة الإطار
    x.strokeStyle = "rgba(143,166,222,.4)"; x.lineWidth = 2.5;
    for (var a = 0; a <= W; a += 124) for (var b = 0; b < H + 60; b += 125.3) at(x, a, b, function () { x.stroke(star(46, 35)); x.stroke(star(20, 15)); x.beginPath(); x.moveTo(46, 0); x.lineTo(78, 0); x.moveTo(0, 46); x.lineTo(0, 79); x.stroke(); });
    x.fillStyle = C.sun; x.fillRect(118, 118, W - 236, H - 236);
    x.fillStyle = C.paper; x.fillRect(128, 128, W - 256, H - 256);
    x.strokeStyle = C.gold; x.lineWidth = 3; x.strokeRect(156, 156, W - 312, H - 312);
    [[156, 156], [W - 156, 156], [156, H - 156], [W - 156, H - 156]].forEach(function (c) { at(x, c[0], c[1], function () { x.fillStyle = C.paper; x.fill(star(78, 59)); x.fillStyle = C.navy; x.fill(star(60, 46)); x.strokeStyle = C.sun; x.lineWidth = 3; x.stroke(star(50, 38)); }); });
    // الشعار
    at(x, W / 2, 338, function () { x.strokeStyle = C.gold; x.lineWidth = 3; x.stroke(star(158, 121)); x.fillStyle = C.blue; x.fill(star(142, 108)); x.fillStyle = C.navy; x.beginPath(); x.arc(0, 0, 92, 0, 7); x.fill(); x.fillStyle = C.sun; x.save(); x.scale(1.2, 1.2); x.fill(new Path2D(G["ض"] || "")); x.restore(); });
    if (logo) { var lw = 330; x.drawImage(logo, W - 275 - lw, 218, lw, lw * logo.naturalHeight / logo.naturalWidth); }
    if (o.org) { x.fillStyle = C.navy; x.font = "700 60px RubikShow, Tahoma, sans-serif"; x.textAlign = "right"; x.fillText(o.org, 275 + 470, 330); x.fillStyle = C.ink; x.font = "400 42px Amiri, serif"; x.fillText("اليوم العالمي للغة العربية", 275 + 470, 398); x.textAlign = "center"; }
    x.fillStyle = C.navy; x.font = "700 168px RubikShow, Tahoma, sans-serif"; x.fillText("شهادة إتمام", W / 2, 690);
    x.fillStyle = C.ink; x.font = "400 62px Amiri, serif"; x.fillText("تُمنح هذه الشهادة للطالبة", W / 2, 812);
    x.fillStyle = C.navy; fit(x, o.name, "700 %px RubikShow, Tahoma, sans-serif", 150, 1700); x.fillText(o.name, W / 2, 990);
    var g = x.createLinearGradient(560, 0, W - 560, 0); g.addColorStop(0, "rgba(252,198,0,0)"); g.addColorStop(.5, C.gold); g.addColorStop(1, "rgba(252,198,0,0)"); x.fillStyle = g; x.fillRect(560, 1050, W - 1120, 5);
    x.fillStyle = C.ink; x.font = "400 60px Amiri, serif";
    x.fillText("لإتمامها رحلة «الضاد.. حكاية لغة وهوية» بمحطاتها الخمس،", W / 2, 1150);
    x.fillText("احتفاءً باليوم العالمي للغة العربية" + (o.honor ? "، وقد تركت أثرها في بصمة مدرستنا." : "."), W / 2, 1240);
    // الأختام الخمسة
    var S = ["discover", "spelling", "rhetoric", "dictionary", "quiz"].concat(o.honor ? ["school"] : []);
    for (var n = 0; n < S.length; n++) try { x.drawImage(await load("seals/" + S[n] + ".webp"), W / 2 + ((S.length - 1) / 2 - n) * 190 - 88, 1280, 176, 176); } catch (e) { /* ختم لم يُحمّل */ }
    // التاريخ والجهة
    // تاريخ الشهادة ثابت على اليوم العالمي: 18 ديسمبر من آخر موسم احتفاء
    var d = new Date(), year = d.getFullYear() - (d.getMonth() === 11 ? 0 : 1);
    var date = ("18 ديسمبر " + year).replace(/\d/g, function (n) { return "٠١٢٣٤٥٦٧٨٩"[n]; });
    function foot(cx, label, v) { if (!v) return; x.fillStyle = C.blue; x.font = "400 40px Amiri, serif"; x.fillText(label, cx, 1488); x.fillStyle = C.ink; fit(x, v, "700 %px Amiri, serif", 54, 620); x.fillText(v, cx, 1554); }
    foot(W - 640, "مديرة المدرسة", o.principal); foot(W / 2, "التاريخ", date); foot(640, "الموجهة الطلابية", o.counselor);
  }
})();

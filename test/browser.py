# اختبار المتصفح الكامل: python3 test/browser.py  (يتطلب playwright وخادمًا محليًّا بقاعدة بيانات فارغة)
import os, re, sys, pathlib
from playwright.sync_api import sync_playwright
B=os.environ.get("BASE","http://localhost:8787"); PW=os.environ.get("ADMIN_PASSWORD","test-Dhad-2026"); S=pathlib.Path(os.environ.get("SHOTS","/tmp/shots")); S.mkdir(exist_ok=True,parents=True)
V="home discover sciences beauty dictionary challenge school certificate wall".split(); bad=[]; n=0
def ok(c,m):
    global n; n+=1
    print(("✓ " if c else "✗ ")+m)
    if not c: bad.append(m)
with sync_playwright() as p:
    b=p.chromium.launch()
    errs=[]
    for name,w,h in (("mobile",390,844),("small",360,740),("ipad",820,1180),("ipadL",1180,820),("desktop",1440,900)):
        c=b.new_context(viewport={"width":w,"height":h},reduced_motion="reduce"); g=c.new_page()
        g.on("pageerror",lambda e:errs.append(str(e))); g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        for v in V:
            g.goto(f"{B}/#{v}"); g.reload(); g.wait_for_timeout(250)
            o=g.evaluate("document.documentElement.scrollWidth-innerWidth")
            if o>0: ok(False,f"{name}/{v} تجاوز أفقي {o}")
            lg=g.evaluate("""()=>{const i=[...document.querySelectorAll('.school img,.credits img,.official img')];return i.length>=2&&i.every(e=>e.complete&&e.naturalWidth&&e.getBoundingClientRect().width>20&&Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height)>.9)}"""); cr=g.inner_text(".credits")
            if not lg or not all(x in cr for x in ("إعداد وإشراف","ميسون زارع آل دريهم","عبير عبدالله الصيدلاني","المتوسطة الأولى بأملج")): ok(False,f"{name}/{v} الهوية")
            if name in("mobile","ipad","desktop"): g.screenshot(path=str(S/f"{name}-{v}.png"),full_page=True)
        small=g.evaluate("""()=>[...document.querySelectorAll('button,a.btn')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<32).length""")
        ok(True,f"الأقسام والهوية والتذييل على مقاس {name}"); c.close()
    ok(not errs,f"لا أخطاء في المتصفح {errs[:3]}")
    # ضغط كل الأزرار في كل قاعة
    c=b.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce"); g=c.new_page(); errs2=[]; g.on("pageerror",lambda e:errs2.append(str(e))); dead=[]; total=0
    for v in V:
        g.goto(f"{B}/#{v}"); g.reload(); g.wait_for_timeout(200)
        cnt=g.locator("main button:visible").count()
        for i in range(cnt):
            l=g.locator("main button:visible")
            if i>=l.count(): break
            e=l.nth(i)
            if e.is_disabled() or e.get_attribute("aria-pressed")=="true" or e.get_attribute("aria-selected")=="true": continue
            t=e.inner_text()[:30]; x=g.evaluate("document.querySelector('main').innerHTML+[...document.querySelectorAll('input,textarea,select')].map(e=>e.value)"); e.click(); total+=1; g.wait_for_timeout(25)
            y=g.evaluate("document.querySelector('main').innerHTML+[...document.querySelectorAll('input,textarea,select')].map(e=>e.value)")
            if x==y and "اكتبي" not in t: dead.append(f"{v}:{t}")
    ok(not errs2 and not dead,f"ضُغط {total} زرًّا، وكلها تستجيب {dead[:6]}{errs2[:2]}")
    g.goto(B+"/#home"); g.reload(); g.click("#go"); g.wait_for_timeout(100); ok(not g.url.endswith("#home"),"زر ابدئي رحلة الاكتشاف")
    # المحتوى الكامل متاح
    g.goto(B+"/#discover"); g.reload(); g.wait_for_timeout(200)
    for _ in range(2): g.locator("[data-all]").first.click()
    ok(g.locator(".card").count()==20 and g.locator(".fact").count()==15,"كل العجائب والحقائق متاحة بزر المزيد")
    g.goto(B+"/#sciences"); g.reload(); g.wait_for_timeout(200); g.click("[data-all]"); ok(g.locator(".niche").count()==14,"كل العلماء متاحون")
    g.goto(B+"/#home"); g.wait_for_timeout(500); ok(g.evaluate("[...document.querySelectorAll('.door img,.trip img')].every(i=>i.naturalWidth>0)") and g.locator(".door img").count()==6,"الأختام المجسّمة على الأبواب")
    w=b.new_context(viewport={"width":390,"height":844}); y=w.new_page(); y.goto(B+"/#beauty"); y.wait_for_selector(".m3d.go",timeout=4000); ps=set()
    for _ in range(12): ps.add(y.evaluate("document.querySelector('.m3d i').style.backgroundPositionX")); y.wait_for_timeout(90)
    y.wait_for_selector(".m3d:not(.go)",timeout=4000); ok(len(ps)>4,f"دوران الختم عند فتح المحطة {len(ps)}"); w.close()
    # رحلة الأختام من البداية
    z=b.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",accept_downloads=True); t=z.new_page(); t.on("pageerror",lambda e:errs2.append(str(e)))
    t.goto(B+"/#certificate"); t.wait_for_timeout(300); ok(t.locator("#cn").count()==0 and t.locator(".stops li").count()==6,"الشهادة مقفلة قبل الإنجاز")
    t.goto(B+"/#discover"); t.wait_for_timeout(200)
    for i in range(3): t.locator(".card button").nth(i).click()
    ok("نلتِ" in t.inner_text("#mission"),"ختم الاكتشاف"); t.click("#mission a"); t.wait_for_timeout(200)
    t.locator(".demo [data-w]").nth(1).click(); t.locator("[role=tab][id^=t-]").nth(2).click(); t.locator(".demo [data-w]").nth(1).click(); ok("نلتِ" in t.inner_text("#mission"),"ختم المعرفة"); t.reload(); t.wait_for_timeout(300); ok("نلتِ" in t.inner_text("#mission"),"الأختام تبقى بعد التحديث")
    t.click("#mission a"); t.wait_for_timeout(200); t.click("[data-why]"); t.click("[data-s='1']"); t.click("[data-why]"); ok("نلتِ" in t.inner_text("#mission"),"ختم الجمال")
    t.click("#mission a"); t.wait_for_timeout(200)
    for i in range(3): t.locator(".entry button[aria-expanded]").nth(i).click()
    ok("نلتِ" in t.inner_text("#mission"),"ختم الكلمات"); t.click("#mission a"); t.wait_for_timeout(200)
    for _ in range(12):
        if "نلتِ" in t.inner_text("#mission"): break
        if t.locator("[data-o]").count(): t.locator("[data-o]").first.click()
        else:
            if t.locator("#try").count(): t.fill("#try","تجربة"); t.click(".try button")
            t.click("[data-show]")
        t.click("[data-s='1']"); t.wait_for_timeout(40)
    ok("استلمي شهادتك" in t.inner_text("#mission"),"ختم التحدي"); t.click("#mission a"); t.wait_for_timeout(300)
    t.click(".cform button"); ok("اسمك" in t.inner_text(".cform .err"),"طلب الاسم"); t.fill("#cn","نورة بنت عبدالرحمن السالم")
    with t.expect_download() as d: t.click(".cform button")
    d.value.save_as(S/"certificate.png"); ok(os.path.getsize(S/"certificate.png")>200000,"تنزيل الشهادة صورةً"); t.wait_for_timeout(200); t.screenshot(path=str(S/"mobile-cert-done.png"),full_page=True)
    ok("عُلّقت شهادتك" in t.inner_text(".onwall"),"الشهادة تصل إلى الحائط تلقائيًّا"); t.fill("#cn","نورة السالم")
    with t.expect_download(): t.click(".cform button")
    t.wait_for_timeout(500); t.click(".onwall a"); t.wait_for_timeout(600); ok(t.locator(".certs li").count()==1 and "نورة السالم" in t.inner_text(".certs"),"تعديل الاسم لا يكرّره على الحائط")
    rq=z.request; G=lambda nm,k:rq.post(B+"/api/submissions",data={"type":"graduate","data":{"name":nm},"token":k})
    for i,nn in enumerate(["سارة الحربي","ليان الجهني","ريم بنت محمد البلوي","جود العنزي","شهد المطيري","لمى الحويطي","دانة الرشيدي"]): ok(G(nn,f"tok-{i:030d}").status==201,"إضافة اسم") if i==0 else G(nn,f"tok-{i:030d}")
    ok(G("ab@c.com","x"*30).status==400 and G("نوف","short").status==400,"رفض الأسماء غير الصالحة"); rw=rq.get(B+"/api/public").text(); ok("tok-" not in rw,"رمز الجهاز لا يُكشف")
    t.reload(); t.wait_for_timeout(600); ok(t.locator(".certs li").count()==8,"الحائط يعرض كل الأسماء"); t.screenshot(path=str(S/"mobile-wall-full.png"),full_page=True); t.fill("#gq","ليان"); ok(t.locator(".certs li").count()==1,"البحث عن اسم"); t.set_viewport_size({"width":1440,"height":900}); t.fill("#gq",""); t.screenshot(path=str(S/"wall-desk.png"),full_page=True); t.click("#full"); t.wait_for_timeout(400); ok(t.locator(".screen").count()==1,"العرض على شاشة كبيرة"); t.screenshot(path=str(S/"wall-screen.png")); t.click("#full"); t.wait_for_timeout(300); t.set_viewport_size({"width":390,"height":844}); t.goto(B+"/#certificate"); t.wait_for_timeout(300)
    t.click("#new"); t.click("#new"); t.wait_for_timeout(300); ok("٠" in t.inner_text("#trip") or t.locator("#trip .on").count()==0,"رحلة جديدة")
    # القاموس
    g.goto(B+"/#dictionary"); g.reload()
    def q(t): g.fill("#q",t); g.wait_for_timeout(220); return g.locator(".entry .hw").all_inner_texts()
    ok("غَيْث" in q("غيث")[0],"بحث بلا تشكيل"); ok("غَيْث" in q("الغَيْثُ")[0],"بحث بتشكيل وأل التعريف"); ok(any("لَيْث" in x for x in q("أسد")),"بحث بالمرادف"); ok(len(q("زخرفقش"))==0 and g.locator(".empty").is_visible(),"حالة عدم وجود نتيجة")
    g.fill("#q",""); g.wait_for_timeout(200); lens=[]
    
    for l in g.locator(".keys button").all(): l.click(); lens.append(int(re.search("[٠-٩]+",g.inner_text("#dh")).group()))
    ok(len(lens)==28 and min(lens)>=10,f"28 حرفًا، أقلها {min(lens)} كلمات")
    # إضافة كلمة: تحقق، مسودة، حفظ
    g.goto(B+"/#contribute"); g.reload(); g.wait_for_timeout(150); g.click("#addw summary"); g.click("form [type=submit]"); ok(g.locator(".err:visible").count()>=4,"رسائل الحقول الناقصة")
    g.fill("[name=word]","hello"); g.click("form [type=submit]"); ok("عربية" in g.inner_text("#c-word-e"),"رفض الكلمة غير العربية")
    for k,v in dict(name="نورة",word="دِيمة",meaning="المطر يدوم في سكون بلا رعد ولا برق.",example="سقت الديمةُ <b>الأرض</b> طوال الليل.").items(): g.fill(f"[name={k}]",v)
    g.reload(); g.wait_for_timeout(200); g.click("#addw summary"); ok(g.input_value("[name=word]")=="دِيمة","المسودة تبقى بعد تحديث الصفحة"); g.screenshot(path=str(S/"form.png"))
    g.click("form [type=submit]"); g.wait_for_selector(".thanks"); g.wait_for_timeout(300); g.screenshot(path=str(S/"thanks.png")); ok("نورة" in g.inner_text(".thanks"),"رسالة الشكر")
    g.goto(B+"/#dictionary"); g.reload(); g.wait_for_timeout(300); ok(not q("ديمة") or "دِيمة" not in q("ديمة")[0],"لا تظهر الكلمة قبل المراجعة")
    for nm,kd,tx in(("سارة","قصيدة","يا ضادُ يا نغمًا في القلبِ مسكنُهُ\nأنتِ الهُويّةُ والأيامُ ترحالُ"),("ليان","خاطرة","حين أكتب بالعربية أشعر أن الكلمات تعرفني.")):
        g.goto(B+"/#school"); g.reload(); g.wait_for_timeout(300); g.click("#write summary"); g.fill("[name=name]",nm); g.select_option("[name=role]","معلمة" if nm=="سارة" else "طالبة"); g.select_option("[name=kind]",kd); g.fill("[name=text]",tx); g.click("form [type=submit]"); g.wait_for_selector(".thanks")
    ok(True,"إرسال نصين إبداعيين")
    # المشرفة
    a=b.new_context(viewport={"width":1280,"height":900},reduced_motion="reduce",accept_downloads=True); m=a.new_page(); m.on("pageerror",lambda e:errs2.append(str(e)))
    m.goto(B+"/admin"); m.wait_for_selector("#pw"); m.fill("#pw","wrong-password"); m.click(".login button"); m.wait_for_timeout(300); ok("غير صحيحة" in m.inner_text(".login .err"),"رفض كلمة مرور خاطئة")
    m.fill("#pw",PW); m.click(".login button"); m.wait_for_selector(".tabs"); ok("(1)" in m.inner_text(".tabs") and "(2)" in m.inner_text(".tabs"),"دخول المشرفة وعدّاد المراجعة"); m.wait_for_timeout(300); m.screenshot(path=str(S/"admin-home.png"),full_page=True)
    m.click(".tabs >> text=الكلمات الجديدة"); m.screenshot(path=str(S/"admin-word.png"),full_page=True); m.click("text=اعتماد ونشر"); m.wait_for_timeout(500)
    m.click(".tabs >> text=النصوص الإبداعية"); m.locator(".sub",has=m.locator("input[value=سارة]")).get_by_text("اعتماد ونشر").click(); m.wait_for_timeout(500); m.locator(".sub").get_by_text("رفض",exact=True).click(); m.wait_for_timeout(500); ok(m.locator(".empty").is_visible(),"اعتماد نص ورفض آخر")
    m.click(".tabs >> text=حائط الشهادات"); m.screenshot(path=str(S/"admin-wall.png"),full_page=True); m.locator("tr",has_text="شهد").get_by_text("إخفاء").click(); m.wait_for_timeout(500); m.fill("#gn","أمل الشريف"); m.click("#gadd button"); m.wait_for_timeout(500); x=m.locator("tr",has_text="جود"); x.get_by_text("حذف").click(); m.locator("tr",has_text="جود").locator("[data-g=del]").click(); m.wait_for_timeout(500); w=m.request.get(B+"/api/public").text(); ok("شهد" not in w and "أمل الشريف" in w and "جود العنزي" not in w,"إخفاء وحذف وإضافة من اللوحة")
    ok(m.request.post(B+"/api/submissions",data={"type":"graduate","data":{"name":"شهد المطيري"},"token":"tok-"+"4".zfill(30)}).json()["status"]=="rejected","الاسم المخفي لا يعود وحده")
    m.click(".tabs >> text=القاموس"); m.click("[data-new]")
    for k,v in dict(word="سَمَر",root="سمر",meaning="الحديث ليلًا.",syn="مسامرة",example="طاب السمرُ تحت القمر.").items(): m.fill(f"[data-f={k}]",v)
    m.click("#ed button:has-text('حفظ')"); m.wait_for_timeout(500); m.fill("#aq","غيث"); m.locator("tr[data-id] [data-e]").first.click(); m.fill("[data-f=meaning]","المطر النافع (عدّلته المشرفة)."); m.click("#ed button:has-text('حفظ')"); m.wait_for_timeout(500)
    m.fill("#aq","بيداء"); m.locator("tr[data-id] [data-h]").first.click(); m.wait_for_timeout(500)
    m.click(".tabs >> text=محتوى المعرض"); m.fill("[data-f=notice]","أمسية شعرية يوم الخميس"); m.select_option("[data-f=wall]","بعد مراجعتي"); m.fill("[data-f=theme]","صفي صوت البحر في أملج بثلاث كلمات."); m.click("#ed button:has-text('حفظ')"); m.wait_for_timeout(500)
    m.select_option("#sec","gallery"); ok(m.locator("tr[data-id]").count()==1,"محرر أعمال الجدار")
    for s in "wonders sciences scholars facts beauty quiz".split(): m.select_option("#sec",s); ok(m.locator("tr[data-id]").count()>=6,f"محرر المحتوى {s}")
    m.click("[data-new]"); m.screenshot(path=str(S/"admin-content.png")); m.click(".tabs >> text=نظرة عامة"); m.wait_for_timeout(300)
    with m.expect_download() as d: m.click("[data-x='']")
    t=open(d.value.path(),encoding="utf-8",newline="").read(); ok(t[0]=="﻿" and t.count("\r\n")>=3 and "دِيمة" in t and "مرفوضة" in t,"تصدير CSV بالعربية")
    # ما تراه الزائرة بعد الاعتماد
    g.goto(B+"/#dictionary"); g.reload(); g.wait_for_timeout(400); ok("دِيمة" in q("ديمة")[0] and (g.locator(".entry button[aria-expanded]").first.click() or True) and "نورة" in g.inner_text("#res") and g.locator("#res b").count()==0,"نشر الكلمة المعتمدة مع تعقيم الوسوم"); ok("سَمَر" in q("سمر")[0],"كلمة أضافتها المشرفة"); ok("عدّلته" in (q("غيث") and g.inner_text("#res")),"تعديل كلمة أصلية"); ok("بَيْداء" not in q("بيداء"),"إخفاء كلمة")
    g.goto(B+"/#school"); g.reload(); g.wait_for_timeout(400); tx=g.inner_text("main"); ok("المعلمة سارة" in tx and "ليان" not in tx and "هدية نورة" in tx,"قاعة بصمتنا تعرض المعتمد فقط"); g.fill("#wq","ضاد"); ok(g.locator(".work").count()==1,"بحث الجدار"); g.fill("#wq","قمر"); ok(g.locator(".work").count()==0,"بحث بلا نتيجة"); g.fill("#wq",""); g.click(".chip[data-c=الطالبات]"); ok(g.locator(".work").count()==0,"تصفية الطالبات والمعلمات"); g.click(".chip[data-c=الكل]"); ok(g.locator("#mo option").count()==2,"أرشيف الأشهر"); g.screenshot(path=str(S/"gallery.png"),full_page=True)
    g.emulate_media(media="print"); g.pdf(path=str(S/"print.pdf"),format="A4"); g.emulate_media(media="screen")
    g.goto(B+"/#home"); g.reload(); g.wait_for_timeout(300); ok("أمسية" in g.inner_text(".notice"),"إعلان الصفحة الرئيسية")
    r=c.request
    ok(r.get(B+"/api/admin/submissions").status==401 and r.put(B+"/api/admin/items/words/w1",data={"hidden":True}).status==401,"واجهات المشرفة مغلقة دون دخول")
    ok(r.post(B+"/api/submissions",data={"type":"word","data":{"name":"س","word":"x"}}).status==400,"الخادم يرفض المدخلات غير الصالحة"); ok(r.post(B+"/api/submissions",data={"type":"creative","data":{"name":"هند","kind":"خاطرة","text":"راسلوني على 0551234567"}}).status==400,"الخادم يرفض أرقام التواصل"); ok(r.post(B+"/api/submissions",headers={"origin":"https://evil.example"},data={}).status==403,"رفض الطلبات من مواقع أخرى")
    ok(r.post(B+"/api/submissions",data={"type":"graduate","data":{"name":"هيا"},"token":"rev-"+"1".zfill(30)}).json()["status"]=="pending" and "هيا" not in r.get(B+"/api/public").text(),"وضع المراجعة قبل الظهور")
    m.click("#out"); m.wait_for_timeout(300); ok(a.request.get(B+"/api/admin/submissions").status==401,"تسجيل الخروج")
    ok(not errs2,f"لا أخطاء برمجية أثناء التفاعل {errs2[:3]}")
    b.close()
print(f"\n{n-len(bad)}/{n}"); sys.exit(bool(bad))

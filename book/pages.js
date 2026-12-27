/* ============ ورشة الروبوت – محتوى الكتاب التفاعلي ============
   الكتاب: التكنولوجيا للصف الثامن الأساسي – فلسطين، الوحدة الثانية، الدرس الأول «الرجل الآلي (الروبوت)» ص 25–30
   المحتوى مكيّف للطالب، والتعريفات القصيرة كما في الكتاب. */
(function () {
const ROBOT = (cls) => `<svg class="rb ${cls || ''}" viewBox="0 0 150 170" aria-hidden="true">
 <g class="pt" data-p="antenna"><line x1="75" y1="10" x2="75" y2="28" stroke="#cfe6ff" stroke-width="2.5"/><circle class="ant" cx="75" cy="9" r="5" fill="#FF8A1F"/></g>
 <g class="pt" data-p="camera"><rect x="52" y="28" width="46" height="28" rx="5" fill="#1E5AA8" stroke="#cfe6ff" stroke-width="2"/><circle class="eye" cx="75" cy="42" r="8" fill="#0b1f3a" stroke="#7FD1FF" stroke-width="2"/><circle cx="78" cy="39" r="2" fill="#fff"/></g>
 <g class="pt" data-p="body"><rect x="64" y="56" width="22" height="50" fill="#9fb7d4" stroke="#cfe6ff" stroke-width="2"/></g>
 <g class="pt" data-p="brain"><rect x="66" y="66" width="18" height="18" rx="2" fill="#2BD47D" stroke="#0b1f3a" stroke-width="1.5"/><path d="M60 71h6M60 79h6M84 71h6M84 79h6" stroke="#2BD47D" stroke-width="2"/></g>
 <g class="pt" data-p="sensors"><rect x="22" y="112" width="12" height="18" rx="3" fill="#FFD23F" stroke="#0b1f3a"/><rect x="116" y="112" width="12" height="18" rx="3" fill="#FFD23F" stroke="#0b1f3a"/></g>
 <g class="pt" data-p="motor"><rect x="60" y="116" width="30" height="16" rx="3" fill="#FF8A1F" stroke="#0b1f3a" stroke-width="1.5"/><path d="M64 124h22" stroke="#fff" stroke-width="2" stroke-dasharray="3 2"/></g>
 <g class="pt" data-p="base"><rect x="30" y="106" width="90" height="34" rx="6" fill="#1E5AA8" stroke="#cfe6ff" stroke-width="2"/></g>
 <g class="pt" data-p="wheels"><circle cx="45" cy="150" r="11" fill="#2b3a52" stroke="#cfe6ff" stroke-width="2"/><circle cx="105" cy="150" r="11" fill="#2b3a52" stroke="#cfe6ff" stroke-width="2"/><circle cx="75" cy="152" r="8" fill="#2b3a52" stroke="#cfe6ff" stroke-width="2"/></g>
</svg>`;
const LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="#FF8A1F" stroke-width="2.5" stroke-dasharray="6 3"/><rect x="15" y="14" width="18" height="13" rx="3" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="21" cy="20.5" r="2" fill="#7FD1FF"/><circle cx="27" cy="20.5" r="2" fill="#7FD1FF"/><path d="M24 14V9M17 31h14v5H17z" stroke="#fff" stroke-width="2.2" fill="none"/><circle cx="24" cy="8" r="2" fill="#FF8A1F"/></svg>`;

const SHAKEY = `<svg viewBox="0 0 300 250" role="img" aria-label="رسم توضيحي للروبوت شاكي">
<rect width="300" height="250" fill="#fffdf6"/>
<g stroke="#1E5AA8" stroke-width="2" fill="none">
<path d="M150 20v28"/><circle cx="150" cy="16" r="5" fill="#FF8A1F" stroke="none"/>
<rect x="120" y="48" width="60" height="34" rx="3" fill="#e3ecf7"/><circle cx="165" cy="65" r="9" fill="#fff"/><circle cx="165" cy="65" r="4" fill="#1E5AA8"/>
<rect x="132" y="82" width="36" height="22" fill="#f4f1e8"/>
<rect x="138" y="104" width="24" height="64" fill="#e3ecf7"/>
<rect x="96" y="168" width="108" height="44" rx="4" fill="#dfe9f6"/>
<rect x="82" y="176" width="16" height="22" fill="#FFD23F"/><rect x="202" y="176" width="16" height="22" fill="#FFD23F"/>
<circle cx="120" cy="222" r="12" fill="#fff"/><circle cx="180" cy="222" r="12" fill="#fff"/><circle cx="150" cy="226" r="9" fill="#fff"/>
<path d="M30 236h240" stroke-dasharray="6 4"/></g>
<text x="12" y="245" font-family="DejaVu Sans Mono" font-size="10" fill="#1E5AA8">SHAKEY · 1966–1972</text></svg>`;

const WORLD = `<svg viewBox="0 0 320 200" role="img" aria-label="مجالات عمل الروبوت">
<rect width="320" height="200" fill="#fffdf6"/><path d="M160 0v200M0 100h320" stroke="#9bb6d8" stroke-dasharray="5 4"/>
<g stroke="#1E5AA8" stroke-width="2" fill="none">
<rect x="210" y="30" width="60" height="44" fill="#e3ecf7"/><path d="M240 38v28M226 52h28" stroke="#d33" stroke-width="5"/>
<path d="M40 70h70l-10-22H55z" fill="#e3ecf7"/><circle cx="58" cy="74" r="7" fill="#fff"/><circle cx="96" cy="74" r="7" fill="#fff"/><path d="M110 40l20-14 6 8" />
<circle cx="245" cy="150" r="18" fill="#e3ecf7"/><path d="M215 165c20-40 50-40 70-20" /><circle cx="285" cy="120" r="3" fill="#1E5AA8"/><circle cx="200" cy="125" r="2" fill="#1E5AA8"/>
<path d="M20 150c20-10 40 10 60 0s40 10 60 0" /><rect x="60" y="160" width="40" height="18" rx="9" fill="#FFD23F"/><path d="M100 169h14"/></g></svg>`;

window.BOOK = {
  id: 'robo8',
  title: 'ورشة الروبوت',
  subtitle: 'الرجل الآلي (الروبوت) · التكنولوجيا للصف الثامن',
  signature: 'إعداد: أ. وسام أحمد أبو عمرة · إشراف: د. سليمان حرب',
  logo: LOGO,
  footLeft: 'دفتر المهندس · الوحدة 2',
  focusLabel: '⚠ افحص هذه القطعة',
  doneLabel: 'معتمد',
  taskIcon: '⚙',
  finishLabel: 'إلى مراحل البناء ←',
  allDoneMsg: 'اكتمل الدفتر وتجمّع الروبوت بالكامل!',
  endHtml: `<div class="cover-in">${ROBOT('')}<p>نهاية دفتر المهندس.<br>مراحل البناء بانتظارك.</p></div>`,
  pages: [
  { id: 'cover', cover: true, html: `<span class="corner a"></span><span class="corner b"></span><span class="corner c"></span><span class="corner d"></span>
    <div class="cover-in"><div class="badge">ENGINEER'S NOTEBOOK · 08-2-1</div>${ROBOT('cover-robot')}<h1>دفتر المهندس</h1><div class="lsn">الرجل الآلي (الروبوت)</div>
    <div class="owner">المهندس المتدرّب: <b>{name}</b></div><div class="sign">التكنولوجيا للصف الثامن – الوحدة الثانية «نفكر بالتكنولوجيا»</div>
    <div class="sign">إعداد: أ. وسام أحمد أبو عمرة · إشراف: د. سليمان حرب</div></div>` },

  { id: 'p1', part: 'base', kicker: 'أمر تشغيل · 01', title: 'مواصفات المشروع',
    html: `<p>شهد العالم تسارعًا هائلًا في التقدم العلمي، ومنه <b>صناعة الروبوت</b>. والأساس في صناعته <span class="em">خدمة الإنسان وتسهيل حياته</span> في كل الظروف.</p>
    <div class="box or"><h4>مهمتك</h4>مع كل صفحة تُنجزها تُركَّب قطعة في روبوتك. أكمل الدفتر ليعمل!</div>`,
    task: { type: 'tap', q: 'اعتمد مواصفات المشروع الست:', items: [
      { label: '① أعرّف الروبوت', reveal: 'بلغتي، وأحدد مكوناته.' }, { label: '② أتتبع تاريخه', reveal: 'الجزري، تشابيك، شاكي.' },
      { label: '③ أفسّر أصل كلمته', reveal: 'وعلاقتها بالسُّخرة.' }, { label: '④ أوضح دوافع اختراعه', reveal: 'ومهامه في حياتنا.' },
      { label: '⑤ أقارن الإنسان بالروبوت', reveal: 'السرعة والدقة وكمية العمل.' }, { label: '⑥ أربطه بالذكاء الاصطناعي', reveal: 'التعلم والاستنتاج ورد الفعل.' } ], okMsg: 'المواصفات معتمدة. رُكّبت القاعدة!' } },

  { id: 'p2', concept: 'C2', kicker: 'لوحة 02 · علم الروبوت', title: 'ثلاثة قطاعات تصنع روبوتًا',
    html: `<p>علم الرجل الآلي فرع من فروع <b>الهندسة الحديثة</b>، ويجمع في تطبيقه ثلاثة قطاعات: <span class="em">التصميم</span> و<span class="em">التصنيع</span> و<span class="em">التشغيل</span>.</p>`,
    task: { type: 'sort', q: 'ضع كل عمل على خط الإنتاج الصحيح:', bins: ['① التصميم', '② التصنيع', '③ التشغيل'],
      items: [['رسم مخطط الروبوت وأبعاده', 0], ['اختيار شكل الذراع على الورق', 0], ['تجميع القطع في المصنع', 1], ['تركيب المحركات والأسلاك', 1], ['برمجة الروبوت ليبدأ مهمته', 2], ['متابعة عمله وصيانته', 2]],
      hint: 'التصميم على الورق، التصنيع بناء فعلي، التشغيل بعد الاكتمال.' } },

  { id: 'p3', concept: 'C2', part: 'body', kicker: 'لوحة 03 · التخصصات', title: 'فريق يبني روبوتًا',
    html: `<p>يدخل في علم الروبوت عدة تخصصات هندسية وعلمية مهمة. اضغط على كل تخصص لتعرف دوره:</p>`,
    task: { type: 'tap', items: [
      { label: '⚙ الميكانيك', reveal: 'الهيكل والحركة والقوى.' }, { label: '🔌 الإلكترونيات', reveal: 'الدارات والمجسات والأسلاك.' },
      { label: '💻 علوم الحاسوب', reveal: 'البرامج التي تشغّل الروبوت.' }, { label: '🧠 الذكاء الاصطناعي', reveal: 'التعلم واتخاذ القرار.' },
      { label: '🧬 الهندسة الحيوية', reveal: 'روبوتات تساعد جسم الإنسان.' }, { label: '🔬 تكنولوجيا النانو', reveal: 'أجزاء دقيقة جدًا.' } ], okMsg: 'تعرّفت على الفريق. رُكّب الهيكل!' } },

  { id: 'p4', concept: 'C5', part: 'wheels', kicker: 'لوحة 04 · في خدمة الإنسان', title: 'أين يعمل الروبوت؟',
    html: `<p>دخل الروبوت أماكن صعبة وخطرة على الإنسان:</p>`,
    task: { type: 'hotspots', q: 'اضغط على المواقع الأربعة:', svg: WORLD, items: [
      { x: 75, y: 26, label: 'غرف العمليات', reveal: 'يساعد الجرّاح بحركات دقيقة جدًا.' },
      { x: 25, y: 26, label: 'صناعة السيارات', reveal: 'يلحم ويركّب القطع بسرعة ودون تعب.' },
      { x: 76, y: 74, label: 'الفضاء', reveal: 'سافر إلى الفضاء واكتشف الكواكب.' },
      { x: 25, y: 78, label: 'أعماق البحار', reveal: 'نزل إلى الأعماق للبحث والاكتشاف.' } ], okMsg: 'أربعة مجالات! رُكّبت العجلات.' } },

  { id: 'p5', concept: 'C3', kicker: 'نشاط 1:1:2 · أزمنة حديثة', title: 'الخيال العلمي يسبق الآلة',
    html: `<p>كان للخيال العلمي الأثر الأكبر في تطوير الروبوت. في فيلم <b>«أزمنة حديثة»</b> مشهد شهير لـ<b>آلة تقديم طعام أوتوماتيكية</b> تتعطل بطريقة مضحكة.</p>
    <div class="box info"><h4>للبحث</h4>ابحث مع زملائك في الإنترنت عن الفيلم، ثم أجب.</div>`,
    task: [
      { type: 'choice', q: 'في أي عام أُنتج فيلم «أزمنة حديثة»؟', options: ['1936', '1966', '1990', '2010'], answer: 0, explain: 'صحيح: 1936.' },
      { type: 'choice', q: 'من بطل الفيلم؟', options: ['تشارلي تشابلن', 'كاريل تشابيك', 'بديع الزمان الجزري', 'شاكي'], answer: 0, explain: 'تشارلي تشابلن.' },
      { type: 'text', key: 'robot-known', q: 'هل كان الروبوت معروفًا حينها؟ علّل بجملة.', min: 15 } ] },

  { id: 'p6', concept: 'C3', part: 'motor', kicker: 'هل تعلم؟ · 06', title: 'بديع الزمان الجزري',
    html: `<p>المهندس المسلم <b>بديع الزمان الجزري</b> من عمالقة الهندسة في التاريخ، ومن أوائل من فكّروا في <span class="em">الإنسان الآلي</span> ونجحوا في صنع آلاته.</p>`,
    task: { type: 'flip', q: 'اقلب بطاقات إنجازاته:', cards: [
      { front: 'آلات ذاتية الحركة', back: 'تعمل دون قوة دفع بشرية.' },
      { front: 'فرقة موسيقية عائمة', back: 'تطفو على الماء، وكل آلة تُصدر صوتًا موسيقيًا بوظيفة مبرمجة مسبقًا.' },
      { front: 'لمن صنعها؟', back: 'لتسلية ضيوف البلاط الملكي في ديار بكر.' },
      { front: 'أثره', back: 'فتحت اختراعاته الباب لآلات لعبت دورًا في الثورة الصناعية في أوروبا.' } ], okMsg: 'وريث الجزري! رُكّب المحرك.' } },

  { id: 'p7', concept: 'C3', kicker: 'لوحة 07 · أصل الكلمة', title: 'من أين جاءت كلمة «روبوت»؟',
    html: `<p>ظهرت فكرة الروبوت عندما اختار الكاتب التشيكي <b>كاريل تشابيك</b> «الإنسان الآلي» أبطالًا لقصة: أناس آليون صُنعوا لمساعدة البشر، ثم انقلبوا عليهم وحكموا العالم.</p>
    <div class="box warn"><h4>السُّخرة</h4>نظام كان سائدًا في أوروبا في العصور الوسطى، يُجبَر فيه العامل على العمل <b>دون أجر</b>.</div>`,
    task: { type: 'choice', q: 'كلمة «روبوت» مشتقة من الكلمة التشيكية «روبوتا»، وتعني:', options: ['العمل بالإجبار (السُّخرة)', 'الحديد اللامع', 'الذكاء الخارق', 'السرعة'], answer: 0,
      explain: 'صحيح: سُمّي كذلك لأنه يعمل لخدمة الإنسان دون أجر.' } },

  { id: 'p8', concept: 'C3', part: 'sensors', kicker: 'لوحة 08 · خط الزمن', title: 'رحلة الروبوت عبر الزمن',
    html: `<ul class="tl"><li><span class="y">؟</span><span>رتّب المحطات الأربع من الأقدم إلى الأحدث.</span></li></ul>`,
    task: { type: 'order', q: 'رتّب من الأقدم (1) إلى الأحدث (4):', items: ['الجزري يصنع آلاته ذاتية الحركة', 'تشابيك يكتب قصة الأناس الآليين', 'فيلم «أزمنة حديثة» (1936)', 'الروبوت «شاكي» (1966–1972)'], okMsg: 'خط زمن صحيح! رُكّبت المجسات.' } },

  { id: 'p9', concept: 'C4', part: 'camera', kicker: 'لوحة 09 · الروبوت الأول', title: '«شاكي»: أول رجل آلي في العالم',
    html: `<p>من <b>1966 حتى 1972</b> عمل مركز أبحاث في جامعة ستانفورد الأمريكية على روبوت متحرك اسمه <b>«شاكي»</b>. استطاع أن يتصوّر البيئة من حوله، ويتقصّى مساره، وينقل الأغراض ويعيد ترتيبها. نفّذ حاسوبه قرابة <span class="em">ربع مليون عملية في الثانية</span>، وصُنّف <b>أول إنسان إلكتروني يستخدم الذكاء الاصطناعي</b>، ويُعرض اليوم في متحف تاريخ الحاسوب في كاليفورنيا.</p>`,
    task: { type: 'hotspots', q: 'افحص أجزاء شاكي الخمسة:', svg: SHAKEY, items: [
      { x: 50, y: 8, label: 'لاقط هوائي', reveal: 'سُيطر على شاكي بموجات الراديو.' },
      { x: 55, y: 26, label: 'كاميرا تلفاز', reveal: 'كاميرات الفيديو التي استُخدمت في التصوير التلفزيوني آنذاك.' },
      { x: 38, y: 37, label: 'وحدة التحكم بالكاميرا', reveal: 'توجّه الكاميرا لترى البيئة.' },
      { x: 30, y: 74, label: 'مستشعر المسافة', reveal: 'يقيس بُعد العوائق عن الروبوت.' },
      { x: 50, y: 84, label: 'المحرك والعجلات', reveal: 'تحرّكه وتنقله بين الأماكن.' } ], okMsg: 'فحص مكتمل! رُكّبت الكاميرا.' } },

  { id: 'p10', concept: 'C4', part: 'antenna', kicker: 'مختبر 10 · سؤال الكتاب 3', title: 'لماذا ثلاث عجلات؟',
    html: `<p>كان للروبوت الأول <b>ثلاث عجلات</b>. جرّب بنفسك في المحاكاة:</p>`,
    task: { type: 'wheels' } },

  { id: 'p11', concept: 'C5', kicker: 'مختبر 11 · الإنسان مقابل الروبوت', title: 'لماذا نحتاج الرجل الآلي؟',
    html: `<p>من دوافع اختراع الروبوت: <b>المخاطر</b> التي يواجهها الإنسان في المهمات الخطرة، والحاجة إلى عمل <b>أسرع وأدق وبجودة أعلى</b>.</p>`,
    task: { type: 'race' } },

  { id: 'p12', concept: 'C6', part: 'brain', kicker: 'مختبر 12 · العقل', title: 'الذكاء الاصطناعي',
    html: `<div class="box info"><h4>الذكاء الاصطناعي (Artificial Intelligence)</h4>أحد فروع علوم الحاسوب، يختص بإنتاج برمجيات محوسبة <b>تحاكي القدرات الذهنية البشرية</b>. من أهم خصائصها: <span class="em">القدرة على التعلم، والاستنتاج، ورد الفعل</span>.</div>`,
    task: { type: 'ailearn' } },

  { id: 'p13', concept: 'C1', kicker: 'نشاط 2:1:2 · ما الروبوت إذًا؟', title: 'اكتب تعريفك الهندسي',
    html: `<p>اختر الكلمات الأكثر إقناعًا لك، ثم اكتب تعريفك الخاص للروبوت.</p>`,
    task: { type: 'define' } },

  { id: 'p14', concept: '', kicker: 'لوحة 14 · التشغيل', title: 'تشغيل الروبوت',
    html: `<p>راجع المفاهيم الستة ثم شغّل روبوتك:</p>`,
    task: [{ type: 'tap', items: [
      { label: 'C1 · التعريف', reveal: 'آلة ميكانيكية وإلكترونية محوسبة، ذكية، تتخذ القرار.' }, { label: 'C2 · العلم', reveal: 'تصميم، تصنيع، تشغيل + تخصصات.' },
      { label: 'C3 · التاريخ', reveal: 'الجزري، تشابيك، «روبوتا».' }, { label: 'C4 · شاكي', reveal: 'أول روبوت يستخدم الذكاء الاصطناعي.' },
      { label: 'C5 · الدوافع', reveal: 'المخاطر، السرعة، الدقة، الجودة.' }, { label: 'C6 · الذكاء الاصطناعي', reveal: 'تعلم، استنتاج، رد فعل.' } ] }, { type: 'run' }] }
  ],

  onInit(c) {
    const dock = c.el('div', 'robot-dock', `<div class="t">محطة التجميع</div>${ROBOT('dockbot')}<div class="s" id="rbS">0 / 8 قطع</div>`);
    document.body.appendChild(dock);
    const mini = c.el('div', 'mini-robot', ROBOT('minibot')); document.querySelector('.prog-wrap').prepend(mini);
  },
  onProgress(n, total, c) {
    const parts = c.pages.filter(p => p.part); let k = 0;
    parts.forEach(p => { const on = !!c.S.done[p.id]; if (on) k++;
      document.querySelectorAll(`.rb:not(.cover-robot) .pt[data-p="${p.part}"]`).forEach(g => { const was = g.classList.contains('on'); g.classList.toggle('wire', !on); g.classList.toggle('on', on); if (on && !was) { g.style.animation = 'none'; g.offsetWidth; g.style.animation = ''; } }); });
    const s = document.getElementById('rbS'); if (s) s.textContent = k + ' / 8 قطع';
  },

  custom: {
    wheels(box, t, done, fail, already) {
      box.insertAdjacentHTML('beforeend', `<div class="sim"><svg viewBox="0 0 300 150"><path d="M10 135h280" stroke="#1E5AA8" stroke-width="2" stroke-dasharray="6 4"/>
        <g class="plat" id="wpl"><rect x="80" y="70" width="140" height="26" rx="4" fill="#dfe9f6" stroke="#1E5AA8" stroke-width="2"/><rect x="140" y="30" width="20" height="40" fill="#e3ecf7" stroke="#1E5AA8" stroke-width="2"/>
        <circle cx="105" cy="112" r="15" fill="#fff" stroke="#1E5AA8" stroke-width="3"/><circle cx="195" cy="112" r="15" fill="#fff" stroke="#1E5AA8" stroke-width="3"/><circle id="w3" cx="150" cy="116" r="11" fill="#fff" stroke="#FF8A1F" stroke-width="3" opacity="0"/></g>
        <text x="12" y="20" font-family="DejaVu Sans Mono" font-size="11" fill="#1E5AA8" id="wtx">TEST: —</text></svg>
        <div class="row"><button class="btn" id="w2b">جرّب بعجلتين</button><button class="btn" id="w3b">جرّب بثلاث عجلات</button></div></div>`);
      const pl = box.querySelector('#wpl'), w3 = box.querySelector('#w3'), tx = box.querySelector('#wtx'); const tried = new Set(); let q = null;
      const ask = () => { if (q || tried.size < 2) return; q = document.createElement('div'); box.appendChild(q);
        window.BOOK.__W.choice(q, { q: 'ماذا استنتجت؟', options: ['ثلاث نقاط ارتكاز تصنع قاعدة ثابتة لا تميل، ومع ذلك يستطيع الروبوت الحركة والدوران', 'العجلة الثالثة للزينة فقط', 'عجلتان أكثر ثباتًا دائمًا', 'كلما قلّت العجلات زاد الثبات'], answer: 0, explain: 'صحيح! هكذا تساعد العجلات الثلاث على الحركة بثبات. رُكّب الهوائي.' }, done, fail, false); };
      box.querySelector('#w2b').onclick = () => { w3.setAttribute('opacity', 0); pl.classList.add('tilt'); tx.textContent = 'TEST: 2 WHEELS → UNSTABLE'; tried.add(2); ask(); };
      box.querySelector('#w3b').onclick = () => { w3.setAttribute('opacity', 1); pl.classList.remove('tilt'); tx.textContent = 'TEST: 3 WHEELS → STABLE ✓'; tried.add(3); ask(); };
      if (already) { tried.add(2); tried.add(3); ask(); }
    },
    race(box, t, done, fail, already) {
      box.insertAdjacentHTML('beforeend', `<div class="task-q"><span class="ti">⚙</span><span>سباق تركيب 20 قطعة: من الأسرع والأدق؟</span></div><div class="race">
        <div class="lane"><span>الإنسان</span><div class="bar"><i id="rh"></i></div><span id="rhs">—</span></div>
        <div class="lane"><span>الروبوت</span><div class="bar r"><i id="rr"></i></div><span id="rrs">—</span></div>
        <div class="row"><button class="btn primary" id="rgo">ابدأ السباق</button></div><div id="rres"></div></div>`);
      const go = box.querySelector('#rgo'); let q = null;
      const res = () => { box.querySelector('#rres').innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:6px"><tr style="background:#1E5AA8;color:#fff"><th style="padding:4px">المعيار</th><th>الإنسان</th><th>الروبوت</th></tr><tr><td style="padding:4px">السرعة</td><td>3 دقائق</td><td>دقيقة واحدة</td></tr><tr><td style="padding:4px">الدقة</td><td>18 من 20</td><td>20 من 20</td></tr><tr><td style="padding:4px">كمية العمل في ساعة</td><td>400 قطعة</td><td>1200 قطعة</td></tr></table><div class="dim" style="margin-top:4px">أرقام توضيحية للمحاكاة.</div>`;
        if (q) return; q = document.createElement('div'); box.appendChild(q);
        window.BOOK.__W.choice(q, { q: 'فريق إنقاذ يريد فحص مبنى مهدّم قد ينهار. لماذا يُرسل روبوتًا أولًا؟', options: ['لحماية الإنسان من المخاطر', 'لأن الروبوت أجمل', 'لأن الروبوت لا يحتاج طاقة', 'لا داعي لذلك'], answer: 0, explain: 'صحيح: حماية الإنسان من المخاطر من أهم دوافع اختراع الروبوت.' }, done, fail, false); };
      go.onclick = () => { go.disabled = true; box.querySelector('#rh').style.width = '100%'; box.querySelector('#rr').style.width = '100%';
        setTimeout(() => box.querySelector('#rrs').textContent = '20/20 ✓', 1450); setTimeout(() => { box.querySelector('#rhs').textContent = '18/20'; res(); }, 3050); };
      if (already) { go.disabled = true; ['#rh', '#rr'].forEach(s => box.querySelector(s).style.width = '100%'); res(); }
    },
    ailearn(box, t, done, fail, already) {
      const items = [['🍎', 'تفاحة'], ['🍊', 'برتقالة'], ['🍎', 'تفاحة'], ['🍊', 'برتقالة'], ['🍊', 'برتقالة'], ['🍎', 'تفاحة'], ['🍎', 'تفاحة'], ['🍊', 'برتقالة']];
      box.insertAdjacentHTML('beforeend', `<div class="task-q"><span class="ti">⚙</span><span>علّم الروبوت التمييز: صحّح له، وراقب كيف يتعلم من الأمثلة.</span></div>
        <div class="fruit" id="aiF"></div><p style="text-align:center;margin:6px 0" id="aiG"></p>
        <div class="row" style="justify-content:center"><button class="btn" data-l="تفاحة">هذه تفاحة</button><button class="btn" data-l="برتقالة">هذه برتقالة</button></div>
        <div style="font-size:13px;margin-top:8px">دقة الروبوت: <b id="aiP">0%</b></div><div class="meter"><i id="aiM"></i></div>`);
      const mem = {}; let i = 0, streak = 0, right = 0, total = 0, fin = false;
      const show = () => { const [f] = items[i % items.length]; box.querySelector('#aiF').textContent = f; const g = mem[f] || (Math.random() < .5 ? 'تفاحة' : 'برتقالة');
        box.querySelector('#aiF').dataset.g = g; box.querySelector('#aiG').innerHTML = mem[f] ? `الروبوت يستنتج: <b>${g}</b> (تعلّمها منك)` : `الروبوت يخمّن: <b>${g}</b>؟`; };
      box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { if (fin) return; const [f, ans] = items[i % items.length]; if (b.dataset.l !== ans) { box.querySelector('#aiG').textContent = 'انتبه! أنت المعلّم، علّمه الإجابة الصحيحة.'; fail(); return; }
        const g = box.querySelector('#aiF').dataset.g; total++; if (g === ans) { right++; streak++; } else streak = 0; mem[f] = ans;
        const p = Math.round(right / total * 100); box.querySelector('#aiP').textContent = p + '%'; box.querySelector('#aiM').style.width = p + '%';
        i++; if (streak >= 3) { fin = true; box.querySelector('#aiG').innerHTML = '<b>تعلّم الروبوت!</b> أصاب 3 مرات متتالية: هذا هو <b>التعلم</b> و<b>الاستنتاج</b>. رُكّب العقل.'; done(); return; } show(); });
      show(); if (already) { fin = true; box.querySelector('#aiG').textContent = 'أنجزت هذا المختبر سابقًا ✓'; done(); }
    },
    define(box, t, done, fail, already, c) {
      const W = ['برمجة', 'آلة', 'مهمات خطرة', 'حاسوب', 'حل مشكلات', 'ذكاء اصطناعي', 'خطر', 'دقة وسرعة', 'جودة'];
      box.insertAdjacentHTML('beforeend', `<div class="task-q"><span class="ti">⚙</span><span>اختر 3 كلمات على الأقل:</span></div><div class="chips words">${W.map(w => `<button class="chip" data-w="${w}">${w}</button>`).join('')}</div>
        <textarea class="tin" style="margin-top:10px" placeholder="الروبوت هو …" aria-label="تعريفك للروبوت"></textarea><div class="row" style="margin-top:8px"><button class="btn primary">احفظ تعريفي وقارنه بالكتاب</button></div><div id="dfo"></div>`);
      const sel = new Set(); box.querySelectorAll('.words .chip').forEach(ch => ch.onclick = () => { ch.classList.toggle('on'); sel.has(ch.dataset.w) ? sel.delete(ch.dataset.w) : sel.add(ch.dataset.w); });
      const ta = box.querySelector('textarea'); ta.value = (c.S.texts || {})['p13:def'] || '';
      const book = 'الروبوت: آلة ميكانيكية وإلكترونية محوسبة، تمتلك الذكاء الاصطناعي، وقادرة على اتخاذ القرار، ويمكنها إنجاز مهام يصعب على الإنسان تنفيذها.';
      const compare = () => { let h = book; ['آلة', 'محوسبة', 'الذكاء الاصطناعي', 'اتخاذ القرار', 'مهام يصعب'].forEach(k => { if (ta.value.includes(k.replace('ال', '')) || [...sel].some(w => k.includes(w) || w.includes(k.replace('ال', '')))) h = h.replace(k, `<mark>${k}</mark>`); });
        box.querySelector('#dfo').innerHTML = `<div class="defbox" style="margin-top:10px"><b>تعريف الكتاب:</b> ${h}</div><div class="dim">المظلّل: أفكار مشتركة بين تعريفك وتعريف الكتاب.</div>`; };
      box.querySelector('.btn.primary').onclick = () => { if (sel.size < 3 && !already) { c.toast('اختر 3 كلمات على الأقل'); return; } if (ta.value.trim().length < 20) { c.toast('اكتب تعريفًا من 20 حرفًا على الأقل'); return; }
        c.S.texts = c.S.texts || {}; c.S.texts['p13:def'] = ta.value.trim(); c.save(); compare(); c.sfx.ok(); done('كلمات: ' + [...sel].join('، ') + ' | تعريف: ' + ta.value.trim()); };
      if (already && ta.value) { compare(); done(); }
    },
    run(box, t, done, fail, already, c) {
      box.insertAdjacentHTML('beforeend', `<div class="row" style="justify-content:center;margin-top:6px"><button class="btn primary" id="runB" style="font-size:18px;padding:12px 28px">⏻ شغّل الروبوت</button></div><div style="text-align:center" id="runO"></div>`);
      const go = () => { const missing = c.pages.filter(p => p.task && p.id !== 'p14' && !c.S.done[p.id]).length;
        if (missing) { box.querySelector('#runO').textContent = `لا يمكن التشغيل: بقيت ${missing} لوحات غير معتمدة.`; return false; }
        document.querySelectorAll('.rb:not(.cover-robot)').forEach(r => r.classList.add('run')); box.querySelector('#runO').innerHTML = '<b style="color:#0a7a45">الروبوت يعمل! 🎉</b> أنت الآن جاهز لمراحل البناء.'; return true; };
      box.querySelector('#runB').onclick = () => { if (go()) { c.sfx.done(); done(); } };
      if (already) { go(); done(); }
    }
  }
};
})();

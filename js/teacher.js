/* ============ مكتب كبير المهندسين – منطق لوحة المعلم ============ */
(function () {
  const E = window.ROBO_ENGINE;
  let DATA = E.loadDataBank();
  const TEACHER_STORE = 'robo8.teacher';
  const SESSION_AUTH = 'robo8.teacherAuth';

  let tState = loadTeacherState();
  let activeTab = 'overview';
  let sectionFilter = 'ALL';
  let searchQuery = '';
  let sortBy = 'post';

  function loadTeacherState() {
    try {
      const raw = localStorage.getItem(TEACHER_STORE);
      if (raw) {
        const p = JSON.parse(raw);
        return { password: p.password || '15123', records: Array.isArray(p.records) ? p.records : [], history: Array.isArray(p.history) ? p.history : [] };
      }
    } catch (e) { /* ignore */ }
    return { password: '15123', records: [], history: [] };
  }

  function saveTeacherState() {
    try { localStorage.setItem(TEACHER_STORE, JSON.stringify(tState)); } catch (e) { /* ignore */ }
  }

  function normalizeDigits(str) {
    const ar = '٠١٢٣٤٥٦٧٨٩';
    return String(str || '').replace(/[٠-٩]/g, d => String(ar.indexOf(d)));
  }

  const toastEl = document.getElementById('toastMsg');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3000);
  }

  // ============ بوابة الدخول ============
  const loginGate = document.getElementById('loginGate');
  const dashboardShell = document.getElementById('dashboardShell');
  const pinInput = document.getElementById('pinInput');
  const loginErr = document.getElementById('loginErr');
  const btnLogout = document.getElementById('btnTeacherLogout');

  function buildKeypad() {
    const kp = document.getElementById('keypad');
    kp.innerHTML = '';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'مسح', '0', '⌫'].forEach(k => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn num';
      b.textContent = k;
      b.addEventListener('click', () => {
        if (k === 'مسح') pinInput.value = '';
        else if (k === '⌫') pinInput.value = pinInput.value.slice(0, -1);
        else pinInput.value += k;
      });
      kp.appendChild(b);
    });
  }

  function initDashboard(fetchAuto) {
    loginGate.style.display = 'none';
    dashboardShell.style.display = 'block';
    btnLogout.classList.remove('hidden');
    renderTabs();
    renderActiveTab();
    if (fetchAuto) fetchAutoResults();
  }

  function unlockDashboard() {
    sessionStorage.setItem(SESSION_AUTH, '1');
    initDashboard(true);
  }

  function attemptLogin() {
    const entered = normalizeDigits(pinInput.value.trim());
    if (entered === tState.password) {
      loginErr.style.display = 'none';
      unlockDashboard();
    } else {
      loginErr.style.display = 'block';
      loginErr.textContent = 'كلمة السر غير صحيحة. كلمة السر الافتراضية: 15123';
    }
  }

  buildKeypad();
  document.getElementById('btnPinSubmit').addEventListener('click', attemptLogin);
  pinInput.addEventListener('keydown', e => { if (e.key === 'Enter') attemptLogin(); });
  btnLogout.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_AUTH);
    location.reload();
  });

  // ============ استيراد الرموز ومنع التكرار ============
  function addDecodedRecord(payload, rawCode) {
    const sig = `${payload.s.name}|${payload.s.section}|${payload.ft || payload.st}`;
    if (tState.records.some(r => r._sig === sig) || (rawCode && tState.records.some(r => r._raw === rawCode))) {
      return 'dup';
    }
    const rec = { ...payload, _sig: sig, _raw: rawCode || '' };
    const existingIdx = tState.records.findIndex(r => r.s.name === payload.s.name && r.s.section === payload.s.section);
    if (existingIdx >= 0) {
      tState.history.push(tState.records[existingIdx]);
      tState.records[existingIdx] = rec;
      return 'updated';
    }
    tState.records.push(rec);
    return 'added';
  }


  // ============ جلب النتائج التلقائية من جدول المعلم ============
  const AUTO_RESULTS_URL = 'https://script.google.com/macros/s/AKfycbwcoFLKI4RVJBuMzBjlJZwXGUCzIpB_QY1MRfTtZHj3s0lHaUKWewFZClXbsfb-PspMgg/exec';
  let autoFetchDone = false;
  async function fetchAutoResults() {
    const statusEl = document.getElementById('autoFetchStatus');
    if (statusEl) statusEl.textContent = 'جارٍ جلب النتائج التلقائية…';
    try {
      const data = await new Promise((resolve, reject) => {
        const cb = 'roboAutoCb' + Date.now();
        const script = document.createElement('script');
        const timer = setTimeout(() => { cleanup(); reject(new Error('timeout')); }, 20000);
        function cleanup() { clearTimeout(timer); delete window[cb]; script.remove(); }
        window[cb] = (d) => { cleanup(); resolve(d); };
        script.onerror = () => { cleanup(); reject(new Error('load')); };
        script.src = AUTO_RESULTS_URL + '?callback=' + cb;
        document.body.appendChild(script);
      });
      const rows = Array.isArray(data.rows) ? data.rows : [];
      let added = 0, updated = 0, dup = 0, err = 0;
      rows.forEach(row => {
        if (!row.code) return;
        try {
          const p = E.decodeResultCode(row.code);
          const res = addDecodedRecord(p, row.code);
          if (res === 'added') added++;
          else if (res === 'updated') updated++;
          else dup++;
        } catch (e) { err++; }
      });
      saveTeacherState();
      initDashboard(false);
      autoFetchDone = true;
      if (statusEl) statusEl.textContent = `النتائج التلقائية: ${rows.length} حدثًا (${added} طالب جديد، ${updated} محدّث)`;
      if (added || updated) showToast(`وصلت نتائج تلقائية: ${added} جديد، ${updated} محدّث`);
    } catch (e) {
      initDashboard(false);
      if (statusEl) statusEl.textContent = 'تعذّر جلب النتائج التلقائية، جرّب زر الجلب';
    }
  }
  document.getElementById('btnFetchAuto').addEventListener('click', fetchAutoResults);

  document.getElementById('btnImportCodes').addEventListener('click', () => {
    const txt = document.getElementById('codesTextarea').value.trim();
    if (!txt) { showToast('ألصق رمزًا واحدًا على الأقل'); return; }
    const lines = txt.split(/\s+/).filter(Boolean);
    let added = 0, updated = 0, dup = 0, err = 0;
    lines.forEach(line => {
      try {
        const p = E.decodeResultCode(line);
        const res = addDecodedRecord(p, line);
        if (res === 'added') added++;
        else if (res === 'updated') updated++;
        else dup++;
      } catch (e) { err++; }
    });
    saveTeacherState();
    initDashboard(false);
    showToast(`تم الاستيراد: ${added} جديد، ${updated} محدّث، ${dup} مكرر، ${err} غير صالح`);
  });

  // سحب وإفلات ملفات JSON
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInputJson');
  document.getElementById('btnBrowseFiles').addEventListener('click', () => fileInput.click());

  async function handleFiles(files) {
    let added = 0, err = 0;
    for (const f of files) {
      try {
        const text = await f.text();
        const obj = JSON.parse(text);
        const code = obj.code || (typeof obj === 'string' ? obj : '');
        const p = code ? E.decodeResultCode(code) : obj;
        const res = addDecodedRecord(p, code);
        if (res === 'added' || res === 'updated') added++;
      } catch (e) { err++; }
    }
    saveTeacherState();
    initDashboard(false);
    showToast(`تمت معالجة الملفات: ${added} سجل مقبول${err ? `، ${err} ملف غير صالح` : ''}`);
  }

  fileInput.addEventListener('change', e => handleFiles(e.target.files));
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault(); dropZone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
  });

  document.getElementById('sectionFilter').addEventListener('change', e => {
    sectionFilter = e.target.value;
    renderActiveTab();
  });

  // ============ توليد 24 طالبًا تجريبيًا ============
  document.getElementById('btnGenDemo24').addEventListener('click', () => {
    const names8A = ['أحمد خالد صلاح', 'ليلى محمود حمد', 'عمر يوسف ناصر', 'سارة إبراهيم عودة', 'يوسف سامي جبر', 'مريم عادل حسن', 'كريم طارق زيد', 'نور الهدى رامي', 'خالد جمال سعيد', 'دانا فادي منصور', 'زيد علاء الدين', 'رغد سمير بدر'];
    const names8B = ['حمزة وائل صالح', 'تالا محمد قاسم', 'باسل نضال فرح', 'هبة عماد شحادة', 'رامي حسام توفيق', 'جنى أشرف كمال', 'طارق ماجد نمر', 'سلمى زياد خطيب', 'فارس هيثم داود', 'ملك رائد بركات', 'مصطفى إياد عيسى', 'لجين نبيل شاهين'];
    const concepts = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
    const confs = ['متأكد', 'متردد', 'أخمّن'];
    const allQ = [...DATA.levels['1'], ...DATA.levels['2'], ...DATA.levels['3'], ...DATA.levels['4']];

    const makeStudent = (name, section, idx) => {
      const profile = idx % 3; // 0: متعثر يتحسن، 1: متوسط، 2: متفوق
      const prePct = profile === 0 ? 25 + (idx % 2) * 12 : profile === 1 ? 50 + (idx % 3) * 12 : 75 + (idx % 2) * 13;
      const postPct = profile === 0 ? 80 + (idx % 2) * 10 : profile === 1 ? 80 + (idx % 3) * 10 : 90 + (idx % 2) * 10;
      const startLvl = E.computeStartLevel(prePct);
      const endLvl = Math.min(4, Math.max(3, startLvl + (profile === 0 ? 2 : 1)));
      const byConceptPre = {};
      concepts.forEach((c, ci) => {
        byConceptPre[c] = Math.max(0, Math.min(100, prePct + ((ci % 2 === 0 ? -15 : 15))));
      });

      const diagAns = DATA.diagnostic.map((q, qi) => ({
        id: q.id, concept: q.concept, ok: qi < Math.round((prePct / 100) * 8), seconds: 12 + (qi * 3)
      }));

      const lvlAns = allQ.slice(0, 12).map((q, qi) => {
        const ok = profile === 2 ? qi !== 5 : profile === 1 ? qi % 4 !== 0 : qi % 3 !== 0;
        const conf = ok ? (qi % 3 === 0 ? 'متردد' : 'متأكد') : (qi % 2 === 0 ? 'متأكد' : 'أخمّن');
        return {
          id: q.id, level: Math.min(4, startLvl + Math.floor(qi / 6)), concept: q.concept,
          ok, userText: ok ? 'إجابة صحيحة' : (q.options ? q.options[0] : 'خيار خاطئ'),
          correctText: 'الإجابة النموذجية', seconds: 15 + qi * 2, hintsUsed: ok ? (qi % 2) : 2, confidence: conf
        };
      });

      const mastAns = DATA.mastery.map((q, qi) => ({
        id: q.id, concept: q.concept, ok: qi < Math.round((postPct / 100) * 10), seconds: 14 + qi
      }));

      const bookTime = {}, bookWrong = {};
      DATA.bookPagesMeta.forEach((p, pi) => {
        bookTime[p.id] = 18 + ((idx + pi) % 25);
        bookWrong[p.id] = profile === 0 && pi % 3 === 0 ? 2 : (pi % 5 === 0 ? 1 : 0);
      });

      const startMs = Date.now() - (idx + 1) * 3600000;
      const durMin = 18 + (idx % 14);
      return {
        v: 1,
        s: { name, section, avatar: `av${(idx % 6) + 1}` },
        st: new Date(startMs).toISOString(),
        ft: new Date(startMs + durMin * 60000).toISOString(),
        dv: idx % 3 === 0 ? 'mobile' : 'desktop',
        xp: 220 + postPct * 2,
        bd: ['word_decoder', 'jazari_heir', 'shakey_friend', 'hazard_eng', ...(postPct >= 80 ? ['certified_eng'] : [])],
        bp: DATA.robotPartsOrder,
        dg: { completed: true, score: Math.round((prePct / 100) * 8), total: 8, pct: prePct, byConcept: byConceptPre, weakConcepts: concepts.filter(c => byConceptPre[c] < 50), startLevel: startLvl, answers: diagAns },
        bk: { completed: true, totalSeconds: Object.values(bookTime).reduce((a, b) => a + b, 0), pages: {}, time: bookTime, wrong: bookWrong, responses: {}, texts: { 'robot-known': profile === 0 ? 'لم يكن الروبوت معروفًا بهذا الشكل، بل كانت آلات ميكانيكية بسيطة.' : 'لم يكن معروفًا بالذكاء الاصطناعي الحديث، بل ظهر في الخيال العلمي.' } },
        lv: { start: startLvl, end: endLvl, done: [startLvl, 3], path: [{ level: startLvl }, { level: endLvl }], rem: profile === 0 ? [{ concept: 'C3' }, { concept: 'C5' }] : [], ref: { 3: { learned: 'تعرفت مكونات شاكي والذكاء الاصطناعي', hard: 'التمييز بين القطاعات الثلاثة' } }, ans: lvlAns },
        ms: { completed: postPct >= 80, attempts: profile === 0 ? 2 : 1, bestPct: postPct, lastPct: postPct, answers: mastAns, weakConcepts: [] },
        cid: `ROBO8-2026-D${idx + 1}`
      };
    };

    const allDemo = [
      ...names8A.map((n, i) => makeStudent(n, '8A', i)),
      ...names8B.map((n, i) => makeStudent(n, '8B', i + 12))
    ];
    allDemo.forEach(r => addDecodedRecord(r, ''));
    saveTeacherState();
    renderActiveTab();
    showToast('تم تحميل 24 طالبًا تجريبيًا على الشعبتين 8A و8B');
  });

  // ============ حسابات إحصائية مساعدة ============
  function filteredRecords() {
    if (sectionFilter === 'ALL') return tState.records;
    return tState.records.filter(r => r.s.section === sectionFilter);
  }

  function avg(arr) { return arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 0; }

  function hakeGain(pre, post) {
    if (post === null || post === undefined || pre >= 100) return null;
    return Math.round(((post - pre) / (100 - pre)) * 100) / 100;
  }

  function conceptPostPct(r, c) {
    const list = (r.ms && r.ms.answers ? r.ms.answers : []).filter(a => a.concept === c);
    if (!list.length) return r.ms ? r.ms.bestPct : 0;
    return Math.round((list.filter(a => a.ok).length / list.length) * 100);
  }

  // ============ التبويبات الـ 11 ============
  const TABS = [
    { id: 'overview', label: '1. نظرة عامة' },
    { id: 'concepts', label: '2. المفاهيم' },
    { id: 'paths', label: '3. المسارات' },
    { id: 'questions', label: '4. تحليل الأسئلة' },
    { id: 'book', label: '5. الكتاب' },
    { id: 'confidence', label: '6. الثقة والتنظيم الذاتي' },
    { id: 'groups', label: '7. مجموعات الدعم' },
    { id: 'students', label: '8. الطلاب' },
    { id: 'reports', label: '9. التقارير' },
    { id: 'editor', label: '10. التحرير' },
    { id: 'settings', label: '11. الإعدادات' }
  ];

  function renderTabs() {
    const nav = document.getElementById('teacherTabs');
    nav.innerHTML = '';
    TABS.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab-btn' + (activeTab === t.id ? ' active' : '');
      b.textContent = t.label;
      b.addEventListener('click', () => {
        activeTab = t.id;
        renderTabs();
        renderActiveTab();
      });
      nav.appendChild(b);
    });
  }

  function emptyStateHtml() {
    return `<div class="state-box"><h3>لا توجد بيانات طلاب بعد</h3><p>الصق رموز النتائج <span class="num">ROBO8.</span> أو اسحب ملفات <span class="num">.json</span> أو اضغط «توليد 24 طالبًا تجريبيًا» لمعاينة التحليلات.</p></div>`;
  }

  function renderActiveTab() {
    const container = document.getElementById('tabContent');
    const recs = filteredRecords();

    if (!['editor', 'settings'].includes(activeTab) && recs.length === 0) {
      container.innerHTML = emptyStateHtml();
      return;
    }

    if (activeTab === 'overview') renderOverview(container, recs);
    else if (activeTab === 'concepts') renderConcepts(container, recs);
    else if (activeTab === 'paths') renderPaths(container, recs);
    else if (activeTab === 'questions') renderQuestionsAnalysis(container, recs);
    else if (activeTab === 'book') renderBookTab(container, recs);
    else if (activeTab === 'confidence') renderConfidenceTab(container, recs);
    else if (activeTab === 'groups') renderGroupsTab(container, recs);
    else if (activeTab === 'students') renderStudentsTab(container, recs);
    else if (activeTab === 'reports') renderReportsTab(container, recs);
    else if (activeTab === 'editor') renderEditorTab(container);
    else if (activeTab === 'settings') renderSettingsTab(container);
  }

  // 1. نظرة عامة
  function renderOverview(el, recs) {
    const completed = recs.filter(r => r.ms && r.ms.completed);
    const postRecs = recs.filter(r => r.ms && (r.ms.attempts > 0 || r.ms.completed));
    const avgPre = avg(recs.map(r => r.dg.pct || 0));
    const avgPrePost = postRecs.length ? avg(postRecs.map(r => r.dg.pct || 0)) : null;
    const avgPost = postRecs.length ? avg(postRecs.map(r => r.ms.bestPct || 0)) : null;
    const hake = postRecs.length ? hakeGain(avgPrePost, avgPost) : null;
    const masteryRate = Math.round((completed.length / recs.length) * 100);
    const avgMins = avg(recs.map(r => Math.max(1, Math.round((new Date(r.ft) - new Date(r.st)) / 60000))));

    const bars = postRecs.slice(0, 16).map(r => `
      <div style="display:grid;grid-template-columns:130px 1fr 75px;gap:8px;align-items:center;margin-bottom:6px;font-size:13px">
        <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.s.name}</span>
        <div style="display:grid;gap:3px">
          <div style="height:8px;background:#E3ECF7;border-radius:3px;overflow:hidden"><div style="height:100%;width:${r.dg.pct}%;background:#FFD23F"></div></div>
          <div style="height:8px;background:#E3ECF7;border-radius:3px;overflow:hidden"><div style="height:100%;width:${r.ms.bestPct}%;background:#2BD47D"></div></div>
        </div>
        <span class="num" style="font-size:12px">${r.dg.pct}% → ${r.ms.bestPct}%</span>
      </div>
    `).join('');

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="k-val num">${recs.length}</div><div class="k-lbl">عدد الطلاب</div></div>
        <div class="kpi-card"><div class="k-val num">${completed.length} (${masteryRate}%)</div><div class="k-lbl">نسبة الإتقان</div></div>
        <div class="kpi-card"><div class="k-val num">${avgPre}%</div><div class="k-lbl">متوسط القبلي</div></div>
        <div class="kpi-card"><div class="k-val num">${avgPost === null ? '—' : avgPost + '%'}</div><div class="k-lbl">متوسط البعدي</div>${avgPost === null ? '<div class="k-lbl">لا توجد محاولات بعدية بعد</div>' : ''}</div>
        <div class="kpi-card"><div class="k-val num">${hake === null ? '—' : hake}</div><div class="k-lbl">مكسب التعلم المعياري (Hake)</div>${hake === null ? '<div class="k-lbl">لا توجد محاولات بعدية بعد</div>' : ''}</div>
        <div class="kpi-card"><div class="k-val num">${avgMins} د</div><div class="k-lbl">متوسط زمن الرحلة</div></div>
      </div>
      <div class="paper-card">
        <h3>مقارنة الأداء (قبل / بعد)</h3>
        ${postRecs.length ? `<p style="font-size:13px;color:var(--ink2)">لوحظ تحسن مصاحب في متوسط الأداء من <strong class="num">${avgPrePost}%</strong> إلى <strong class="num">${avgPost}%</strong> بمكسب تعلّم معياري <strong class="num">${hake}</strong>.</p>
        <div style="display:flex;gap:14px;font-size:12px;margin-bottom:10px"><span>🟨 القبلي</span><span>🟩 البعدي</span></div>
        ${bars}` : '<p style="font-size:13px;color:var(--ink2)">ستظهر المقارنة بعد إكمال أول اختبار إتقان</p>'}
      </div>
    `;
  }

  // 2. المفاهيم (خريطة حرارية + نقاط القوة ومجالات تحتاج دعمًا)
  function renderConcepts(el, recs) {
    const concepts = Object.keys(DATA.meta.concepts);
    const avgs = {};
    concepts.forEach(c => { avgs[c] = avg(recs.map(r => conceptPostPct(r, c))); });
    const strengths = concepts.filter(c => avgs[c] >= 75).map(c => `${DATA.meta.concepts[c]} (${avgs[c]}%)`);
    const support = concepts.filter(c => avgs[c] < 75).map(c => `${DATA.meta.concepts[c]} (${avgs[c]}%)`);

    const cellCls = v => v >= 75 ? 'heat-high' : v >= 50 ? 'heat-mid' : 'heat-low';
    const rows = recs.map(r => `
      <tr>
        <td>${r.s.name}</td>
        <td class="num">${r.s.section}</td>
        ${concepts.map(c => {
          const pre = r.dg.byConcept[c] ?? 0;
          const post = conceptPostPct(r, c);
          return `<td class="heat-cell ${cellCls(post)}"><span class="num">${pre}%→${post}%</span></td>`;
        }).join('')}
      </tr>
    `).join('');

    el.innerHTML = `
      <div class="paper-card" style="margin-bottom:16px">
        <h3>ملخص الصف في المفاهيم الستة</h3>
        <div class="callout"><strong>نقاط القوة:</strong> ${strengths.join(' · ') || 'تتوزع المهارات بشكل متقارب'}</div>
        <div class="callout hazard"><strong>مجالات تحتاج دعمًا:</strong> ${support.join(' · ') || 'جميع المفاهيم محققة بمستوى مرتفع'}</div>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>الطالب</th><th>الشعبة</th>${concepts.map(c => `<th class="num">${c}</th>`).join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  // 3. المسارات
  function renderPaths(el, recs) {
    const countLvl = (lvl, key) => recs.filter(r => (r.lv ? r.lv[key] : 1) === lvl).length;
    el.innerHTML = `
      <div class="paper-card">
        <h3>توزيع الطلاب على المستويات (البدء مقابل النهاية)</h3>
        <div class="data-table-wrap" style="margin-top:12px">
          <table class="data-table">
            <thead><tr><th>المستوى</th><th>الرتبة</th><th>عند البدء</th><th>عند النهاية</th></tr></thead>
            <tbody>
              ${DATA.ranks.map(rk => `
                <tr>
                  <td>${rk.official}</td>
                  <td>${rk.title}</td>
                  <td class="num">${countLvl(rk.id, 'start')}</td>
                  <td class="num">${countLvl(rk.id, 'end')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${(() => { const dem = recs.flatMap(r => (r.lv && r.lv.path ? r.lv.path : []).filter(x => x.reason === 'demoted').map(x => ({ name: r.s.name, level: x.level }))); return dem.length ? `<p style="margin-top:12px">رجوع لمستوى أدنى (demoted): ${dem.map(d => `${d.name} ← المستوى ${d.level}`).join(' · ')}</p>` : ''; })()}
      </div>
    `;
  }

  // 4. تحليل الأسئلة (الصعوبة + معامل التمييز 27% + المفهوم الخاطئ الشائع)
  function renderQuestionsAnalysis(el, recs) {
    const sortedRecs = recs.slice().sort((a, b) => (b.ms.bestPct || 0) - (a.ms.bestPct || 0));
    const n27 = Math.max(1, Math.round(sortedRecs.length * 0.27));
    const topGroup = sortedRecs.slice(0, n27);
    const botGroup = sortedRecs.slice(-n27);

    const allQ = [...DATA.diagnostic, ...DATA.levels['1'], ...DATA.levels['2'], ...DATA.levels['3'], ...DATA.levels['4'], ...DATA.mastery];
    const rows = allQ.map(q => {
      const attempts = [];
      recs.forEach(r => {
        const list = [...(r.dg.answers || []), ...(r.lv.ans || []), ...(r.ms.answers || [])];
        list.filter(a => a.id === q.id).forEach(a => attempts.push({ ...a, _r: r }));
      });
      if (!attempts.length) return '';
      const diff = Math.round((attempts.filter(a => a.ok).length / attempts.length) * 100);
      const topRate = topGroup.length ? topGroup.filter(r => [...(r.dg.answers || []), ...(r.lv.ans || []), ...(r.ms.answers || [])].some(a => a.id === q.id && a.ok)).length / topGroup.length : 0;
      const botRate = botGroup.length ? botGroup.filter(r => [...(r.dg.answers || []), ...(r.lv.ans || []), ...(r.ms.answers || [])].some(a => a.id === q.id && a.ok)).length / botGroup.length : 0;
      const disc = Math.round((topRate - botRate) * 100) / 100;
      const wrongOpts = {};
      attempts.filter(a => !a.ok && a.userText).forEach(a => { wrongOpts[a.userText] = (wrongOpts[a.userText] || 0) + 1; });
      const topWrong = Object.entries(wrongOpts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
      const avgTime = avg(attempts.map(a => a.seconds || 0));
      const hintRate = Math.round((attempts.filter(a => (a.hintsUsed || 0) > 0).length / attempts.length) * 100);

      return `<tr>
        <td class="num">${q.id}</td>
        <td>${q.prompt.slice(0, 48)}...</td>
        <td class="num">${diff}%</td>
        <td class="num">${disc}</td>
        <td>${topWrong}</td>
        <td class="num">${avgTime}ث</td>
        <td class="num">${hintRate}%</td>
      </tr>`;
    }).join('');

    el.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>الرمز</th><th>السؤال</th><th>نسبة الصعوبة</th><th>معامل التمييز (27%)</th><th>أكثر خطأ شائع</th><th>متوسط الزمن</th><th>استخدام التلميحات</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7">لا توجد محاولات كافية بعد</td></tr>'}</tbody>
        </table>
      </div>
    `;
  }

  // 5. الكتاب
  function renderBookTab(el, recs) {
    const pageRows = DATA.bookPagesMeta.map(p => {
      const times = recs.map(r => (r.bk && r.bk.time ? r.bk.time[p.id] || 0 : 0));
      const wrongs = recs.map(r => (r.bk && r.bk.wrong ? r.bk.wrong[p.id] || 0 : 0));
      return `<tr><td class="num">${p.num}</td><td>${p.title}</td><td class="num">${p.concept}</td><td class="num">${avg(times)}ث</td><td class="num">${avg(wrongs)}</td></tr>`;
    }).join('');

    const textsList = recs.map(r => {
      const txt = r.bk && r.bk.texts ? Object.values(r.bk.texts).join(' | ') : '';
      return txt ? `<tr><td>${r.s.name}</td><td class="num">${r.s.section}</td><td>${txt}</td></tr>` : '';
    }).join('');

    el.innerHTML = `
      <div class="paper-card" style="margin-bottom:16px">
        <h3>تحليل صفحات دفتر المهندس</h3>
        <div class="data-table-wrap"><table class="data-table"><thead><tr><th>الصفحة</th><th>العنوان</th><th>المفهوم</th><th>متوسط الوقت</th><th>متوسط الأخطاء</th></tr></thead><tbody>${pageRows}</tbody></table></div>
      </div>
      <div class="paper-card">
        <h3>إجابات الطلاب المكتوبة</h3>
        <div class="data-table-wrap"><table class="data-table"><thead><tr><th>الطالب</th><th>الشعبة</th><th>النص المكتوب</th></tr></thead><tbody>${textsList || '<tr><td colspan="3">لا توجد إجابات مكتوبة</td></tr>'}</tbody></table></div>
      </div>
    `;
  }

  // 6. الثقة والتنظيم الذاتي
  function renderConfidenceTab(el, recs) {
    const stats = { 'متأكد': { ok: 0, bad: 0 }, 'متردد': { ok: 0, bad: 0 }, 'أخمّن': { ok: 0, bad: 0 } };
    let totalHints = 0, totalRem = 0;
    recs.forEach(r => {
      (r.lv.ans || []).forEach(a => {
        totalHints += a.hintsUsed || 0;
        if (stats[a.confidence]) {
          if (a.ok) stats[a.confidence].ok++;
          else stats[a.confidence].bad++;
        }
      });
      totalRem += (r.lv.rem || []).length;
    });

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="k-val num">${stats['متأكد'].bad}</div><div class="k-lbl">واثق ومخطئ (يحتاج انتباهًا)</div></div>
        <div class="kpi-card"><div class="k-val num">${totalHints}</div><div class="k-lbl">إجمالي التلميحات المستخدمة</div></div>
        <div class="kpi-card"><div class="k-val num">${totalRem}</div><div class="k-lbl">البطاقات العلاجية المفتوحة</div></div>
      </div>
      <div class="paper-card">
        <h3>مقارنة مستوى الثقة بصحة الإجابة</h3>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>مستوى الثقة</th><th>إجابات صحيحة</th><th>إجابات خاطئة</th></tr></thead>
            <tbody>
              ${Object.entries(stats).map(([k, v]) => `<tr><td>${k}</td><td class="num">${v.ok}</td><td class="num">${v.bad}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 7. مجموعات الدعم (3 مجموعات آلية)
  function renderGroupsTab(el, recs) {
    const g1 = [], g2 = [], g3 = [];
    recs.forEach(r => {
      const p = r.ms.bestPct || 0;
      if (p < 75) g1.push(r);
      else if (p < 90) g2.push(r);
      else g3.push(r);
    });
    const renderGroup = (title, list, activity) => `
      <div class="paper-card" style="margin-bottom:14px">
        <h3>${title} (<span class="num">${list.length}</span>)</h3>
        <div class="callout"><strong>النشاط المقترح من الكتاب:</strong> ${activity}</div>
        <p>${list.map(r => `${r.s.name} (${r.s.section})`).join(' · ') || 'لا يوجد طلاب في هذه المجموعة حاليًا'}</p>
      </div>
    `;
    el.innerHTML =
      renderGroup('المجموعة 1: دعم تأسيسي ومفاهيم أساسية', g1, 'مراجعة صفحات 2، 6، 9، 13 في دفتر المهندس وتنفيذ بطاقات تعريف الروبوت ومكونات شاكي.') +
      renderGroup('المجموعة 2: تعزيز التطبيق والمقارنة', g2, 'مناقشة نشاط مقارنة الإنسان والروبوت (صفحة 11) ومختبر العجلات الثلاث (صفحة 10).') +
      renderGroup('المجموعة 3: إثراء وتحدي متقدم', g3, 'بحث موسّع حول توظيف الذكاء الاصطناعي في الروبوتات الجراحية واستكشاف الفضاء (صفحة 12).');
  }

  // 8. الطلاب (جدول + بطاقة طالب)
  function renderStudentsTab(el, recs) {
    const filtered = recs.filter(r => !searchQuery || r.s.name.includes(searchQuery) || r.s.section.includes(searchQuery));
    if (sortBy === 'post') filtered.sort((a, b) => (b.ms.bestPct || 0) - (a.ms.bestPct || 0));
    else if (sortBy === 'pre') filtered.sort((a, b) => (b.dg.pct || 0) - (a.dg.pct || 0));
    else filtered.sort((a, b) => a.s.name.localeCompare(b.s.name, 'ar'));

    el.innerHTML = `
      <div class="bp-panel" style="margin-bottom:12px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input id="stSearch" type="search" class="input-box" style="max-width:280px" placeholder="بحث باسم الطالب..." value="${searchQuery}">
        <select id="stSort" class="input-box" style="width:auto">
          <option value="post" ${sortBy === 'post' ? 'selected' : ''}>فرز حسب البعدي</option>
          <option value="pre" ${sortBy === 'pre' ? 'selected' : ''}>فرز حسب القبلي</option>
          <option value="name" ${sortBy === 'name' ? 'selected' : ''}>فرز أبجدي</option>
        </select>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>الطالب</th><th>الشعبة</th><th>القبلي</th><th>البعدي</th><th>المستوى النهائي</th><th>XP</th><th>بطاقة</th></tr></thead>
          <tbody>
            ${filtered.map((r, i) => `
              <tr>
                <td>${r.s.name}</td>
                <td class="num">${r.s.section}</td>
                <td class="num">${r.dg.pct}%</td>
                <td class="num">${r.ms.bestPct}%</td>
                <td class="num">${r.lv.end}</td>
                <td class="num">${r.xp}</td>
                <td><button type="button" class="btn open-st" data-idx="${i}">عرض البطاقة</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('stSearch').addEventListener('input', e => { searchQuery = e.target.value; renderStudentsTab(el, recs); });
    document.getElementById('stSort').addEventListener('change', e => { sortBy = e.target.value; renderStudentsTab(el, recs); });
    el.querySelectorAll('.open-st').forEach(b => b.addEventListener('click', () => openStudentCard(filtered[Number(b.dataset.idx)])));
  }

  function openStudentCard(r) {
    document.getElementById('stModalTitle').textContent = `بطاقة الطالب: ${r.s.name} (${r.s.section})`;
    document.getElementById('stModalBody').innerHTML = `
      <div class="cert-stats">
        <div class="cert-stat"><div>القبلي</div><div class="v">${r.dg.pct}%</div></div>
        <div class="cert-stat"><div>الإتقان</div><div class="v">${r.ms.bestPct}%</div></div>
        <div class="cert-stat"><div>XP</div><div class="v">${r.xp}</div></div>
        <div class="cert-stat"><div>رقم الشهادة</div><div class="v" style="font-size:13px">${r.cid || '—'}</div></div>
      </div>
      <p><strong>الأوسمة:</strong> ${(r.bd || []).map(id => DATA.badges.find(b => b.id === id)?.title || id).join(' · ') || '—'}</p>
      <p><strong>البطاقات العلاجية المفتوحة:</strong> ${(r.lv.rem || []).map(x => x.concept).join('، ') || 'لا يوجد'}</p>
      <p><strong>مسار الرحلة:</strong> ${(r.lv.path || []).map(x => `المستوى ${x.level} (${x.reason === 'demoted' ? 'رجوع لمستوى أدنى' : x.reason})`).join(' ← ') || '—'}</p>
      <div class="data-table-wrap" style="max-height:240px;overflow-y:auto">
        <table class="data-table">
          <thead><tr><th>السؤال</th><th>المفهوم</th><th>النتيجة</th><th>الثقة</th></tr></thead>
          <tbody>${(r.lv.ans || []).map(a => `<tr><td class="num">${a.id}</td><td class="num">${a.concept}</td><td>${a.ok ? '✓' : '✕'}</td><td>${a.confidence || '—'}</td></tr>`).join('')}</tbody>
        </table>
      </div>
    `;
    document.getElementById('studentModal').classList.remove('hidden');
  }
  document.getElementById('btnCloseStModal').addEventListener('click', () => document.getElementById('studentModal').classList.add('hidden'));

  // 9. التقارير A4
  function renderReportsTab(el, recs) {
    const avgPre = avg(recs.map(r => r.dg.pct || 0));
    const _post = recs.filter(r => r.ms && (r.ms.attempts > 0 || r.ms.completed)); const avgPost = _post.length ? avg(_post.map(r => r.ms.bestPct || 0)) : null;
    el.innerHTML = `
      <div class="no-print" style="margin-bottom:14px">
        <button id="btnPrintClassRep" type="button" class="btn btn-primary">🖨 طباعة تقرير الصف (A4)</button>
      </div>
      <div class="cert-sheet">
        <h2 style="color:#0E3B6E;margin-top:0">تقرير أداء الصف – ورشة الروبوت (درس الرجل الآلي)</h2>
        <p>عدد الطلبة: <strong class="num">${recs.length}</strong> · متوسط الاختبار القبلي: <strong class="num">${avgPre}%</strong> · متوسط اختبار الإتقان: <strong class="num">${avgPost === null ? '—' : avgPost + '%'}</strong> · مكسب التعلم المعياري: <strong class="num">${hakeGain(avgPre, avgPost) === null ? '—' : hakeGain(avgPre, avgPost)}</strong>.</p>
        <p>لوحظ تحسن مصاحب في استيعاب المفاهيم الستة لدى الطلبة المشاركين في المسار التكيفي.</p>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>الاسم</th><th>الشعبة</th><th>القبلي</th><th>البعدي</th><th>المستوى</th></tr></thead>
            <tbody>${recs.map(r => `<tr><td>${r.s.name}</td><td class="num">${r.s.section}</td><td class="num">${r.dg.pct}%</td><td class="num">${r.ms.bestPct}%</td><td class="num">${r.lv.end}</td></tr>`).join('')}</tbody>
          </table>
        </div>
        <p style="margin-top:16px;font-size:13px;color:#44556B">إعداد: أ. وسام أحمد أبو عمرة · إشراف: د. سليمان حرب</p>
      </div>
    `;
    document.getElementById('btnPrintClassRep').addEventListener('click', () => window.print());
  }

  // 10. التحرير (تعديل الأسئلة ونصوص الكتاب)
  function renderEditorTab(el) {
    const qJson = JSON.stringify({ diagnostic: DATA.diagnostic, levels: DATA.levels, mastery: DATA.mastery, remedialCards: DATA.remedialCards }, null, 2);
    el.innerHTML = `
      <div class="paper-card">
        <h3>تحرير بنك الأسئلة ونصوص البطاقات العلاجية</h3>
        <p style="font-size:14px">يمكنك تعديل البيانات بصيغة JSON أدناه ثم حفظها محليًا لصفحة الطالب، أو استعادة الأصل:</p>
        <textarea id="editorJsonBox" class="code-box" style="min-height:280px">${qJson}</textarea>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button id="btnSaveCustomData" type="button" class="btn btn-primary">حفظ التعديلات</button>
          <button id="btnRestoreOrigData" type="button" class="btn">استعادة الأصل</button>
          <button id="btnExportDataJson" type="button" class="btn">تصدير JSON</button>
        </div>
      </div>
    `;
    document.getElementById('btnSaveCustomData').addEventListener('click', () => {
      try {
        const parsed = JSON.parse(document.getElementById('editorJsonBox').value);
        localStorage.setItem(E.CUSTOM_KEY, JSON.stringify(parsed));
        DATA = E.loadDataBank();
        showToast('تم حفظ تعديلات الأسئلة والمحتوى بنجاح');
      } catch (e) { showToast('خطأ في صيغة JSON'); }
    });
    document.getElementById('btnRestoreOrigData').addEventListener('click', () => {
      localStorage.removeItem(E.CUSTOM_KEY);
      DATA = E.loadDataBank();
      renderEditorTab(el);
      showToast('تمت استعادة البيانات الأصلية');
    });
    document.getElementById('btnExportDataJson').addEventListener('click', () => {
      const blob = new Blob([document.getElementById('editorJsonBox').value], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'robo8_questions_backup.json';
      a.click();
    });
  }

  // 11. الإعدادات
  function renderSettingsTab(el) {
    el.innerHTML = `
      <div class="paper-card">
        <h3>إعدادات مكتب كبير المهندسين</h3>
        <div class="field" style="max-width:320px">
          <label for="newPinInp">تغيير كلمة السر</label>
          <input id="newPinInp" type="text" class="input-box num" value="${tState.password}">
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button id="btnSavePin" type="button" class="btn btn-primary">حفظ كلمة السر</button>
          <button id="btnBackupAll" type="button" class="btn">نسخة احتياطية كاملة (JSON)</button>
          <button id="btnResetTeacher" type="button" class="btn" style="border-color:#D9483B;color:#B4341C">إعادة ضبط بيانات المعلم</button>
        </div>
      </div>
    `;
    document.getElementById('btnSavePin').addEventListener('click', () => {
      const np = normalizeDigits(document.getElementById('newPinInp').value.trim());
      if (np.length < 3) { showToast('كلمة السر قصيرة جدًا'); return; }
      tState.password = np;
      saveTeacherState();
      showToast('تم تحديث كلمة السر');
    });
    document.getElementById('btnBackupAll').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(tState, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'robo8_teacher_backup.json';
      a.click();
    });
    document.getElementById('btnResetTeacher').addEventListener('click', () => {
      if (confirm('هل أنت متأكد من مسح جميع سجلات الطلاب في لوحة المعلم؟')) {
        tState.records = []; tState.history = [];
        saveTeacherState();
        renderActiveTab();
        showToast('تمت إعادة ضبط بيانات المعلم');
      }
    });
  }

  // ============ تصدير Excel متعدد الأوراق عبر SheetJS ============
  document.getElementById('btnExportExcel').addEventListener('click', () => {
    const recs = filteredRecords();
    if (!recs.length) { showToast('لا توجد بيانات للتصدير'); return; }
    if (!window.XLSX) { showToast('مكتبة Excel غير محملة'); return; }

    const wb = XLSX.utils.book_new();
    const avgPre = avg(recs.map(r => r.dg.pct || 0));
    const _post = recs.filter(r => r.ms && (r.ms.attempts > 0 || r.ms.completed)); const avgPost = _post.length ? avg(_post.map(r => r.ms.bestPct || 0)) : null;

    // 1. ملخص
    const wsSummary = XLSX.utils.json_to_sheet([
      { 'المؤشر': 'عدد الطلاب', 'القيمة': recs.length },
      { 'المؤشر': 'متوسط القبلي (%)', 'القيمة': avgPre },
      { 'المؤشر': 'متوسط البعدي (%)', 'القيمة': avgPost === null ? '—' : avgPost },
      { 'المؤشر': 'مكسب التعلم المعياري (Hake)', 'القيمة': hakeGain(avgPre, avgPost) === null ? '—' : hakeGain(avgPre, avgPost) }
    ]);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'ملخص');

    // 2. الطلاب
    const wsStudents = XLSX.utils.json_to_sheet(recs.map(r => ({
      'الاسم': r.s.name, 'الشعبة': r.s.section, 'القبلي %': r.dg.pct,
      'البعدي %': r.ms.bestPct, 'المستوى النهائي': r.lv.end, 'XP': r.xp, 'رقم الشهادة': r.cid || ''
    })));
    XLSX.utils.book_append_sheet(wb, wsStudents, 'الطلاب');

    // 3. المفاهيم
    const wsConcepts = XLSX.utils.json_to_sheet(recs.map(r => ({
      'الطالب': r.s.name, 'الشعبة': r.s.section,
      'C1': conceptPostPct(r, 'C1'), 'C2': conceptPostPct(r, 'C2'), 'C3': conceptPostPct(r, 'C3'),
      'C4': conceptPostPct(r, 'C4'), 'C5': conceptPostPct(r, 'C5'), 'C6': conceptPostPct(r, 'C6')
    })));
    XLSX.utils.book_append_sheet(wb, wsConcepts, 'المفاهيم');

    // 4. كل المحاولات
    const attemptsRows = [];
    recs.forEach(r => {
      (r.lv.ans || []).forEach(a => attemptsRows.push({
        'الطالب': r.s.name, 'السؤال': a.id, 'المفهوم': a.concept,
        'صحيح': a.ok ? 'نعم' : 'لا', 'الثقة': a.confidence || '', 'التلميحات': a.hintsUsed || 0, 'الزمن (ث)': a.seconds || 0
      }));
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(attemptsRows), 'كل المحاولات');

    // 5. الإجابات المكتوبة
    const textRows = recs.map(r => ({ 'الطالب': r.s.name, 'الشعبة': r.s.section, 'النص': Object.values(r.bk?.texts || {}).join(' | ') }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(textRows), 'الإجابات المكتوبة');

    // 6. الكتاب
    const bookRows = DATA.bookPagesMeta.map(p => ({
      'الصفحة': p.num, 'العنوان': p.title,
      'متوسط الوقت (ث)': avg(recs.map(r => r.bk?.time?.[p.id] || 0)),
      'متوسط الأخطاء': avg(recs.map(r => r.bk?.wrong?.[p.id] || 0))
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(bookRows), 'الكتاب');

    XLSX.writeFile(wb, 'ROBO8_Teacher_Report.xlsx');
    showToast('تم تصدير ملف Excel بنجاح');
  });

  // استعادة جلسة محفوظة بعد تعريف كل الدوال والثوابت
  if (sessionStorage.getItem(SESSION_AUTH) === '1') {
    initDashboard(true);
  }
})();

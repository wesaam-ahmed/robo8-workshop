/* ============ ورشة الروبوت – التطبيق الرئيسي ورحلة المتعلم ============ */
(function () {
  const E = window.ROBO_ENGINE;
  let DATA = E.loadDataBank();
  let state = E.loadState();

  const params = new URLSearchParams(window.location.search);
  const IS_DEMO = params.has('demo');
  if (params.has('new')) {
    state = E.resetState(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('new');
      window.history.replaceState({}, '', url.toString());
    } catch (e) { /* ignore */ }
  }

  const STATIONS = [
    { id: 'welcome', label: 'البداية' },
    { id: 'diagnostic', label: 'الاختبار القبلي' },
    { id: 'book', label: 'دفتر المهندس 3D' },
    { id: 'levels', label: 'مراحل البناء' },
    { id: 'missions', label: 'المهمات العملية' },
    { id: 'mastery', label: 'اختبار الإتقان' },
    { id: 'certificate', label: 'الشهادة' },
    { id: 'code', label: 'رمز النتيجة' }
  ];

  const stage = document.getElementById('appStage');
  const introEl = document.getElementById('introOverlay');
  const journeyList = document.getElementById('journeyList');
  const hudXp = document.getElementById('hudXp');
  const hudRank = document.getElementById('hudRank');
  const btnSound = document.getElementById('btnSound');
  const settingsModal = document.getElementById('settingsModal');
  const toastEl = document.getElementById('toastMsg');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function applySettings() {
    const s = state.settings;
    document.documentElement.setAttribute('data-theme', s.theme || 'light');
    document.documentElement.setAttribute('data-font', s.font || 'md');
    document.documentElement.setAttribute('data-spacing', s.spacing ? 'wide' : 'normal');
    document.documentElement.setAttribute('data-contrast', s.contrast ? 'high' : 'normal');
    document.documentElement.setAttribute('data-motion', s.motion ? 'off' : 'on');
    btnSound.textContent = s.sound ? '🔊' : '🔇';
    btnSound.setAttribute('aria-pressed', s.sound ? 'true' : 'false');

    document.querySelectorAll('[data-set]').forEach(b => {
      const k = b.dataset.set, v = b.dataset.val;
      b.classList.toggle('selected', s[k] === v);
    });
    document.getElementById('togSpacing').classList.toggle('selected', !!s.spacing);
    document.getElementById('togContrast').classList.toggle('selected', !!s.contrast);
    document.getElementById('togMotion').classList.toggle('selected', !!s.motion);
    document.getElementById('togSound').classList.toggle('selected', !!s.sound);
  }

  function addXp(amount) {
    state.xp = Math.max(0, (state.xp || 0) + amount);
    E.saveState(state);
    updateHud();
  }

  function awardBadge(id) {
    if (!state.badges.includes(id)) {
      state.badges.push(id);
      const b = DATA.badges.find(x => x.id === id);
      if (b) showToast(`وسام جديد: ${b.icon} ${b.title}`);
      E.saveState(state);
    }
  }

  function addPart(part) {
    if (part && !state.builtParts.includes(part)) {
      state.builtParts.push(part);
      E.saveState(state);
    }
  }


  // ============ إرسال تلقائي لنتائج الطلاب إلى نموذج المعلم ============
  const RESULT_FORM_URL = 'https://script.google.com/macros/s/AKfycbwcoFLKI4RVJBuMzBjlJZwXGUCzIpB_QY1MRfTtZHj3s0lHaUKWewFZClXbsfb-PspMgg/exec';
  const RESULT_FIELDS = {
    name: 'entry.792603977', section: 'entry.1519846272', event: 'entry.35954797',
    station: 'entry.1624563698', xp: 'entry.617630669', diagnostic: 'entry.1674310452',
    mastery: 'entry.1515534531', code: 'entry.854740854', details: 'entry.897940922'
  };
  function sendResult(eventLabel, stationLabel, dedupeKey, details) {
    if (IS_DEMO || !state.student.name) return;
    if (!state.sentResults) state.sentResults = {};
    if (state.sentResults[dedupeKey]) return;
    state.sentResults[dedupeKey] = new Date().toISOString();
    E.saveState(state);
    let code = '';
    try { code = E.encodeResultCode(state); } catch (e) { /* ignore */ }
    const d = state.diagnostic || {}, m = state.mastery || {};
    const payload = {
      name: state.student.name || '',
      section: state.student.section || '',
      event: eventLabel,
      station: stationLabel,
      xp: String(state.xp || 0),
      diagnostic: d.completed ? `${d.score}/${d.total} (${d.pct}%)` : '',
      mastery: m.attempts ? `${m.lastPct}% (أفضل: ${m.bestPct}%، محاولات: ${m.attempts})` : '',
      code,
      details: JSON.stringify(details || {})
    };
    try {
      const beacon = new Image();
      beacon.src = RESULT_FORM_URL + '?data=' + encodeURIComponent(JSON.stringify(payload));
    } catch (e) { /* الإرسال لا يعطّل رحلة الطالب */ }
  }

  function currentRankObj() {
    const lvl = state.levels.current || state.diagnostic.startLevel || 1;
    return DATA.ranks.find(r => r.id === lvl) || DATA.ranks[0];
  }

  function updateHud() {
    hudXp.textContent = String(state.xp || 0);
    const r = currentRankObj();
    hudRank.textContent = `${r.title} (${r.official})`;
    renderJourneyStrip();
  }

  function isStationDone(id) {
    if (id === 'welcome') return Boolean(state.student.name);
    if (id === 'diagnostic') return state.diagnostic.completed;
    if (id === 'book') return state.book.completed;
    if (id === 'levels') return state.levels.completedLevels.some(l => l >= 3);
    if (id === 'missions') return ['assemble', 'shakey', 'hotspot'].every(m => state.missions && state.missions.completed && state.missions.completed[m]);
    if (id === 'mastery') return state.mastery.completed;
    if (id === 'certificate') return state.mastery.completed;
    if (id === 'code') return state.mastery.completed;
    return false;
  }

  function renderJourneyStrip() {
    journeyList.innerHTML = '';
    STATIONS.forEach((st, idx) => {
      const li = document.createElement('li');
      const done = isStationDone(st.id);
      const active = state.step === st.id;
      li.className = 'station' + (done ? ' done' : '') + (active ? ' active' : '') + ((IS_DEMO || done || active) ? ' clickable' : '');
      li.innerHTML = `<span class="num-dot">${done ? '✓' : (idx + 1)}</span><span class="station-label">${st.label}</span>`;
      if (IS_DEMO || done || active) {
        li.tabIndex = 0;
        li.setAttribute('role', 'button');
        li.addEventListener('click', () => goStep(st.id));
        li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goStep(st.id); } });
      }
      journeyList.appendChild(li);
    });
  }

  function goStep(stepId) {
    state.step = stepId;
    E.saveState(state);
    updateHud();
    renderCurrentStep();
    window.scrollTo({ top: 0, behavior: state.settings.motion ? 'auto' : 'smooth' });
  }

  // ============ المقدمة السينمائية ============
  function initIntro() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || state.settings.motion;
    if (state.student.name || IS_DEMO) {
      introEl.classList.add('hidden');
      return;
    }
    const closeIntro = () => introEl.classList.add('hidden');
    document.getElementById('btnSkipIntro').addEventListener('click', closeIntro);
    setTimeout(closeIntro, reduce ? 1200 : 4000);
  }

  // ============ إعدادات الورشة ============
  function initSettingsUI() {
    document.getElementById('btnSettings').addEventListener('click', () => settingsModal.classList.remove('hidden'));
    document.getElementById('btnCloseSettings').addEventListener('click', () => settingsModal.classList.add('hidden'));
    document.getElementById('btnDoneSettings').addEventListener('click', () => settingsModal.classList.add('hidden'));
    settingsModal.addEventListener('click', e => { if (e.target === settingsModal) settingsModal.classList.add('hidden'); });

    document.querySelectorAll('[data-set]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.settings[btn.dataset.set] = btn.dataset.val;
        E.saveState(state);
        applySettings();
      });
    });

    const toggleSetting = (id, key) => {
      document.getElementById(id).addEventListener('click', () => {
        state.settings[key] = !state.settings[key];
        E.saveState(state);
        applySettings();
      });
    };
    toggleSetting('togSpacing', 'spacing');
    toggleSetting('togContrast', 'contrast');
    toggleSetting('togMotion', 'motion');
    toggleSetting('togSound', 'sound');

    btnSound.addEventListener('click', () => {
      state.settings.sound = !state.settings.sound;
      E.saveState(state);
      applySettings();
      if (state.settings.sound) E.playTone('click', true);
    });

    document.getElementById('btnNewJourney').addEventListener('click', () => {
      state = E.resetState(true);
      settingsModal.classList.add('hidden');
      goStep('welcome');
      showToast('بدأت رحلة جديدة في ورشة الروبوت');
    });
  }

  // ============ أداة عرض سؤال واحد بجميع الأنواع الثمانية ============
  function renderQuestionWidget(container, rawQ, opts) {
    const q = E.prepareQuestion(rawQ);
    const {
      allowHints = false,
      requireConfidence = false,
      showFeedback = false,
      onAnswered
    } = opts || {};

    let userAns = null;
    let confidence = null;
    let hintsUsed = 0;
    let locked = false;
    const startTs = Date.now();

    const card = document.createElement('div');
    card.className = 'paper-card';
    card.innerHTML = `<span class="screw tr"></span><span class="screw tl"></span><span class="screw br"></span><span class="screw bl"></span>`;

    const header = document.createElement('div');
    header.className = 'q-header';
    const cName = (DATA.meta && DATA.meta.concepts && DATA.meta.concepts[q.concept]) || q.concept || '';
    header.innerHTML = `<span class="kicker">${q.type === 'scenario' ? 'موقف هندسي · ' : ''}${cName}</span>`;
    card.appendChild(header);

    const promptEl = document.createElement('div');
    promptEl.className = 'q-prompt';
    promptEl.textContent = q.prompt;
    card.appendChild(promptEl);

    const bodyEl = document.createElement('div');
    card.appendChild(bodyEl);

    // بناء واجهة السؤال حسب النوع
    if (q.type === 'mcq' || q.type === 'scenario') {
      const list = document.createElement('div');
      list.className = 'opts-list';
      q._shuffledOptions.forEach(opt => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-btn';
        b.dataset.origIdx = opt.origIdx;
        b.textContent = opt.text;
        b.addEventListener('click', () => {
          if (locked) return;
          list.querySelectorAll('.opt-btn').forEach(x => x.classList.remove('selected'));
          b.classList.add('selected');
          userAns = opt.origIdx;
          E.playTone('click', state.settings.sound);
        });
        list.appendChild(b);
      });
      bodyEl.appendChild(list);
    } else if (q.type === 'tf') {
      const grid = document.createElement('div');
      grid.className = 'tf-grid';
      [true, false].forEach(val => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-btn';
        b.style.justifyContent = 'center';
        b.textContent = val ? '✓ صح' : '✕ خطأ';
        b.addEventListener('click', () => {
          if (locked) return;
          grid.querySelectorAll('.opt-btn').forEach(x => x.classList.remove('selected'));
          b.classList.add('selected');
          userAns = val;
          E.playTone('click', state.settings.sound);
        });
        grid.appendChild(b);
      });
      bodyEl.appendChild(grid);
    } else if (q.type === 'multi') {
      const note = document.createElement('p');
      note.style.margin = '0 0 8px';
      note.style.fontSize = '14px';
      note.textContent = 'اختر جميع الإجابات الصحيحة:';
      bodyEl.appendChild(note);
      const selectedSet = new Set();
      const list = document.createElement('div');
      list.className = 'opts-list';
      q._shuffledOptions.forEach(opt => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-btn';
        b.dataset.origIdx = opt.origIdx;
        b.innerHTML = `<span aria-hidden="true">☐</span> <span>${opt.text}</span>`;
        b.addEventListener('click', () => {
          if (locked) return;
          if (selectedSet.has(opt.origIdx)) {
            selectedSet.delete(opt.origIdx);
            b.classList.remove('selected');
            b.firstElementChild.textContent = '☐';
          } else {
            selectedSet.add(opt.origIdx);
            b.classList.add('selected');
            b.firstElementChild.textContent = '☑';
          }
          userAns = Array.from(selectedSet);
          E.playTone('click', state.settings.sound);
        });
        list.appendChild(b);
      });
      bodyEl.appendChild(list);
    } else if (q.type === 'fill') {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'input-box';
      inp.placeholder = 'اكتب إجابتك هنا...';
      inp.setAttribute('aria-label', 'إجابة أكمل الفراغ');
      inp.addEventListener('input', () => { userAns = inp.value; });
      bodyEl.appendChild(inp);
    } else if (q.type === 'order') {
      const note = document.createElement('p');
      note.style.margin = '0 0 8px';
      note.style.fontSize = '14px';
      note.textContent = 'رتّب الخطوات من 1 إلى ' + q._orderItems.length + ' بالسحب أو باستخدام أزرار التبديل:';
      bodyEl.appendChild(note);
      let currentArr = q._orderItems.slice();
      userAns = currentArr.map(x => x.origIdx);
      const ul = document.createElement('ul');
      ul.className = 'order-list';
      let dragIdx = null;
      const redrawOrder = () => {
        ul.innerHTML = '';
        userAns = currentArr.map(x => x.origIdx);
        currentArr.forEach((it, idx) => {
          const li = document.createElement('li');
          li.className = 'order-item';
          li.draggable = true;
          li.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><span class="idx">${idx + 1}</span><span>${it.text}</span></div>`;
          const mv = document.createElement('div');
          mv.className = 'mv';
          const up = document.createElement('button');
          up.type = 'button'; up.textContent = '↑'; up.setAttribute('aria-label', 'تحريك للأعلى');
          up.disabled = idx === 0 || locked;
          up.addEventListener('click', () => {
            [currentArr[idx - 1], currentArr[idx]] = [currentArr[idx], currentArr[idx - 1]];
            redrawOrder();
          });
          const dn = document.createElement('button');
          dn.type = 'button'; dn.textContent = '↓'; dn.setAttribute('aria-label', 'تحريك للأسفل');
          dn.disabled = idx === currentArr.length - 1 || locked;
          dn.addEventListener('click', () => {
            [currentArr[idx + 1], currentArr[idx]] = [currentArr[idx], currentArr[idx + 1]];
            redrawOrder();
          });
          mv.append(up, dn);
          li.appendChild(mv);
          li.addEventListener('dragstart', () => { dragIdx = idx; });
          li.addEventListener('dragover', e => e.preventDefault());
          li.addEventListener('drop', e => {
            e.preventDefault();
            if (locked || dragIdx === null || dragIdx === idx) return;
            const [moved] = currentArr.splice(dragIdx, 1);
            currentArr.splice(idx, 0, moved);
            dragIdx = null;
            redrawOrder();
          });
          ul.appendChild(li);
        });
      };
      redrawOrder();
      bodyEl.appendChild(ul);
    } else if (q.type === 'match') {
      const note = document.createElement('p');
      note.style.margin = '0 0 8px';
      note.style.fontSize = '14px';
      note.textContent = 'اضغط على عنصر من العمود الأيمن ثم اضغط على ما يناسبه في العمود الأيسر:';
      bodyEl.appendChild(note);
      let activeRight = null;
      const pairsMap = {};
      userAns = pairsMap;
      const grid = document.createElement('div');
      grid.className = 'match-grid';
      const colR = document.createElement('div'); colR.className = 'match-col';
      const colL = document.createElement('div'); colL.className = 'match-col';

      const renderMatch = () => {
        colR.innerHTML = ''; colL.innerHTML = '';
        q._rightItems.forEach(r => {
          const b = document.createElement('button');
          b.type = 'button';
          const isPaired = pairsMap[r.origIdx] !== undefined;
          b.className = 'match-card' + (activeRight === r.origIdx ? ' selected' : '') + (isPaired ? ' paired' : '');
          const pairedLeft = isPaired ? q._leftItems.find(l => l.origIdx === pairsMap[r.origIdx]) : null;
          b.textContent = `${r.origIdx + 1}. ${r.text}` + (pairedLeft ? ` ← [${pairedLeft.text}]` : '');
          b.addEventListener('click', () => {
            if (locked) return;
            activeRight = r.origIdx;
            renderMatch();
          });
          colR.appendChild(b);
        });
        q._leftItems.forEach(l => {
          const b = document.createElement('button');
          b.type = 'button';
          const used = Object.values(pairsMap).includes(l.origIdx);
          b.className = 'match-card' + (used ? ' paired' : '');
          b.textContent = l.text;
          b.addEventListener('click', () => {
            if (locked) return;
            if (activeRight === null) {
              showToast('اختر عنصرًا من العمود الأيمن أولًا');
              return;
            }
            pairsMap[activeRight] = l.origIdx;
            activeRight = null;
            E.playTone('click', state.settings.sound);
            renderMatch();
          });
          colL.appendChild(b);
        });
      };
      renderMatch();
      grid.append(colR, colL);
      bodyEl.appendChild(grid);
    } else if (q.type === 'classify') {
      const note = document.createElement('p');
      note.style.margin = '0 0 8px';
      note.style.fontSize = '14px';
      note.textContent = 'اسحب كل بطاقة إلى السلة المناسبة أو اضغط عليها ثم اضغط على السلة:';
      bodyEl.appendChild(note);
      let activeChip = null;
      const binMap = {};
      userAns = binMap;
      const pool = document.createElement('div');
      pool.className = 'classify-pool';
      const binsGrid = document.createElement('div');
      binsGrid.className = 'bins-grid';

      const renderClassify = () => {
        pool.innerHTML = '';
        binsGrid.innerHTML = '';
        q._classifyItems.forEach(it => {
          if (binMap[it.origIdx] !== undefined) return;
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'c-chip' + (activeChip === it.origIdx ? ' selected' : '');
          chip.textContent = it.text;
          chip.draggable = true;
          chip.addEventListener('click', () => {
            if (locked) return;
            activeChip = activeChip === it.origIdx ? null : it.origIdx;
            renderClassify();
          });
          chip.addEventListener('dragstart', e => {
            activeChip = it.origIdx;
            if (e.dataTransfer) e.dataTransfer.setData('text/plain', String(it.origIdx));
          });
          pool.appendChild(chip);
        });

        q.bins.forEach((bName, bIdx) => {
          const bin = document.createElement('div');
          bin.className = 'c-bin';
          bin.innerHTML = `<h4>${bName}</h4>`;
          const innerPool = document.createElement('div');
          innerPool.className = 'classify-pool';
          q._classifyItems.filter(it => binMap[it.origIdx] === bIdx).forEach(it => {
            const c = document.createElement('button');
            c.type = 'button';
            c.className = 'c-chip';
            c.textContent = it.text + ' ✕';
            c.title = 'إرجاع للقائمة';
            c.addEventListener('click', e => {
              e.stopPropagation();
              if (locked) return;
              delete binMap[it.origIdx];
              renderClassify();
            });
            innerPool.appendChild(c);
          });
          bin.appendChild(innerPool);
          bin.addEventListener('click', () => {
            if (locked || activeChip === null) return;
            binMap[activeChip] = bIdx;
            activeChip = null;
            E.playTone('click', state.settings.sound);
            renderClassify();
          });
          bin.addEventListener('dragover', e => { e.preventDefault(); bin.classList.add('hot'); });
          bin.addEventListener('dragleave', () => bin.classList.remove('hot'));
          bin.addEventListener('drop', e => {
            e.preventDefault();
            bin.classList.remove('hot');
            if (locked || activeChip === null) return;
            binMap[activeChip] = bIdx;
            activeChip = null;
            renderClassify();
          });
          binsGrid.appendChild(bin);
        });
      };
      renderClassify();
      bodyEl.append(pool, binsGrid);
    }

    // مقياس الثقة (في المستويات التكيفية)
    if (requireConfidence) {
      const confBox = document.createElement('div');
      confBox.className = 'confidence-bar';
      confBox.innerHTML = `<div class="lbl">مستوى ثقتك بإجابتك قبل التأكيد:</div>`;
      const confRow = document.createElement('div');
      confRow.className = 'conf-opts';
      ['متأكد', 'متردد', 'أخمّن'].forEach(lbl => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'conf-btn';
        b.textContent = lbl;
        b.addEventListener('click', () => {
          if (locked) return;
          confRow.querySelectorAll('.conf-btn').forEach(x => x.classList.remove('selected'));
          b.classList.add('selected');
          confidence = lbl;
        });
        confRow.appendChild(b);
      });
      confBox.appendChild(confRow);
      card.appendChild(confBox);
    }

    // تلميحات «ترس» (3 درجات)
    const hintBox = document.createElement('div');
    if (allowHints && Array.isArray(q.hints) && q.hints.length > 0) {
      const hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'btn';
      hintBtn.style.marginTop = '12px';
      hintBtn.textContent = `🔧 اطلب تلميحًا من ترس (0/3)`;
      const tarsWrap = document.createElement('div');
      hintBtn.addEventListener('click', () => {
        if (locked || hintsUsed >= q.hints.length) return;
        const idx = hintsUsed;
        hintsUsed++;
        addXp(-(idx + 1) * 5);
        hintBtn.textContent = `🔧 تلميح آخر (${hintsUsed}/3)`;
        if (hintsUsed >= q.hints.length) hintBtn.disabled = true;

        // التلميح الثالث يحذف خيارًا خاطئًا إن كان mcq
        let extraMsg = '';
        if (hintsUsed === 3 && (q.type === 'mcq' || q.type === 'scenario')) {
          const wrongBtn = Array.from(bodyEl.querySelectorAll('.opt-btn')).find(b => Number(b.dataset.origIdx) !== Number(q.answer) && !b.disabled);
          if (wrongBtn) {
            wrongBtn.disabled = true;
            wrongBtn.style.opacity = '0.45';
            extraMsg = ' (تم استبعاد أحد الخيارات الخاطئة)';
          }
        }
        tarsWrap.innerHTML = `<div class="tars-box">${DATA.tarsSvg}<div class="tars-bubble"><strong>تعليمات صيانة من «ترس» (-${hintsUsed * 5} XP):</strong>${q.hints[idx]}${extraMsg}</div></div>`;
      });
      hintBox.append(hintBtn, tarsWrap);
      card.appendChild(hintBox);
    }

    // رسالة التغذية الراجعة وزر التأكيد
    const fbArea = document.createElement('div');
    fbArea.style.marginTop = '14px';

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin-top:16px';
    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'btn btn-primary';
    submitBtn.textContent = 'تأكيد الإجابة';

    submitBtn.addEventListener('click', () => {
      if (locked) return;
      const missingAns =
        userAns === null ||
        (q.type === 'multi' && (!Array.isArray(userAns) || userAns.length === 0)) ||
        (q.type === 'fill' && !String(userAns || '').trim()) ||
        (q.type === 'match' && Object.keys(userAns || {}).length < q.pairs.length) ||
        (q.type === 'classify' && Object.keys(userAns || {}).length < q.items.length);

      if (missingAns) {
        showToast('أكمل إجابتك أولًا قبل التأكيد');
        return;
      }
      if (requireConfidence && !confidence) {
        showToast('اختر مستوى ثقتك بإجابتك أولًا');
        return;
      }

      locked = true;
      submitBtn.disabled = true;
      const res = E.evaluateAnswer(q, userAns);
      const seconds = Math.max(1, Math.round((Date.now() - startTs) / 1000));

      if (showFeedback) {
        E.playTone(res.ok ? 'ok' : 'bad', state.settings.sound);
        if (q.type === 'mcq' || q.type === 'scenario') {
          bodyEl.querySelectorAll('.opt-btn').forEach(b => {
            const idx = Number(b.dataset.origIdx);
            if (idx === Number(q.answer)) b.classList.add('correct');
            else if (idx === Number(userAns) && !res.ok) b.classList.add('wrong');
          });
        }
        const pageRef = q.page ? ` — راجع صفحة <span class="num">${q.page}</span> في دفتر المهندس.` : '';
        fbArea.innerHTML = `<div class="callout ${res.ok ? '' : 'hazard'}">
          <strong>${res.ok ? '✓ إجابة موفّقة!' : '⚠ إجابة غير دقيقة'}</strong>
          <p style="margin:6px 0 0">${q.feedback || ''}${!res.ok ? pageRef : ''}</p>
        </div>`;

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn btn-primary';
        nextBtn.textContent = 'المتابعة ←';
        nextBtn.addEventListener('click', () => {
          onAnswered({ ok: res.ok, userText: res.userText, correctText: res.correctText, seconds, hintsUsed, confidence });
        });
        actions.appendChild(nextBtn);
      } else {
        E.playTone('click', state.settings.sound);
        onAnswered({ ok: res.ok, userText: res.userText, correctText: res.correctText, seconds, hintsUsed, confidence });
      }
    });

    actions.appendChild(submitBtn);
    card.append(fbArea, actions);
    container.innerHTML = '';
    container.appendChild(card);
  }

  // ============ 1. شاشة البداية ============
  function renderWelcome() {
    const s = state.student;
    stage.innerHTML = `
      <div class="welcome-grid">
        <div class="paper-card">
          <span class="screw tr"></span><span class="screw tl"></span><span class="screw br"></span><span class="screw bl"></span>
          <span class="kicker">WORKSHOP ENTRY · 01</span>
          <h2>بطاقة المهندس المتدرّب</h2>
          <p>مرحبًا بك في <strong>ورشة الروبوت</strong>! ستتعلّم اليوم درس <em>«الرجل الآلي (الروبوت)»</em> وتجمّع روبوتك قطعة قطعة عبر 8 محطات.</p>
          ${(s.name && (state.xp > 0 || state.step !== 'welcome' || state.diagnostic.completed)) ? `<div class="callout" style="margin:10px 0"><strong>تقدّمك محفوظ على هذا الجهاز ✓</strong><p style="margin:6px 0">مرحبًا بعودتك يا ${s.name} — وصلت إلى محطة «${(STATIONS.find(x => x.id === state.step) || {}).label || 'البداية'}» ومعك ${state.xp} XP.</p><button id="btnResumeJourney" type="button" class="btn btn-primary">أكمل من حيث وصلت ←</button></div>` : '<p style="font-size:13px;opacity:.85">تقدّمك يُحفظ تلقائيًا على هذا الجهاز، فإذا أغلقت الصفحة ورجعت ستكمل من حيث وصلت.</p>'}
          <div class="field">
            <label for="inpName">الاسم الثلاثي للطالب</label>
            <input id="inpName" class="input-box" type="text" maxlength="50" placeholder="مثال: أحمد محمد علي" value="${s.name || ''}">
          </div>
          <div class="field">
            <label>الشعبة الصفية</label>
            <div class="chip-row" id="sectionRow"></div>
          </div>
          <div class="field">
            <label>اختر شخصيتك الهندسية</label>
            <div class="avatar-grid" id="avatarGrid"></div>
          </div>
          <div id="welcomeErr" class="callout hazard" style="display:none"></div>
          <button id="btnStartJourney" type="button" class="btn btn-primary">بدء الاختبار القبلي ←</button>
        </div>

        <aside class="bp-panel" style="text-align:center">
          <span class="kicker">BLUEPRINT PREVIEW</span>
          <h3 style="color:#fff;margin:6px 0">مخطط الروبوت</h3>
          <p style="font-size:14px;color:var(--text-muted);margin:0 0 12px">ستركّب القطع الثماني في محطة التجميع مع تقدّمك</p>
          <div style="max-width:170px;margin:0 auto">${DATA.robotSvg('', state.builtParts)}</div>
          <div class="tars-box" style="text-align:right">
            ${DATA.tarsSvg}
            <div class="tars-bubble">
              <strong>مرحبًا! أنا «ترس»</strong>
              سأرافقك في الورشة، وأقدّم لك تعليمات الصيانة متى احتجت إليها.
            </div>
          </div>
        </aside>
      </div>
    `;

    let chosenSec = s.section || '8A';
    let chosenAv = s.avatar || 'av1';

    const secRow = document.getElementById('sectionRow');
    DATA.sections.forEach(sec => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'select-pill num' + (chosenSec === sec ? ' selected' : '');
      b.textContent = sec;
      b.addEventListener('click', () => {
        chosenSec = sec;
        secRow.querySelectorAll('.select-pill').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
      secRow.appendChild(b);
    });

    const avGrid = document.getElementById('avatarGrid');
    DATA.avatars.forEach(av => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-card' + (chosenAv === av.id ? ' selected' : '');
      b.innerHTML = `<span class="emo">${av.symbol}</span><span class="nm">${av.name}</span>`;
      b.addEventListener('click', () => {
        chosenAv = av.id;
        avGrid.querySelectorAll('.avatar-card').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
      avGrid.appendChild(b);
    });

    const resumeBtn = document.getElementById('btnResumeJourney');
    if (resumeBtn) resumeBtn.addEventListener('click', () => goStep(state.step && state.step !== 'welcome' ? state.step : (state.diagnostic.completed ? 'book' : 'diagnostic')));
    document.getElementById('btnStartJourney').addEventListener('click', () => {
      const nameVal = document.getElementById('inpName').value.trim();
      const errBox = document.getElementById('welcomeErr');
      if (nameVal.length < 2) {
        errBox.style.display = 'block';
        errBox.textContent = 'يرجى كتابة اسمك (حرفين على الأقل) لطباعة اسمك على دفتر المهندس والشهادة.';
        return;
      }
      state.student = { name: nameVal, section: chosenSec, avatar: chosenAv };
      state.startedAt = state.startedAt || new Date().toISOString();
      E.saveState(state);
      goStep('diagnostic');
    });
  }

  // ============ 2. الاختبار القبلي (8 أسئلة بلا تلميحات) ============
  function renderDiagnostic() {
    if (state.diagnostic.completed) {
      renderDiagnosticSummary();
      return;
    }
    const questions = DATA.diagnostic;
    let idx = state.diagnostic.answers.length;
    if (idx >= questions.length) {
      finalizeDiagnostic();
      return;
    }

    stage.innerHTML = `
      <div class="bp-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div><span class="kicker">DIAGNOSTIC · PRE-TEST</span><h2 style="margin:4px 0 0;color:#fff">الاختبار القبلي التشخيصي</h2></div>
          <div class="xp-pill">السؤال <span class="val">${idx + 1} / ${questions.length}</span></div>
        </div>
        <div id="diagSlot"></div>
      </div>
    `;

    renderQuestionWidget(document.getElementById('diagSlot'), questions[idx], {
      allowHints: false,
      requireConfidence: false,
      showFeedback: false,
      onAnswered: (res) => {
        const q = questions[idx];
        state.diagnostic.answers.push({
          id: q.id, concept: q.concept, ok: res.ok,
          userText: res.userText, correctText: res.correctText, seconds: res.seconds
        });
        E.saveState(state);
        if (state.diagnostic.answers.length >= questions.length) finalizeDiagnostic();
        else renderDiagnostic();
      }
    });
  }

  function finalizeDiagnostic() {
    const ans = state.diagnostic.answers;
    const score = ans.filter(a => a.ok).length;
    const total = ans.length || 8;
    const pct = Math.round((score / total) * 100);
    const byConcept = {};
    Object.keys(DATA.meta.concepts).forEach(c => {
      const list = ans.filter(a => a.concept === c);
      const cOk = list.filter(a => a.ok).length;
      byConcept[c] = list.length ? Math.round((cOk / list.length) * 100) : 100;
    });
    const weak = Object.keys(byConcept).filter(c => byConcept[c] < 50);
    const startLvl = E.computeStartLevel(pct);

    state.diagnostic = { ...state.diagnostic, completed: true, score, total, pct, byConcept, weakConcepts: weak, startLevel: startLvl };
    state.levels.startLevel = startLvl;
    state.levels.current = startLvl;
    if (!state.levels.pathHistory.length) state.levels.pathHistory.push({ level: startLvl, at: new Date().toISOString(), reason: 'diagnostic' });
    addXp(score * 15 + 20);
    E.saveState(state);
    sendResult('إتمام الاختبار القبلي', 'الاختبار القبلي', `diagnostic:${score}/${total}`,
      { startLevel: startLvl, weakConcepts: weak.map(c => DATA.meta.concepts[c]) });
    renderDiagnosticSummary();
  }

  function renderDiagnosticSummary() {
    const d = state.diagnostic;
    const rank = DATA.ranks.find(r => r.id === d.startLevel) || DATA.ranks[0];
    const weakNames = d.weakConcepts.map(c => DATA.meta.concepts[c]).join('، ') || 'لا توجد مفاهيم متعثرة';

    stage.innerHTML = `
      <div class="paper-card">
        <span class="screw tr"></span><span class="screw tl"></span><span class="screw br"></span><span class="screw bl"></span>
        <span class="kicker">DIAGNOSTIC RESULT</span>
        <h2>نتيجة الفحص القبلي</h2>
        <div class="cert-stats">
          <div class="cert-stat"><div>النتيجة</div><div class="v">${d.score} / ${d.total} (<span class="num">${d.pct}%</span>)</div></div>
          <div class="cert-stat"><div>مستوى البدء</div><div class="v" style="font-size:16px">${rank.title} (${rank.official})</div></div>
          <div class="cert-stat"><div>نقاط الخبرة</div><div class="v">${state.xp} XP</div></div>
        </div>
        <div class="callout ${d.weakConcepts.length ? 'hazard' : ''}">
          <strong>المفاهيم المطلوب التركيز عليها في دفتر المهندس:</strong>
          <p style="margin:6px 0 0">${weakNames}</p>
        </div>
        <button id="btnGoBook" type="button" class="btn btn-primary">فتح دفتر المهندس 3D ←</button>
      </div>
    `;
    document.getElementById('btnGoBook').addEventListener('click', () => goStep('book'));
  }

  // ============ 3. الكتاب التفاعلي 3D الجاهز (/book) ============
  let bookMsgHandler = null;
  function renderBook() {
    const focus = (state.diagnostic.weakConcepts || []).join(',');
    const nameParam = encodeURIComponent(state.student.name || 'المتعلّم');
    const src = `book/index.html?embed=1&name=${nameParam}&focus=${encodeURIComponent(focus)}`;

    stage.innerHTML = `
      <div class="book-shell">
        <div class="book-bar">
          <div>
            <strong style="color:#fff">دفتر المهندس التفاعلي 3D</strong>
            <span style="font-size:13px;color:var(--text-muted);margin-inline-start:10px">أكمل جميع الصفحات (14) لتفعيل زر الانتقال إلى مراحل البناء</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${IS_DEMO ? '<button id="btnDemoBookSkip" type="button" class="btn">تخطي (وضع العرض)</button>' : ''}
            <button id="btnProceedLevels" type="button" class="btn btn-primary" ${state.book.completed ? '' : 'disabled'}>
              ${state.book.completed ? 'إلى مراحل البناء ←' : 'أكمل صفحات الدفتر أولًا'}
            </button>
          </div>
        </div>
        <div class="book-frame-wrap">
          <iframe id="bookIframe" src="${src}" title="دفتر المهندس التفاعلي 3D" allowfullscreen></iframe>
        </div>
      </div>
    `;

    document.getElementById('btnProceedLevels').addEventListener('click', () => {
      if (state.book.completed || IS_DEMO) goStep('levels');
    });
    if (IS_DEMO) {
      document.getElementById('btnDemoBookSkip').addEventListener('click', () => {
        state.book.completed = true;
        E.saveState(state);
        goStep('levels');
      });
    }

    if (bookMsgHandler) window.removeEventListener('message', bookMsgHandler);
    bookMsgHandler = (e) => {
      const m = e.data;
      if (!m || m.source !== 'book') return;
      if (m.type === 'page-done') {
        state.book.pages[m.pageId] = true;
        state.book.time[m.pageId] = m.seconds || 0;
        state.book.wrong[m.pageId] = m.wrong || 0;
        if (m.response !== undefined) state.book.responses[m.pageId] = m.response;
        const meta = DATA.bookPagesMeta.find(p => p.id === m.pageId);
        if (meta && meta.part) addPart(meta.part);
        addXp(10);
        E.saveState(state);
      }
      if (m.type === 'complete') {
        state.book.completed = true;
        state.book.pages = m.pages || state.book.pages;
        state.book.time = m.time || state.book.time;
        state.book.wrong = m.wrong || state.book.wrong;
        state.book.responses = m.responses || state.book.responses;
        state.book.texts = m.texts || {};
        state.book.totalSeconds = m.totalSeconds || 0;
        addXp(50);
        E.saveState(state);
        sendResult('إتمام دفتر المهندس', 'دفتر المهندس 3D', 'book',
          { totalSeconds: state.book.totalSeconds, pagesDone: Object.keys(state.book.pages || {}).length });
        const btn = document.getElementById('btnProceedLevels');
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'إلى مراحل البناء ←';
        }
        showToast('اكتمل دفتر المهندس! يمكنك الآن دخول مراحل البناء');
        goStep('levels');
      }
    };
    window.addEventListener('message', bookMsgHandler);
  }

  // ============ 4. المستويات الأربعة التكيفية ============
  let levelSession = { level: 1, qIdx: 0, correct: 0, pendingRemedial: null, showReflection: false };

  function renderLevels() {
    const curLvl = state.levels.current || 1;
    if (levelSession.level !== curLvl) {
      levelSession = { level: curLvl, qIdx: 0, correct: 0, pendingRemedial: null, showReflection: false };
    }
    const rank = DATA.ranks.find(r => r.id === curLvl) || DATA.ranks[0];
    const qList = DATA.levels[String(curLvl)] || [];

    stage.innerHTML = `
      <div class="arena-grid">
        <div id="levelMainArea"></div>
        <aside class="assembly-dock">
          <h3>محطة التجميع</h3>
          <div class="num" style="font-size:12px;color:var(--text-muted)">${state.builtParts.length} / 8 قطع</div>
          ${DATA.robotSvg('', state.builtParts)}
          <div style="margin-top:8px;font-size:13px;color:var(--cy)">الرتبة: <strong>${rank.title}</strong></div>
          <div style="font-size:12px;color:var(--text-muted)">المستوى الرسمي: ${rank.official}</div>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center">
            ${DATA.badges.map(b => `<span title="${b.title}" style="opacity:${state.badges.includes(b.id) ? 1 : 0.25};font-size:18px">${b.icon}</span>`).join('')}
          </div>
        </aside>
      </div>
    `;

    const mainArea = document.getElementById('levelMainArea');

    // بطاقة علاجية بعد خطأين متتاليين في نفس المفهوم
    if (levelSession.pendingRemedial) {
      const rem = levelSession.pendingRemedial;
      if (rem.phase === 'card') {
        const cardData = DATA.remedialCards[rem.concept] || DATA.remedialCards.C1;
        mainArea.innerHTML = `
          <div class="paper-card">
            <span class="kicker">بطاقة علاجية · ${DATA.meta.concepts[rem.concept]}</span>
            <h2>${cardData.title}</h2>
            <p>${cardData.summary}</p>
            <div class="callout enrichment">
              <span class="callout-tag">إثراء</span>
              <p style="margin:4px 0 0">${cardData.enrichment}</p>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
              <button id="btnOpenBookRef" type="button" class="btn">📖 افتح صفحة ${cardData.page} في الدفتر</button>
              <button id="btnStartRemQ" type="button" class="btn btn-primary">أكملت المراجعة، أعطني سؤالًا بديلًا ←</button>
            </div>
          </div>
        `;
        document.getElementById('btnOpenBookRef').addEventListener('click', () => openBookPageModal(cardData.page));
        document.getElementById('btnStartRemQ').addEventListener('click', () => {
          rem.phase = 'question';
          renderLevels();
        });
        return;
      } else {
        const rq = DATA.remedialQuestions[rem.concept] || DATA.remedialQuestions.C1;
        renderQuestionWidget(mainArea, rq, {
          allowHints: true,
          requireConfidence: true,
          showFeedback: true,
          onAnswered: (res) => {
            if (res.ok) addXp(15);
            state.levels.consecutiveWrong[rem.concept] = 0;
            levelSession.pendingRemedial = null;
            E.saveState(state);
            renderLevels();
          }
        });
        return;
      }
    }

    // سجل المتعلم بعد إنهاء المستوى
    if (levelSession.showReflection) {
      const passed = levelSession.correct >= 5;
      const canGoMissions = passed && curLvl >= 3;
      mainArea.innerHTML = `
        <div class="paper-card">
          <span class="kicker">سجل المتعلم · نهاية المستوى ${curLvl}</span>
          <h2>${passed ? `أحسنت! أتممت مرحلة «${rank.title}»` : `تحتاج إلى مراجعة بسيطة في «${rank.title}»`}</h2>
          <p>النتيجة في هذا المستوى: <strong class="num">${levelSession.correct} / ${qList.length}</strong> (المطلوب للصعود: 5 من 6).</p>
          <div class="field">
            <label for="refLearned">ما الذي تعلّمته في هذه المرحلة؟</label>
            <textarea id="refLearned" class="input-box" rows="2" placeholder="اكتب جملة قصيرة..."></textarea>
          </div>
          <div class="field">
            <label for="refHard">ما الذي ما زال صعبًا وتودّ مراجعته؟</label>
            <textarea id="refHard" class="input-box" rows="2" placeholder="اختياري..."></textarea>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${!passed && curLvl > 1 && (state.levels.failStreak && state.levels.failStreak[curLvl] >= 2) ? `<button id="btnDemoteLvl" type="button" class="btn btn-primary">الرجوع للمستوى ${curLvl - 1} مع بطاقة علاجية ←</button>` : ''}
            ${!passed ? `<button id="btnRetryLvl" type="button" class="btn ${curLvl > 1 && state.levels.failStreak && state.levels.failStreak[curLvl] >= 2 ? '' : 'btn-primary'}">إعادة المحاولة في هذا المستوى</button>` : ''}
            ${passed && curLvl < 4 ? `<button id="btnNextLvl" type="button" class="btn btn-primary">الصعود للمستوى الأعلى ←</button>` : ''}
            ${canGoMissions ? `<button id="btnGoMissions" type="button" class="btn btn-ok">الانتقال إلى المهمات العملية ←</button>` : ''}
          </div>
        </div>
      `;

      const saveRef = () => {
        state.levels.reflections[curLvl] = {
          learned: document.getElementById('refLearned').value.trim(),
          hard: document.getElementById('refHard').value.trim()
        };
        E.saveState(state);
      };

      const demoteBtn = document.getElementById('btnDemoteLvl');
      if (demoteBtn) demoteBtn.addEventListener('click', () => {
        saveRef();
        const downLvl = curLvl - 1;
        const wrong = (state.levels.answers || []).filter(a => !a.ok);
        const weakest = wrong.length ? wrong[wrong.length - 1].concept : 'C1';
        state.levels.remedialShown.push({ concept: weakest, at: new Date().toISOString() });
        state.levels.current = downLvl;
        state.levels.failStreak[curLvl] = 0;
        state.levels.pathHistory.push({ level: downLvl, at: new Date().toISOString(), reason: 'demoted' });
        E.saveState(state);
        levelSession = { level: downLvl, qIdx: 0, correct: 0, pendingRemedial: { concept: weakest, phase: 'card' }, showReflection: false };
        updateHud();
        renderLevels();
      });
      const retryBtn = document.getElementById('btnRetryLvl');
      if (retryBtn) retryBtn.addEventListener('click', () => {
        saveRef();
        levelSession = { level: curLvl, qIdx: 0, correct: 0, pendingRemedial: null, showReflection: false };
        renderLevels();
      });

      const nextBtn = document.getElementById('btnNextLvl');
      if (nextBtn) nextBtn.addEventListener('click', () => {
        saveRef();
        const nextLvl = Math.min(4, curLvl + 1);
        state.levels.current = nextLvl;
        state.levels.pathHistory.push({ level: nextLvl, at: new Date().toISOString(), reason: 'promoted' });
        E.saveState(state);
        levelSession = { level: nextLvl, qIdx: 0, correct: 0, pendingRemedial: null, showReflection: false };
        updateHud();
        renderLevels();
      });

      const missionsBtn = document.getElementById('btnGoMissions');
      if (missionsBtn) missionsBtn.addEventListener('click', () => {
        saveRef();
        goStep('missions');
      });
      return;
    }

    if (levelSession.qIdx >= qList.length) {
      state.levels.failStreak = state.levels.failStreak || {};
      if (levelSession.correct < 5) state.levels.failStreak[curLvl] = (state.levels.failStreak[curLvl] || 0) + 1;
      else state.levels.failStreak[curLvl] = 0;
      if (levelSession.correct >= 5) {
        if (!state.levels.completedLevels.includes(curLvl)) state.levels.completedLevels.push(curLvl);
        addPart(rank.part);
        if (curLvl === 1) awardBadge('word_decoder');
        if (curLvl === 2) awardBadge('jazari_heir');
        if (curLvl === 3) { awardBadge('shakey_friend'); awardBadge('hazard_eng'); }
        if (curLvl === 4) awardBadge('ai_mind');
      }
      levelSession.showReflection = true;
      E.saveState(state);
      renderLevels();
      return;
    }

    const q = qList[levelSession.qIdx];
    const headerHtml = `
      <div class="bp-panel" style="padding:14px 18px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div><strong>المرحلة ${curLvl}: ${rank.title}</strong> <span style="color:var(--text-muted);font-size:13px">(${rank.desc})</span></div>
        <div class="xp-pill">سؤال <span class="val">${levelSession.qIdx + 1} / ${qList.length}</span></div>
      </div>
      <div id="lvlQSlot"></div>
    `;
    mainArea.innerHTML = headerHtml;

    renderQuestionWidget(document.getElementById('lvlQSlot'), q, {
      allowHints: true,
      requireConfidence: true,
      showFeedback: true,
      onAnswered: (res) => {
        state.levels.answers.push({
          id: q.id, level: curLvl, concept: q.concept, ok: res.ok,
          userText: res.userText, correctText: res.correctText,
          seconds: res.seconds, hintsUsed: res.hintsUsed, confidence: res.confidence
        });
        if (res.ok) {
          levelSession.correct++;
          state.levels.consecutiveWrong[q.concept] = 0;
          addXp(25);
        } else {
          const cw = (state.levels.consecutiveWrong[q.concept] || 0) + 1;
          state.levels.consecutiveWrong[q.concept] = cw;
          if (cw >= 2) {
            state.levels.remedialShown.push({ concept: q.concept, at: new Date().toISOString() });
            levelSession.pendingRemedial = { concept: q.concept, phase: 'card' };
          }
        }
        levelSession.qIdx++;
        E.saveState(state);
        renderLevels();
      }
    });
  }

  function openBookPageModal(pageNum) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:960px;width:96%;padding:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <strong>مرجع دفتر المهندس – صفحة <span class="num">${pageNum}</span></strong>
          <button type="button" class="btn" id="closeRefBook">إغلاق ✕</button>
        </div>
        <div style="height:68vh;border-radius:6px;overflow:hidden;border:1px solid #9BB6D8">
          <iframe id="refBookFrame" src="book/index.html?embed=1" style="width:100%;height:100%;border:0" title="مرجع الكتاب"></iframe>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const frame = backdrop.querySelector('#refBookFrame');
    frame.addEventListener('load', () => {
      try {
        if (frame.contentWindow && frame.contentWindow.BookAPI) {
          frame.contentWindow.BookAPI.goPage(pageNum);
        }
      } catch (e) { /* ignore */ }
    });
    backdrop.querySelector('#closeRefBook').addEventListener('click', () => backdrop.remove());
  }

  // ============ 5. المهمات العملية الثلاث ============
  function renderMissions() {
    if (!state.missions) state.missions = { completed: {}, xpAwarded: {} };
    if (!state.missions.completed) state.missions.completed = {};
    if (!state.missions.xpAwarded) state.missions.xpAwarded = {};
    window.ROBO_MISSIONS.render(stage, {
      isDemo: IS_DEMO,
      completed: state.missions.completed,
      completeMission: (id) => {
        const first = !state.missions.completed[id];
        state.missions.completed[id] = true;
        if (first && !state.missions.xpAwarded[id]) {
          state.missions.xpAwarded[id] = true;
          E.saveState(state);
          addXp(30);
          showToast('أنجزت مهمة عملية! +30 XP');
        } else {
          E.saveState(state);
          updateHud();
        }
        if (['assemble', 'shakey', 'hotspot'].every(k => state.missions.completed[k])) {
          sendResult('إتمام المهمات العملية الثلاث', 'المهمات العملية', 'missions', { missions: state.missions.completed });
        }
        return first;
      },
      goStep,
      toast: showToast,
      playTone: (type) => E.playTone(type, state.settings.sound)
    });
  }

  // ============ 6. اختبار الإتقان (10 أسئلة، 80%) ============
  let masterySession = { questions: [], qIdx: 0, answers: [] };

  function renderMastery() {
    if (state.mastery.completed) {
      goStep('certificate');
      return;
    }
    if (!masterySession.questions.length) {
      masterySession = { questions: E.shuffle(DATA.mastery), qIdx: 0, answers: [] };
    }
    const qList = masterySession.questions;
    if (masterySession.qIdx >= qList.length) {
      const score = masterySession.answers.filter(a => a.ok).length;
      const pct = Math.round((score / qList.length) * 100);
      state.mastery.attempts = (state.mastery.attempts || 0) + 1;
      state.mastery.lastPct = pct;
      state.mastery.bestPct = Math.max(state.mastery.bestPct || 0, pct);
      state.mastery.answers = masterySession.answers;
      const weak = [];
      Object.keys(DATA.meta.concepts).forEach(c => {
        const list = masterySession.answers.filter(a => a.concept === c);
        if (list.length && list.filter(a => a.ok).length / list.length < 0.5) weak.push(c);
      });
      state.mastery.weakConcepts = weak;

      if (pct >= 80) {
        state.mastery.completed = true;
        state.finishedAt = new Date().toISOString();
        state.certId = state.certId || E.generateCertId(state.student.name);
        DATA.robotPartsOrder.forEach(addPart);
        awardBadge('certified_eng');
        addXp(100);
        E.playTone('fanfare', state.settings.sound);
        E.saveState(state);
        sendResult('اجتياز اختبار الإتقان', 'اختبار الإتقان', `mastery:${state.mastery.attempts}:${pct}`,
          { score, total: qList.length, certId: state.certId, weakConcepts: weak.map(c => DATA.meta.concepts[c]) });
        goStep('certificate');
        return;
      }

      E.saveState(state);
      sendResult('محاولة اختبار إتقان لم تُجتز بعد', 'اختبار الإتقان', `mastery:${state.mastery.attempts}:${pct}`,
        { score, total: qList.length, weakConcepts: weak.map(c => DATA.meta.concepts[c]) });
      stage.innerHTML = `
        <div class="paper-card">
          <span class="kicker">MASTERY CHECK · ${pct}%</span>
          <h2>تحتاج إلى 80% لاجتياز اختبار الإتقان</h2>
          <p>حصلت على <strong class="num">${score} / ${qList.length} (${pct}%)</strong>. لا بأس! راجع المفاهيم التي تحتاج دعمًا ثم أعد المحاولة بأسئلة مخلوطة.</p>
          <div class="callout hazard">
            <strong>مفاهيم للمراجعة:</strong>
            <p style="margin:6px 0 0">${weak.map(c => DATA.meta.concepts[c]).join('، ') || 'مراجعة عامة للدرس'}</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${state.mastery.attempts >= 2 && state.levels.current > 1 ? `<button id="btnDemoteMastery" type="button" class="btn btn-primary">الرجوع للمستوى ${state.levels.current - 1} مع بطاقة علاجية ←</button>` : ''}
            <button id="btnRetryMastery" type="button" class="btn ${state.mastery.attempts >= 2 && state.levels.current > 1 ? '' : 'btn-primary'}">محاولة ثانية بأسئلة مخلوطة ←</button>
            <button id="btnBackLevels" type="button" class="btn">العودة لمراحل البناء</button>
          </div>
        </div>
      `;
      const demoteM = document.getElementById('btnDemoteMastery');
      if (demoteM) demoteM.addEventListener('click', () => {
        const downLvl = state.levels.current - 1;
        const weakest = weak[0] || 'C1';
        state.levels.remedialShown.push({ concept: weakest, at: new Date().toISOString() });
        state.levels.current = downLvl;
        state.levels.pathHistory.push({ level: downLvl, at: new Date().toISOString(), reason: 'demoted' });
        E.saveState(state);
        masterySession = { questions: [], qIdx: 0, answers: [] };
        levelSession = { level: downLvl, qIdx: 0, correct: 0, pendingRemedial: { concept: weakest, phase: 'card' }, showReflection: false };
        goStep('levels');
      });
      document.getElementById('btnRetryMastery').addEventListener('click', () => {
        masterySession = { questions: E.shuffle(DATA.mastery), qIdx: 0, answers: [] };
        renderMastery();
      });
      document.getElementById('btnBackLevels').addEventListener('click', () => goStep('levels'));
      return;
    }

    const q = qList[masterySession.qIdx];
    stage.innerHTML = `
      <div class="bp-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div><span class="kicker">FINAL MASTERY TEST · 80% REQUIRED</span><h2 style="margin:4px 0 0;color:#fff">اختبار الإتقان النهائي</h2></div>
          <div class="xp-pill">السؤال <span class="val">${masterySession.qIdx + 1} / ${qList.length}</span></div>
        </div>
        <div id="mastSlot"></div>
      </div>
    `;

    renderQuestionWidget(document.getElementById('mastSlot'), q, {
      allowHints: false,
      requireConfidence: false,
      showFeedback: false,
      onAnswered: (res) => {
        masterySession.answers.push({
          id: q.id, concept: q.concept, ok: res.ok,
          userText: res.userText, correctText: res.correctText, seconds: res.seconds
        });
        masterySession.qIdx++;
        renderMastery();
      }
    });
  }

  // ============ 6 & 7. الشهادة + رادار المفاهيم + رمز النتيجة ============
  function renderRadarSvg(preMap, postMap) {
    const keys = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
    const cx = 160, cy = 150, rMax = 100;
    const pt = (idx, pct) => {
      const ang = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
      const rad = (rMax * Math.max(10, pct)) / 100;
      return `${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`;
    };
    const polyPre = keys.map((k, i) => pt(i, preMap[k] ?? 0)).join(' ');
    const polyPost = keys.map((k, i) => pt(i, postMap[k] ?? 0)).join(' ');
    const rings = [25, 50, 75, 100].map(p => `<polygon points="${keys.map((_, i) => pt(i, p)).join(' ')}" fill="none" stroke="rgba(127,209,255,.25)" stroke-width="1"/>`).join('');
    const labels = keys.map((k, i) => {
      const ang = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      const lx = (cx + (rMax + 24) * Math.cos(ang)).toFixed(1);
      const ly = (cy + (rMax + 20) * Math.sin(ang)).toFixed(1);
      return `<text x="${lx}" y="${ly}" text-anchor="middle" fill="#EAF4FF" font-size="12" font-family="Changa,sans-serif">${k}</text>`;
    }).join('');
    return `<svg viewBox="0 0 320 300" style="max-width:320px;width:100%;display:block;margin:0 auto" role="img" aria-label="رادار المفاهيم الستة قبل وبعد">
      ${rings}
      <polygon points="${polyPre}" fill="rgba(255,210,63,.22)" stroke="#FFD23F" stroke-width="2"/>
      <polygon points="${polyPost}" fill="rgba(43,212,125,.28)" stroke="#2BD47D" stroke-width="2.5"/>
      ${labels}
    </svg>`;
  }

  function renderCertificateAndCode() {
    const preMap = state.diagnostic.byConcept || {};
    const postMap = {};
    Object.keys(DATA.meta.concepts).forEach(c => {
      const list = (state.mastery.answers || []).filter(a => a.concept === c);
      postMap[c] = list.length ? Math.round((list.filter(a => a.ok).length / list.length) * 100) : (state.mastery.bestPct || 80);
    });
    const codeStr = E.encodeResultCode(state);
    const today = new Date(state.finishedAt || Date.now()).toLocaleDateString('en-GB');
    const rank = currentRankObj();

    stage.innerHTML = `
      <div class="bp-panel no-print" style="margin-bottom:20px">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;align-items:center">
          <div style="text-align:center">
            <span class="kicker">ROBOT ACTIVATED</span>
            <h2 style="color:#fff;margin:6px 0">روبوتك يعمل بنجاح!</h2>
            <div style="max-width:160px;margin:0 auto">${DATA.robotSvg('run', DATA.robotPartsOrder)}</div>
            <p style="font-size:14px;color:var(--ok);margin:8px 0">الرتبة النهائية: <strong>${rank.title}</strong> · <span class="num">${state.xp} XP</span></p>
          </div>
          <div style="text-align:center">
            <h3 style="color:#fff;margin:0 0 6px">رادار المفاهيم الستة (قبل / بعد)</h3>
            ${renderRadarSvg(preMap, postMap)}
            <div style="display:flex;justify-content:center;gap:14px;font-size:12px;margin-top:4px">
              <span style="color:#FFD23F">■ القبلي</span>
              <span style="color:#2BD47D">■ البعدي (الإتقان)</span>
            </div>
          </div>
        </div>
      </div>

      <section class="cert-sheet" id="certSheet" aria-label="شهادة الإنجاز">
        <div class="cert-inner">
          <div style="font-family:var(--mono);font-size:12px;color:#1E5AA8">ENGINEER'S CERTIFICATION · ${state.certId || 'ROBO8-DEMO'}</div>
          <h1 style="margin:6px 0;color:#0E3B6E;font-size:30px">شهادة اعتماد هندسية – ورشة الروبوت</h1>
          <p style="margin:4px 0;font-size:15px">يُشهد بأن المهندس المتدرّب:</p>
          <div style="font-family:Changa,sans-serif;font-size:26px;font-weight:700;color:#FF8A1F;margin:4px 0">${state.student.name || 'المتعلّم'} <span style="font-size:16px;color:#1E5AA8">(${state.student.section})</span></div>
          <p style="margin:6px 0">قد أتمّ بنجاح رحلة التعلّم التكيفي لدرس <strong>«الرجل الآلي (الروبوت)»</strong> – الصف الثامن الأساسي</p>
          <div class="cert-stats">
            <div class="cert-stat"><div>الاختبار القبلي</div><div class="v">${state.diagnostic.pct}%</div></div>
            <div class="cert-stat"><div>اختبار الإتقان</div><div class="v">${state.mastery.bestPct}%</div></div>
            <div class="cert-stat"><div>نقاط الخبرة</div><div class="v">${state.xp} XP</div></div>
            <div class="cert-stat"><div>التاريخ</div><div class="v" style="font-size:15px">${today}</div></div>
          </div>
          <div class="cert-stamp">معتمد هندسيًا ✓</div>
          <div style="margin-top:16px;font-size:13px;color:#44556B">إعداد: أ. وسام أحمد أبو عمرة · إشراف: د. سليمان حرب</div>
        </div>
      </section>

      <div class="bp-panel no-print" style="margin-top:20px" id="codeSection">
        <span class="kicker">RESULT CODE · ROBO8</span>
        <h3 style="color:#fff;margin:6px 0">رمز النتيجة للمعلم</h3>
        <p style="font-size:14px;color:var(--text-muted)">انسخ هذا الرمز وأرسله إلى معلمك، أو حمّل ملف النتيجة <span class="num">.json</span>:</p>
        <textarea id="resultCodeBox" class="code-box" readonly aria-label="رمز النتيجة">${codeStr}</textarea>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button id="btnCopyCode" type="button" class="btn btn-primary">📋 نسخ رمز النتيجة</button>
          <button id="btnDownloadJson" type="button" class="btn">💾 تحميل ملف النتيجة (.json)</button>
          <button id="btnPrintCert" type="button" class="btn btn-ok">🖨 طباعة / حفظ الشهادة PDF (A4)</button>
        </div>
      </div>
    `;

    document.getElementById('btnCopyCode').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(codeStr);
        showToast('تم نسخ رمز النتيجة بنجاح!');
      } catch (e) {
        const box = document.getElementById('resultCodeBox');
        box.select();
        document.execCommand('copy');
        showToast('تم نسخ الرمز!');
      }
    });

    document.getElementById('btnDownloadJson').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ code: codeStr, student: state.student, certId: state.certId }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ROBO8_${(state.student.name || 'student').replace(/\s+/g, '_')}.json`;
      a.click();
    });

    document.getElementById('btnPrintCert').addEventListener('click', () => window.print());
  }

  function renderCurrentStep() {
    if (state.step === 'welcome') renderWelcome();
    else if (state.step === 'diagnostic') renderDiagnostic();
    else if (state.step === 'book') renderBook();
    else if (state.step === 'levels') renderLevels();
    else if (state.step === 'missions') renderMissions();
    else if (state.step === 'mastery') renderMastery();
    else renderCertificateAndCode();
  }

  applySettings();
  document.addEventListener('visibilitychange', () => { if (document.hidden) E.saveState(state); });
  window.addEventListener('beforeunload', () => E.saveState(state));
  initSettingsUI();
  initIntro();
  updateHud();
  renderCurrentStep();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();

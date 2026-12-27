/* ============ ورشة الروبوت – المحرك التكيفي ومحرك الأسئلة ============ */
(function () {
  const STORAGE_KEY = 'robo8.s';
  const CUSTOM_KEY = 'robo8.customData';

  const DEFAULT_STATE = () => ({
    version: 1,
    student: { name: '', section: '8A', avatar: 'av1' },
    step: 'welcome',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    device: window.innerWidth < 768 ? 'mobile' : 'desktop',
    xp: 0,
    badges: [],
    builtParts: [],
    diagnostic: {
      completed: false,
      score: 0,
      total: 8,
      pct: 0,
      byConcept: {},
      weakConcepts: [],
      startLevel: 1,
      answers: []
    },
    book: {
      completed: false,
      totalSeconds: 0,
      pages: {},
      time: {},
      wrong: {},
      responses: {},
      texts: {}
    },
    levels: {
      current: 1,
      startLevel: 1,
      completedLevels: [],
      pathHistory: [],
      answers: [],
      consecutiveWrong: {},
      remedialShown: [],
      reflections: {}
    },
    missions: {
      completed: {},
      xpAwarded: {}
    },
    mastery: {
      completed: false,
      attempts: 0,
      bestPct: 0,
      lastPct: 0,
      answers: [],
      weakConcepts: []
    },
    certId: '',
    sentResults: {},
    settings: {
      theme: 'light',
      font: 'md',
      spacing: false,
      contrast: false,
      motion: false,
      sound: false
    }
  });

  function loadDataBank() {
    try {
      const raw = localStorage.getItem(CUSTOM_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.diagnostic && parsed.levels && parsed.mastery) {
          return Object.assign({}, window.ROBO_DATA, parsed);
        }
      }
    } catch (e) { /* fallback to default */ }
    return window.ROBO_DATA;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_STATE();
      const parsed = JSON.parse(raw);
      const base = DEFAULT_STATE();
      return {
        ...base,
        ...parsed,
        student: { ...base.student, ...(parsed.student || {}) },
        diagnostic: { ...base.diagnostic, ...(parsed.diagnostic || {}) },
        book: { ...base.book, ...(parsed.book || {}) },
        levels: { ...base.levels, ...(parsed.levels || {}) },
        missions: {
          ...base.missions,
          ...(parsed.missions || {}),
          completed: { ...base.missions.completed, ...((parsed.missions || {}).completed || {}) },
          xpAwarded: { ...base.missions.xpAwarded, ...((parsed.missions || {}).xpAwarded || {}) }
        },
        mastery: { ...base.mastery, ...(parsed.mastery || {}) },
        sentResults: { ...(parsed.sentResults || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) }
      };
    } catch (e) {
      return DEFAULT_STATE();
    }
  }

  function saveState(state) {
    try {
      state.lastSavedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota errors */ }
  }

  function resetState(keepSettings) {
    const prev = loadState();
    const fresh = DEFAULT_STATE();
    if (keepSettings && prev.settings) fresh.settings = { ...prev.settings };
    saveState(fresh);
    return fresh;
  }

  // خلط المصفوفة (Fisher-Yates)
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // تطبيع النص العربي لأسئلة أكمل الفراغ
  function normalizeArabic(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '') // إزالة التشكيل
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[«»"'،,.!؟?\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // تجهيز سؤال للعرض (مع الخلط التلقائي للخيارات)
  function prepareQuestion(q) {
    const item = JSON.parse(JSON.stringify(q));
    if ((item.type === 'mcq' || item.type === 'scenario') && Array.isArray(item.options)) {
      if (!item.fixedOrder) {
        const mapped = item.options.map((text, idx) => ({ text, origIdx: idx }));
        const sh = shuffle(mapped);
        item._shuffledOptions = sh;
      } else {
        item._shuffledOptions = item.options.map((text, idx) => ({ text, origIdx: idx }));
      }
    } else if (item.type === 'multi' && Array.isArray(item.options)) {
      const mapped = item.options.map((text, idx) => ({ text, origIdx: idx }));
      item._shuffledOptions = item.fixedOrder ? mapped : shuffle(mapped);
    } else if (item.type === 'order' && Array.isArray(item.items)) {
      const mapped = item.items.map((text, idx) => ({ text, origIdx: idx }));
      let sh = shuffle(mapped);
      if (sh.length > 1 && sh.every((x, i) => x.origIdx === i)) {
        [sh[0], sh[1]] = [sh[1], sh[0]];
      }
      item._orderItems = sh;
    } else if (item.type === 'match' && Array.isArray(item.pairs)) {
      item._rightItems = item.pairs.map((p, idx) => ({ text: p[0], origIdx: idx }));
      item._leftItems = shuffle(item.pairs.map((p, idx) => ({ text: p[1], origIdx: idx })));
    } else if (item.type === 'classify' && Array.isArray(item.items)) {
      item._classifyItems = shuffle(item.items.map((it, idx) => ({ text: it[0], binIdx: it[1], origIdx: idx })));
    }
    return item;
  }

  // تقييم إجابة الطالب
  function evaluateAnswer(preparedQ, userAns) {
    const t = preparedQ.type;
    if (t === 'mcq' || t === 'scenario') {
      const isOk = Number(userAns) === Number(preparedQ.answer);
      const selectedText = preparedQ.options[Number(userAns)] || '';
      const correctText = preparedQ.options[Number(preparedQ.answer)] || '';
      return { ok: isOk, userText: selectedText, correctText };
    }
    if (t === 'tf') {
      const isOk = Boolean(userAns) === Boolean(preparedQ.answer);
      return { ok: isOk, userText: userAns ? 'صح' : 'خطأ', correctText: preparedQ.answer ? 'صح' : 'خطأ' };
    }
    if (t === 'multi') {
      const u = Array.isArray(userAns) ? userAns.slice().map(Number).sort((a, b) => a - b) : [];
      const a = (preparedQ.answer || []).slice().map(Number).sort((x, y) => x - y);
      const isOk = u.length === a.length && u.every((v, i) => v === a[i]);
      return {
        ok: isOk,
        userText: u.map(i => preparedQ.options[i]).join('، '),
        correctText: a.map(i => preparedQ.options[i]).join('، ')
      };
    }
    if (t === 'order') {
      const u = Array.isArray(userAns) ? userAns.map(Number) : [];
      const isOk = u.length === preparedQ.items.length && u.every((v, i) => v === i);
      return {
        ok: isOk,
        userText: u.map(i => preparedQ.items[i]).join(' ← '),
        correctText: preparedQ.items.join(' ← ')
      };
    }
    if (t === 'match') {
      // userAns: object mapping rightIdx -> leftOrigIdx
      const map = userAns || {};
      const total = preparedQ.pairs.length;
      const allDone = Object.keys(map).length === total;
      const isOk = allDone && preparedQ.pairs.every((_, i) => Number(map[i]) === i);
      return {
        ok: isOk,
        userText: preparedQ.pairs.map((p, i) => `${p[0]} ↔ ${map[i] !== undefined ? preparedQ.pairs[map[i]][1] : '؟'}`).join(' | '),
        correctText: preparedQ.pairs.map(p => `${p[0]} ↔ ${p[1]}`).join(' | ')
      };
    }
    if (t === 'fill') {
      const normUser = normalizeArabic(userAns);
      const accepted = Array.isArray(preparedQ.answer) ? preparedQ.answer : [preparedQ.answer];
      const isOk = normUser.length > 0 && accepted.some(ans => normalizeArabic(ans) === normUser);
      return {
        ok: isOk,
        userText: String(userAns || ''),
        correctText: accepted[0] || ''
      };
    }
    if (t === 'classify') {
      // userAns: object mapping origIdx -> chosenBinIdx
      const map = userAns || {};
      const total = preparedQ.items.length;
      const allDone = Object.keys(map).length === total;
      const isOk = allDone && preparedQ.items.every((it, idx) => Number(map[idx]) === Number(it[1]));
      return {
        ok: isOk,
        userText: allDone ? 'تم التصنيف' : 'تصنيف غير مكتمل',
        correctText: preparedQ.items.map(it => `${it[0]} (${preparedQ.bins[it[1]]})`).join('، ')
      };
    }
    return { ok: false, userText: '', correctText: '' };
  }

  // تحديد مستوى البدء حسب نتيجة القبلي
  function computeStartLevel(pct) {
    if (pct < 40) return 1;
    if (pct < 65) return 2;
    if (pct < 85) return 3;
    return 4;
  }

  // توليد رقم شهادة فريد
  function generateCertId(name) {
    const clean = (name || 'ENG').replace(/\s+/g, '').slice(0, 3).toUpperCase() || 'ENG';
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ROBO8-${new Date().getFullYear()}-${clean}-${rand}`;
  }

  // ضغط رمز النتيجة ببادئة ROBO8.
  function encodeResultCode(state) {
    const payload = {
      v: 1,
      s: state.student,
      st: state.startedAt,
      ft: state.finishedAt || new Date().toISOString(),
      dv: state.device,
      xp: state.xp,
      bd: state.badges,
      bp: state.builtParts,
      dg: state.diagnostic,
      bk: state.book,
      lv: {
        start: state.levels.startLevel,
        end: state.levels.current,
        done: state.levels.completedLevels,
        path: state.levels.pathHistory,
        rem: state.levels.remedialShown,
        ref: state.levels.reflections,
        ans: state.levels.answers
      },
      mi: state.missions || { completed: {}, xpAwarded: {} },
      ms: state.mastery,
      cid: state.certId
    };
    const json = JSON.stringify(payload);
    if (window.LZString) {
      return 'ROBO8.' + window.LZString.compressToEncodedURIComponent(json);
    }
    return 'ROBO8.' + btoa(unescape(encodeURIComponent(json)));
  }

  // فك ضغط رمز النتيجة
  function decodeResultCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('ROBO8.')) throw new Error('الرمز لا يبدأ بالبادئة ROBO8.');
    const body = trimmed.slice(6);
    let json = '';
    if (window.LZString) {
      json = window.LZString.decompressFromEncodedURIComponent(body);
    }
    if (!json) {
      json = decodeURIComponent(escape(atob(body)));
    }
    const parsed = JSON.parse(json);
    if (!parsed || !parsed.s || !parsed.dg) throw new Error('بنية الرمز غير صالحة.');
    return parsed;
  }

  // مؤثرات صوتية خفيفة مولّدة بالكود (مغلقة افتراضيًا)
  let audioCtx = null;
  function playTone(type, enabled) {
    if (!enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (type === 'ok') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.09);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.26);
      } else if (type === 'bad') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.setValueAtTime(160, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.23);
      } else if (type === 'fanfare') {
        osc.type = 'triangle';
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.1));
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now); osc.stop(now + 0.56);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.09);
      }
    } catch (e) { /* ignore audio errors */ }
  }

  window.ROBO_ENGINE = {
    STORAGE_KEY,
    CUSTOM_KEY,
    loadDataBank,
    loadState,
    saveState,
    resetState,
    shuffle,
    normalizeArabic,
    prepareQuestion,
    evaluateAnswer,
    computeStartLevel,
    generateCertId,
    encodeResultCode,
    decodeResultCode,
    playTone
  };
})();

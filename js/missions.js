/* ============ ورشة الروبوت – المهمات العملية الثلاث ============ */
(function () {
  'use strict';

  var MISSIONS = [
    { id: 'assemble', icon: '🧩', title: 'تجميع الروبوت', desc: 'ركّب القطع الأساسية الأربع في أماكنها الصحيحة.' },
    { id: 'shakey', icon: '🤖', title: 'برمجة شاكي بالكتل', desc: 'ابنِ برنامجًا يحرّك شاكي ويدفع المكعب إلى الهدف.' },
    { id: 'hotspot', icon: '🎯', title: 'اضغط على الجزء الصحيح', desc: 'حدّد أجزاء الروبوت المسؤولة عن الرؤية والقرار والحركة.' }
  ];

  var selectedMission = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m];
    });
  }

  /* ================= منطق لغز شاكي (قابل للاختبار) =================
     الشبكة 5×4، الإحداثيات: x من اليسار، y من الأعلى.
     البداية: شاكي (0,2) متجه شرقًا، المكعب (2,2)، العائق (3,2)، الهدف (4,0).
     حلّ موثّق: يمين، تقدّم، يسار، تقدّم، تقدّم، يسار، ادفع، ادفع،
               يسار، تقدّم، يمين، تقدّم، يمين، ادفع، ادفع. */
  var SHAKEY = {
    cols: 5,
    rows: 4,
    start: { x: 0, y: 2, dir: 1 }, /* 0 شمال، 1 شرق، 2 جنوب، 3 غرب */
    cube: { x: 2, y: 2 },
    obstacle: { x: 3, y: 2 },
    goal: { x: 4, y: 0 }
  };
  var DIRS = [
    { dx: 0, dy: -1, name: 'الشمال', arrow: '↑' },
    { dx: 1, dy: 0, name: 'الشرق', arrow: '→' },
    { dx: 0, dy: 1, name: 'الجنوب', arrow: '↓' },
    { dx: -1, dy: 0, name: 'الغرب', arrow: '←' }
  ];
  var COMMANDS = {
    forward: { label: 'تقدّم', icon: '⬆' },
    left: { label: 'التفت يسارًا', icon: '↩' },
    right: { label: 'التفت يمينًا', icon: '↪' },
    push: { label: 'ادفع المكعب', icon: '✋' }
  };

  function shakeyInitial() {
    return {
      x: SHAKEY.start.x, y: SHAKEY.start.y, dir: SHAKEY.start.dir,
      cubeX: SHAKEY.cube.x, cubeY: SHAKEY.cube.y,
      message: 'شاكي جاهز في نقطة البداية ومتجه شرقًا.', cmdIndex: -1
    };
  }

  function simulateShakey(program) {
    var cur = shakeyInitial();
    var steps = [Object.assign({}, cur)];
    var error = null;
    var goalReached = false;

    for (var i = 0; i < program.length; i++) {
      var cmd = program[i];
      var next = Object.assign({}, cur, { cmdIndex: i });
      var d = DIRS[cur.dir];

      if (cmd === 'left' || cmd === 'right') {
        next.dir = cmd === 'left' ? (cur.dir + 3) % 4 : (cur.dir + 1) % 4;
        next.message = 'التفت شاكي نحو ' + DIRS[next.dir].name + '.';
      } else if (cmd === 'forward') {
        var nx = cur.x + d.dx, ny = cur.y + d.dy;
        if (nx < 0 || ny < 0 || nx >= SHAKEY.cols || ny >= SHAKEY.rows) {
          error = { index: i, message: 'اصطدام! أمام شاكي جدار الورشة، لا يستطيع التقدّم نحو ' + d.name + '.' };
          break;
        }
        if (nx === SHAKEY.obstacle.x && ny === SHAKEY.obstacle.y) {
          error = { index: i, message: 'اصطدام! العائق يسدّ الطريق أمام شاكي. التفّ حوله من جهة أخرى.' };
          break;
        }
        if (nx === cur.cubeX && ny === cur.cubeY) {
          error = { index: i, message: 'المكعب أمام شاكي مباشرة؛ أمر «تقدّم» لا يحرّكه. استخدم «ادفع المكعب».' };
          break;
        }
        next.x = nx; next.y = ny;
        next.message = 'تقدّم شاكي خطوة نحو ' + d.name + '.';
      } else if (cmd === 'push') {
        var cx = cur.x + d.dx, cy = cur.y + d.dy;
        if (cx !== cur.cubeX || cy !== cur.cubeY) {
          error = { index: i, message: 'لا يوجد مكعب أمام شاكي ليدفعه؛ قف خلف المكعب في اتجاه الدفع أولًا.' };
          break;
        }
        var bx = cx + d.dx, by = cy + d.dy;
        if (bx < 0 || by < 0 || bx >= SHAKEY.cols || by >= SHAKEY.rows) {
          error = { index: i, message: 'لا يمكن دفع المكعب نحو ' + d.name + '؛ خلفه جدار الورشة.' };
          break;
        }
        if (bx === SHAKEY.obstacle.x && by === SHAKEY.obstacle.y) {
          error = { index: i, message: 'لا يمكن دفع المكعب نحو ' + d.name + '؛ العائق خلفه مباشرة. غيّر اتجاه الدفع.' };
          break;
        }
        next.x = cx; next.y = cy; next.cubeX = bx; next.cubeY = by;
        next.message = 'دفع شاكي المكعب خطوة نحو ' + d.name + '.';
      } else {
        error = { index: i, message: 'أمر غير معروف في البرنامج.' };
        break;
      }

      cur = next;
      steps.push(Object.assign({}, cur));
      if (cur.cubeX === SHAKEY.goal.x && cur.cubeY === SHAKEY.goal.y) {
        goalReached = true;
        cur.message = 'وصل المكعب إلى الهدف! أحسنت أيها المهندس.';
        steps[steps.length - 1].message = cur.message;
        break;
      }
    }
    return { steps: steps, error: error, goalReached: goalReached, final: cur };
  }

  /* ================= هيكل المحطة ================= */
  function render(container, ctx) {
    var doneCount = function () {
      return MISSIONS.filter(function (m) { return ctx.completed[m.id]; }).length;
    };
    if (!selectedMission || !MISSIONS.some(function (m) { return m.id === selectedMission; })) {
      var firstOpen = MISSIONS.find(function (m) { return !ctx.completed[m.id]; });
      selectedMission = firstOpen ? firstOpen.id : 'assemble';
    }

    container.innerHTML =
      '<div class="bp-panel missions-shell">' +
        '<div class="missions-head">' +
          '<div><span class="kicker">PRACTICAL MISSIONS · HANDS-ON</span>' +
          '<h2 style="margin:4px 0 0;color:#fff">المهمات العملية</h2>' +
          '<p class="missions-sub">ثلاث مهمات تطبيقية قبل اختبار الإتقان. كل مهمة تُكملها أول مرة تمنحك <strong>30 XP</strong>، ويمكنك إعادة لعبها دون نقاط مكررة.</p></div>' +
          '<div class="xp-pill">أنجزت <span class="val" id="missionsProgress">' + doneCount() + ' / 3</span></div>' +
        '</div>' +
        '<div class="mission-cards" role="tablist" aria-label="اختر مهمة عملية">' +
          MISSIONS.map(function (m) {
            return '<button type="button" role="tab" class="mission-card" data-mission="' + m.id + '" aria-selected="false">' +
              '<span class="mission-icon" aria-hidden="true">' + m.icon + '</span>' +
              '<span class="mission-card-title">' + esc(m.title) + '</span>' +
              '<span class="mission-card-desc">' + esc(m.desc) + '</span>' +
              '<span class="mission-card-state" data-state-for="' + m.id + '"></span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div id="missionArea" class="mission-area"></div>' +
        '<div class="missions-nav">' +
          '<button type="button" class="btn btn-outline" id="btnMissionsBack">عودة لمراحل البناء</button>' +
          '<button type="button" class="btn btn-ok" id="btnMissionsMastery"></button>' +
        '</div>' +
      '</div>';

    var area = container.querySelector('#missionArea');
    var masteryBtn = container.querySelector('#btnMissionsMastery');

    function refreshChrome() {
      var n = doneCount();
      container.querySelector('#missionsProgress').textContent = n + ' / 3';
      container.querySelectorAll('.mission-card').forEach(function (b) {
        var id = b.getAttribute('data-mission');
        var done = !!ctx.completed[id];
        b.classList.toggle('active', id === selectedMission);
        b.classList.toggle('done', done);
        b.setAttribute('aria-selected', id === selectedMission ? 'true' : 'false');
        b.querySelector('[data-state-for]').textContent = done ? '✓ مكتملة — العب مجددًا' : 'ابدأ المهمة';
      });
      var canGo = n >= 3 || ctx.isDemo;
      masteryBtn.disabled = !canGo;
      masteryBtn.textContent = n >= 3
        ? 'الانتقال إلى اختبار الإتقان ←'
        : (ctx.isDemo ? 'إلى اختبار الإتقان (وضع العرض) ←' : 'أكمل المهمات الثلاث أولًا (' + n + '/3)');
    }

    var missionCtx = {
      playTone: ctx.playTone,
      toast: ctx.toast,
      complete: function (id) {
        var first = ctx.completeMission(id);
        refreshChrome();
        return first;
      }
    };

    function openMission(id) {
      selectedMission = id;
      refreshChrome();
      if (id === 'assemble') renderAssemble(area, missionCtx);
      else if (id === 'shakey') renderShakey(area, missionCtx);
      else renderHotspot(area, missionCtx);
    }

    container.querySelectorAll('.mission-card').forEach(function (b) {
      b.addEventListener('click', function () { openMission(b.getAttribute('data-mission')); });
    });
    container.querySelector('#btnMissionsBack').addEventListener('click', function () { ctx.goStep('levels'); });
    masteryBtn.addEventListener('click', function () {
      if (doneCount() >= 3 || ctx.isDemo) ctx.goStep('mastery');
    });

    openMission(selectedMission);
  }

  function feedbackHtml() {
    return '<div class="mission-feedback" aria-live="polite"></div>';
  }
  function setFeedback(root, text, kind) {
    var fb = root.querySelector('.mission-feedback');
    if (!fb) return;
    fb.className = 'mission-feedback show ' + (kind || '');
    fb.textContent = text;
  }

  /* ================= المهمة 1: تجميع الروبوت ================= */
  var PARTS = [
    { id: 'sensors', icon: '👁', name: 'مجسات وكاميرا', hint: 'هي عيون الروبوت؛ مكانها حيث يرى ما حوله.', done: 'أحسنت! المجسات والكاميرا في الرأس تلتقط العوائق والمعلومات من البيئة.' },
    { id: 'controller', icon: '🧠', name: 'وحدة التحكم', hint: 'هي عقل الروبوت الذي يعالج المعلومات ويتخذ القرار.', done: 'صحيح! وحدة التحكم في الجسم تستقبل إشارات المجسات وتصدر الأوامر.' },
    { id: 'motor', icon: '⚙', name: 'محرك وعجلات', hint: 'هي المسؤولة عن الحركة والتنقل من مكان لآخر.', done: 'ممتاز! المحرك والعجلات في القاعدة يحرّكان الروبوت.' },
    { id: 'power', icon: '🔋', name: 'مصدر طاقة', hint: 'بدونه لا تعمل أي قطعة؛ يُحمل عادة في جسم الروبوت أو ظهره.', done: 'تمام! مصدر الطاقة في الجسم يغذّي المجسات ووحدة التحكم والمحرك.' },
    { id: 'speaker', icon: '🔊', name: 'مكبر صوت ترفيهي', distractor: true },
    { id: 'lamp', icon: '💡', name: 'مصباح زينة', distractor: true }
  ];
  var SLOTS = [
    { id: 'sensors', label: 'رأس الروبوت', cls: 'slot-sensors' },
    { id: 'controller', label: 'صدر الروبوت', cls: 'slot-controller' },
    { id: 'power', label: 'جانب الجسم (الظهر)', cls: 'slot-power' },
    { id: 'motor', label: 'قاعدة الروبوت', cls: 'slot-motor' }
  ];

  function renderAssemble(area, ctx) {
    var placed = {};
    var selectedPart = null;

    area.innerHTML =
      '<div class="mission-head"><h3>🧩 تجميع الروبوت</h3>' +
      '<p>اسحب كل قطعة إلى مكانها على مخطط الروبوت، أو اضغط على القطعة ثم اضغط على المكان. انتبه: قطعتان من القطع المعروضة ليستا من القطع الأساسية الأربع.</p></div>' +
      '<div class="assemble-grid">' +
        '<div class="robot-diagram" aria-label="مخطط روبوت بأربعة أماكن تركيب">' +
          '<svg class="robot-outline" viewBox="0 0 200 260" aria-hidden="true">' +
            '<line x1="100" y1="8" x2="100" y2="30"/><circle cx="100" cy="8" r="5"/>' +
            '<rect x="62" y="30" width="76" height="48" rx="8"/>' +
            '<rect x="52" y="82" width="96" height="92" rx="8"/>' +
            '<rect x="30" y="92" width="18" height="64" rx="7"/><rect x="152" y="92" width="18" height="64" rx="7"/>' +
            '<rect x="42" y="178" width="116" height="34" rx="8"/>' +
            '<circle cx="66" cy="230" r="17"/><circle cx="134" cy="230" r="17"/><circle cx="100" cy="234" r="13"/>' +
          '</svg>' +
          SLOTS.map(function (s) {
            return '<button type="button" class="mission-slot ' + s.cls + '" data-slot="' + s.id + '" aria-label="مكان تركيب: ' + esc(s.label) + '">' +
              '<span class="slot-label">' + esc(s.label) + '</span></button>';
          }).join('') +
        '</div>' +
        '<div class="parts-side">' +
          '<h4>صندوق القطع</h4>' +
          '<div class="parts-tray">' +
            PARTS.map(function (p) {
              return '<button type="button" class="part-chip" draggable="true" data-part="' + p.id + '" aria-pressed="false">' +
                '<span aria-hidden="true">' + p.icon + '</span> ' + esc(p.name) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="mission-progress-line">رُكّبت <strong class="num" id="assembleCount">0 / 4</strong> قطع أساسية</div>' +
          feedbackHtml() +
          '<button type="button" class="btn" id="btnAssembleReset">↺ إعادة المهمة</button>' +
        '</div>' +
      '</div>';

    function partById(id) { return PARTS.find(function (p) { return p.id === id; }); }
    function slotById(id) { return SLOTS.find(function (s) { return s.id === id; }); }

    function selectPart(id) {
      selectedPart = selectedPart === id ? null : id;
      area.querySelectorAll('.part-chip').forEach(function (b) {
        var on = b.getAttribute('data-part') === selectedPart;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function attempt(partId, slotId) {
      if (!partId || placed[slotId]) return;
      var part = partById(partId), slot = slotById(slotId);
      if (part.distractor) {
        ctx.playTone('bad');
        setFeedback(area, '«' + part.name + '» قطعة إضافية لطيفة، لكنها ليست من القطع الأساسية الأربع التي يحتاجها الروبوت ليعمل. جرّب قطعة أخرى.', 'bad');
        return;
      }
      if (partId !== slotId) {
        ctx.playTone('bad');
        setFeedback(area, '«' + part.name + '» لا تُركّب في ' + slot.label + '. تلميح: ' + part.hint, 'bad');
        return;
      }
      placed[slotId] = true;
      selectedPart = null;
      var slotEl = area.querySelector('[data-slot="' + slotId + '"]');
      slotEl.classList.add('filled');
      slotEl.disabled = true;
      slotEl.innerHTML = '<span class="slot-icon" aria-hidden="true">' + part.icon + '</span><span class="slot-label">' + esc(part.name) + ' ✓</span>';
      var chip = area.querySelector('[data-part="' + partId + '"]');
      chip.disabled = true;
      chip.classList.remove('selected');
      chip.classList.add('used');
      var n = Object.keys(placed).length;
      area.querySelector('#assembleCount').textContent = n + ' / 4';
      ctx.playTone('ok');
      if (n >= 4) {
        var first = ctx.complete('assemble');
        setFeedback(area, '🎉 اكتمل تجميع الروبوت! مجسات ترى، ووحدة تحكم تقرر، ومحرك يحرّك، ومصدر طاقة يغذّي الكل.' +
          (first ? ' حصلت على +30 XP.' : ' (إعادة لعب — لا نقاط إضافية)'), 'ok');
      } else {
        setFeedback(area, part.done + ' بقي ' + (4 - n) + ' من القطع.', 'ok');
      }
    }

    area.querySelectorAll('.part-chip').forEach(function (b) {
      b.addEventListener('click', function () { if (!b.disabled) selectPart(b.getAttribute('data-part')); });
      b.addEventListener('dragstart', function (e) {
        selectedPart = b.getAttribute('data-part');
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/plain', selectedPart);
          e.dataTransfer.effectAllowed = 'move';
        }
      });
    });
    area.querySelectorAll('.mission-slot').forEach(function (s) {
      s.addEventListener('click', function () {
        if (!selectedPart) {
          setFeedback(area, 'اختر قطعة من صندوق القطع أولًا، ثم اضغط على مكان تركيبها.', '');
          return;
        }
        attempt(selectedPart, s.getAttribute('data-slot'));
      });
      s.addEventListener('dragover', function (e) { e.preventDefault(); s.classList.add('hot'); });
      s.addEventListener('dragleave', function () { s.classList.remove('hot'); });
      s.addEventListener('drop', function (e) {
        e.preventDefault();
        s.classList.remove('hot');
        var id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || selectedPart;
        attempt(id, s.getAttribute('data-slot'));
      });
    });
    area.querySelector('#btnAssembleReset').addEventListener('click', function () { renderAssemble(area, ctx); });
  }

  /* ================= المهمة 2: برمجة شاكي ================= */
  function renderShakey(area, ctx) {
    var program = [];
    var running = false;
    var snapshot = shakeyInitial();
    var timers = [];

    area.innerHTML =
      '<div class="mission-head"><h3>🤖 برمجة شاكي بالكتل</h3>' +
      '<p>ساعد شاكي على دفع المكعب 📦 إلى الهدف ⭐. العائق 🧱 يسدّ الطريق المباشر، ففكّر في مسار يلتفّ حوله. أضف الأوامر ثم اضغط «تشغيل البرنامج».</p></div>' +
      '<div class="shakey-grid-wrap">' +
        '<div class="shakey-board" dir="ltr" role="img" aria-label="شبكة ورشة شاكي: خمسة أعمدة وأربعة صفوف، فيها شاكي ومكعب وهدف وعائق"></div>' +
        '<div class="shakey-side">' +
          '<h4>كتل الأوامر</h4>' +
          '<div class="cmd-palette">' +
            Object.keys(COMMANDS).map(function (id) {
              return '<button type="button" class="cmd-btn" data-cmd="' + id + '"><span aria-hidden="true">' + COMMANDS[id].icon + '</span> ' + COMMANDS[id].label + '</button>';
            }).join('') +
          '</div>' +
          '<h4>برنامجك <span class="num" id="shakeyCount">(0 أمر)</span></h4>' +
          '<ol class="program-list" id="shakeyProgram"></ol>' +
          '<div class="mission-actions">' +
            '<button type="button" class="btn btn-primary" id="btnShakeyRun">▶ تشغيل البرنامج</button>' +
            '<button type="button" class="btn" id="btnShakeyUndo">حذف آخر أمر</button>' +
            '<button type="button" class="btn" id="btnShakeyClear">مسح البرنامج</button>' +
            '<button type="button" class="btn" id="btnShakeyReset">↺ إعادة شاكي للبداية</button>' +
          '</div>' +
          '<button type="button" class="btn btn-outline shakey-hint-btn" id="btnShakeyHint">💡 تلميح من ترس</button>' +
          '<div class="shakey-hint hidden" id="shakeyHint">العائق يمنع دفع المكعب شرقًا مباشرة. جرّب أن تقف أسفل المكعب وتدفعه شمالًا أولًا، ثم التفّ وادفعه شرقًا نحو الهدف.</div>' +
          feedbackHtml() +
        '</div>' +
      '</div>';

    var board = area.querySelector('.shakey-board');
    var programEl = area.querySelector('#shakeyProgram');

    function drawBoard() {
      var html = '';
      for (var y = 0; y < SHAKEY.rows; y++) {
        for (var x = 0; x < SHAKEY.cols; x++) {
          var cell = '';
          var cls = 'shakey-cell';
          if (x === SHAKEY.goal.x && y === SHAKEY.goal.y) { cell = '<span class="cell-goal" aria-hidden="true">⭐</span>'; cls += ' goal'; }
          if (x === SHAKEY.obstacle.x && y === SHAKEY.obstacle.y) { cell = '<span aria-hidden="true">🧱</span>'; cls += ' obstacle'; }
          if (x === snapshot.cubeX && y === snapshot.cubeY) cell = '<span aria-hidden="true">📦</span>';
          if (x === snapshot.x && y === snapshot.y) {
            cell = '<span class="cell-robot" aria-hidden="true">🤖<i>' + DIRS[snapshot.dir].arrow + '</i></span>';
            cls += ' robot';
          }
          html += '<div class="' + cls + '">' + cell + '</div>';
        }
      }
      board.innerHTML = html;
    }

    function drawProgram(activeIdx) {
      area.querySelector('#shakeyCount').textContent = '(' + program.length + ' أمر)';
      if (!program.length) {
        programEl.innerHTML = '<li class="program-empty">لا أوامر بعد — اضغط على كتل الأوامر لبناء برنامجك.</li>';
        return;
      }
      programEl.innerHTML = program.map(function (id, i) {
        return '<li class="program-chip' + (i === activeIdx ? ' active' : '') + '"><span class="num">' + (i + 1) + '</span> ' +
          COMMANDS[id].icon + ' ' + COMMANDS[id].label + '</li>';
      }).join('');
    }

    function setControlsEnabled(on) {
      area.querySelectorAll('.cmd-btn, #btnShakeyRun, #btnShakeyUndo, #btnShakeyClear').forEach(function (b) { b.disabled = !on; });
    }

    function stopTimers() { timers.forEach(clearTimeout); timers = []; }

    area.querySelectorAll('.cmd-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (running) return;
        if (program.length >= 24) { ctx.toast('برنامجك طويل بما يكفي؛ شغّله أو احذف بعض الأوامر'); return; }
        program.push(b.getAttribute('data-cmd'));
        ctx.playTone('click');
        drawProgram(-1);
      });
    });
    area.querySelector('#btnShakeyUndo').addEventListener('click', function () {
      if (running) return;
      program.pop();
      drawProgram(-1);
    });
    area.querySelector('#btnShakeyClear').addEventListener('click', function () {
      if (running) return;
      program = [];
      drawProgram(-1);
      setFeedback(area, 'مُسح البرنامج. ابنِ برنامجًا جديدًا من كتل الأوامر.', '');
    });
    area.querySelector('#btnShakeyReset').addEventListener('click', function () {
      stopTimers();
      running = false;
      setControlsEnabled(true);
      snapshot = shakeyInitial();
      drawBoard();
      drawProgram(-1);
      setFeedback(area, 'عاد شاكي والمكعب إلى البداية. برنامجك محفوظ؛ عدّله أو شغّله مجددًا.', '');
    });
    area.querySelector('#btnShakeyHint').addEventListener('click', function () {
      area.querySelector('#shakeyHint').classList.toggle('hidden');
    });

    area.querySelector('#btnShakeyRun').addEventListener('click', function () {
      if (running) return;
      if (!program.length) {
        setFeedback(area, 'برنامجك فارغ؛ أضف أوامر من الكتل أولًا.', 'bad');
        return;
      }
      running = true;
      setControlsEnabled(false);
      var result = simulateShakey(program);
      var stepMs = 560;

      result.steps.forEach(function (snap, i) {
        timers.push(setTimeout(function () {
          if (!board.isConnected) return;
          snapshot = snap;
          drawBoard();
          drawProgram(snap.cmdIndex);
          if (snap.cmdIndex >= 0) setFeedback(area, snap.message, '');
          ctx.playTone('click');
        }, i * stepMs));
      });

      var endDelay = result.steps.length * stepMs + 120;
      timers.push(setTimeout(function () {
        if (!board.isConnected) return;
        running = false;
        setControlsEnabled(true);
        drawProgram(result.error ? result.error.index : -1);
        if (result.error) {
          ctx.playTone('bad');
          setFeedback(area, '⚠ توقف البرنامج عند الأمر رقم ' + (result.error.index + 1) + ': ' + result.error.message +
            ' عدّل برنامجك، ثم اضغط «إعادة شاكي للبداية» وشغّله مجددًا.', 'bad');
        } else if (result.goalReached) {
          ctx.playTone('ok');
          var first = ctx.complete('shakey');
          setFeedback(area, '🎉 وصل المكعب إلى الهدف! برمجت شاكي ليتخذ سلسلة قرارات صحيحة رغم العائق.' +
            (first ? ' حصلت على +30 XP.' : ' (إعادة لعب — لا نقاط إضافية)'), 'ok');
        } else {
          ctx.playTone('bad');
          setFeedback(area, 'انتهى البرنامج دون اصطدام، لكن المكعب لم يصل إلى الهدف بعد. أضف أوامر أو عدّل المسار، وأعد شاكي للبداية قبل التشغيل مجددًا.', 'bad');
        }
      }, endDelay));
    });

    drawBoard();
    drawProgram(-1);
  }

  /* ================= المهمة 3: اضغط على الجزء الصحيح ================= */
  var HOT_PARTS = [
    { id: 'antenna', icon: '📡', name: 'الهوائي', cls: 'hot-antenna' },
    { id: 'sensors', icon: '👁', name: 'المجسات والكاميرا', cls: 'hot-sensors' },
    { id: 'controller', icon: '🧠', name: 'وحدة التحكم', cls: 'hot-controller' },
    { id: 'power', icon: '🔋', name: 'مصدر الطاقة', cls: 'hot-power' },
    { id: 'arm', icon: '🦾', name: 'الذراع', cls: 'hot-arm' },
    { id: 'motor', icon: '⚙', name: 'المحرك والعجلات', cls: 'hot-motor' }
  ];
  var HOT_ROUNDS = [
    {
      target: 'sensors',
      q: 'أيّ جزء مسؤول عن رؤية العوائق واكتشاف ما حول الروبوت؟',
      ok: 'صحيح! المجسات والكاميرا هي عيون الروبوت؛ تجمع المعلومات من البيئة.',
      hint: 'فكّر في الجزء الذي «يرى» ويلتقط المعلومات، ويقع عادة في رأس الروبوت.'
    },
    {
      target: 'controller',
      q: 'أيّ جزء يعالج المعلومات ويتخذ القرار بما سيفعله الروبوت؟',
      ok: 'أحسنت! وحدة التحكم هي عقل الروبوت؛ تستقبل إشارات المجسات وتصدر الأوامر.',
      hint: 'إنه «عقل» الروبوت الذي يفكّر ويقرر قبل أن يتحرك أي جزء.'
    },
    {
      target: 'motor',
      q: 'أيّ جزء مسؤول عن حركة الروبوت وتنقّله من مكان إلى آخر؟',
      ok: 'ممتاز! المحرك والعجلات ينفّذان أوامر وحدة التحكم ويحرّكان الروبوت.',
      hint: 'ابحث عن الجزء في قاعدة الروبوت الذي يدور ويدفعه للأمام.'
    }
  ];

  function renderHotspot(area, ctx) {
    var round = 0;
    var locked = false;
    var timer = null;

    area.innerHTML =
      '<div class="mission-head"><h3>🎯 اضغط على الجزء الصحيح</h3>' +
      '<p>ثلاث جولات: اقرأ السؤال ثم اضغط على جزء الروبوت المسؤول عن تلك الوظيفة.</p></div>' +
      '<div class="hotspot-grid">' +
        '<div class="robot-diagram hotspot-diagram" aria-label="مخطط روبوت بأجزاء قابلة للنقر">' +
          '<svg class="robot-outline" viewBox="0 0 200 260" aria-hidden="true">' +
            '<line x1="100" y1="8" x2="100" y2="30"/><circle cx="100" cy="8" r="5"/>' +
            '<rect x="62" y="30" width="76" height="48" rx="8"/>' +
            '<rect x="52" y="82" width="96" height="92" rx="8"/>' +
            '<rect x="30" y="92" width="18" height="64" rx="7"/><rect x="152" y="92" width="18" height="64" rx="7"/>' +
            '<rect x="42" y="178" width="116" height="34" rx="8"/>' +
            '<circle cx="66" cy="230" r="17"/><circle cx="134" cy="230" r="17"/><circle cx="100" cy="234" r="13"/>' +
          '</svg>' +
          HOT_PARTS.map(function (p) {
            return '<button type="button" class="hot-part ' + p.cls + '" data-hot="' + p.id + '" aria-label="' + esc(p.name) + '">' +
              '<span aria-hidden="true">' + p.icon + '</span><span>' + esc(p.name) + '</span></button>';
          }).join('') +
        '</div>' +
        '<div class="parts-side">' +
          '<div class="mission-progress-line">الجولة <strong class="num" id="hotRound">1 / 3</strong></div>' +
          '<div class="hot-dots" aria-hidden="true"><i class="on"></i><i></i><i></i></div>' +
          '<p class="hot-question" id="hotQuestion"></p>' +
          feedbackHtml() +
          '<button type="button" class="btn" id="btnHotReset">↺ إعادة المهمة</button>' +
        '</div>' +
      '</div>';

    function showRound() {
      locked = false;
      area.querySelector('#hotRound').textContent = Math.min(round + 1, 3) + ' / 3';
      area.querySelectorAll('.hot-dots i').forEach(function (d, i) {
        d.className = i < round ? 'done' : (i === round ? 'on' : '');
      });
      area.querySelectorAll('.hot-part').forEach(function (b) { b.classList.remove('correct', 'wrong'); });
      if (round < HOT_ROUNDS.length) {
        area.querySelector('#hotQuestion').textContent = HOT_ROUNDS[round].q;
      }
    }

    area.querySelectorAll('.hot-part').forEach(function (b) {
      b.addEventListener('click', function () {
        if (locked || round >= HOT_ROUNDS.length) return;
        var r = HOT_ROUNDS[round];
        if (b.getAttribute('data-hot') === r.target) {
          locked = true;
          b.classList.add('correct');
          ctx.playTone('ok');
          round++;
          if (round >= HOT_ROUNDS.length) {
            area.querySelectorAll('.hot-dots i').forEach(function (d) { d.className = 'done'; });
            area.querySelector('#hotQuestion').textContent = 'أتممت الجولات الثلاث!';
            var first = ctx.complete('hotspot');
            setFeedback(area, '🎉 ' + r.ok + ' عرفت أجزاء الرؤية والقرار والحركة في الروبوت.' +
              (first ? ' حصلت على +30 XP.' : ' (إعادة لعب — لا نقاط إضافية)'), 'ok');
          } else {
            setFeedback(area, r.ok, 'ok');
            var qEl = area.querySelector('#hotQuestion');
            timer = setTimeout(function () { if (qEl.isConnected) showRound(); }, 1100);
          }
        } else {
          ctx.playTone('bad');
          b.classList.add('wrong');
          setFeedback(area, 'ليس هذا الجزء. ' + r.hint, 'bad');
          setTimeout(function () { b.classList.remove('wrong'); }, 700);
        }
      });
    });
    area.querySelector('#btnHotReset').addEventListener('click', function () {
      if (timer) clearTimeout(timer);
      renderHotspot(area, ctx);
    });

    showRound();
  }

  var api = {
    MISSIONS: MISSIONS,
    SHAKEY: SHAKEY,
    COMMANDS: COMMANDS,
    simulateShakey: simulateShakey,
    render: render
  };

  if (typeof window !== 'undefined') window.ROBO_MISSIONS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();

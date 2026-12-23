(function () {
  const PU = window.PU;
  const esc = PU.ui.esc, ic = PU.icons, money = PU.fmtMoney;

  const QUOTES = [
    'Один маленький шаг сегодня лучше идеального плана завтра.',
    'Ты сильнее, чем думаешь. Начни с пяти минут.',
    'Герой — это тот, кто пробует ещё раз.',
    'Сначала привычка, потом результат.',
    'Сегодня достаточно сделать чуть больше, чем вчера.',
    'Дисциплина — это забота о себе будущей.',
    'Плюс ультра — это про тебя. Вперёд!'
  ];

  function html() {
    const s = PU.state;
    const today = PU.d.today();
    const hour = new Date().getHours();
    const hi = hour < 5 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
    const name = s.profile.name ? s.profile.name : 'герой';
    const dayOfYear = Math.max(0, PU.d.diff(PU.d.today().slice(0, 4) + '-01-01', today));
    const quote = QUOTES[dayOfYear % QUOTES.length];

    /* ---- today's data ---- */
    const classes = PU.study.todayClasses(today);
    const pt = s.planner.tasks.filter(function (t) { return t.date === today; })
      .sort(function (a, b) { return (a.time || '99:99').localeCompare(b.time || '99:99') || a.title.localeCompare(b.title, 'ru'); });
    const ch = PU.chores.todays(today);
    const habits = s.planner.habits;
    const hwDue = s.study.homework.filter(function (h) { return !h.done && h.due && h.due <= today; })
      .sort(function (a, b) { return a.due.localeCompare(b.due); });

    const ptDone = pt.filter(function (t) { return t.done; }).length;
    const chDone = ch.filter(function (x) { return PU.chores.isDone(x.task.id, today); }).length;
    const habDone = habits.filter(function (h) { return h.log.indexOf(today) !== -1; }).length;
    const total = pt.length + ch.length + habits.length;
    const done = ptDone + chDone + habDone;
    const heroPct = total ? Math.round(done / total * 100) : 0;

    /* ---- hero ---- */
    const hero =
      '<section class="hero"><div class="hero-inner">' +
        '<span class="hero-badge">PLUS ULTRA // HERO NOTEBOOK</span>' +
        '<h1 class="hero-title">' + esc(hi) + ', ' + esc(name) + '!</h1>' +
        '<p class="hero-sub">' + esc(quote) + '</p>' +
        '<div class="hero-progress"><span>' + (total ? 'Сегодня: ' + done + ' из ' + total + ' дел' : 'План на сегодня пока пуст') + '</span>' +
          '<div class="bar"><i style="width:' + heroPct + '%"></i></div></div>' +
      '</div></section>';

    /* ---- quick actions ---- */
    const quick =
      '<div class="quick-row">' +
        '<button type="button" class="quick" data-act="budget:add-tx" data-type="expense">' + ic('arrowUp', 18) + 'Расход</button>' +
        '<button type="button" class="quick" data-act="budget:add-tx" data-type="income">' + ic('arrowDown', 18) + 'Доход</button>' +
        '<button type="button" class="quick" data-act="planner:task-new" data-date="' + today + '">' + ic('plus', 18) + 'Дело</button>' +
        '<button type="button" class="quick" data-act="notes:new">' + ic('notebook', 18) + 'Заметка</button>' +
      '</div>';

    /* ---- money strip ---- */
    const mk = today.slice(0, 7);
    const c = PU.budget.calc(mk);
    const spentPct = c.base > 0 ? c.expense / c.base * 100 : 0;
    const mBarCls = c.base > 0 && spentPct >= 100 ? 'is-over' : spentPct >= 80 ? 'is-warn' : '';
    const moneyCard =
      '<button type="button" class="card" style="display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer" data-act="go-sub" data-tab="money" data-key="moneySub" data-val="budget">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Деньги · ' + esc(PU.d.monthName(mk)) + '</div>' +
          '<span class="link-btn">Открыть ' + ic('chevronRight', 13) + '</span></div>' +
        '<div class="flex between center gap10">' +
          '<div><div class="tiny muted strong" style="text-transform:uppercase;letter-spacing:.05em">' + (c.planIncome > 0 ? 'остаток от плана' : 'свободно') + '</div>' +
            '<div class="food-num" style="font-size:21px;color:' + (c.available < 0 ? 'var(--pink-600)' : 'var(--green-800)') + '">' + money(c.available) + '</div></div>' +
          '<div style="text-align:right"><div class="tiny muted strong" style="text-transform:uppercase;letter-spacing:.05em">в день</div>' +
            '<div class="food-num">' + (c.safe != null ? money(Math.max(0, c.safe)) : '—') + '</div></div>' +
        '</div>' +
        (c.base > 0 ? '<div class="mt8">' + PU.ui.bar(spentPct, mBarCls) + '</div>' : '') +
        '<div class="hint mt4">' + (c.base > 0
          ? 'Потрачено ' + money(c.expense) + ' из ' + money(c.base) + ' · осталось ' + c.daysLeft + ' ' + PU.d.plural(c.daysLeft, ['день', 'дня', 'дней']) + ' в месяце'
          : 'Добавь доход или план дохода — покажу, сколько можно тратить в день.') + '</div>' +
      '</button>';

    /* ---- stats ---- */
    const fb = PU.nutrition.foodBudget();
    const fcat = PU.nutrition.foodCat();
    const foodSpent = fcat ? (c.byCat[fcat.id] || 0) : 0;
    const foodLeft = fb - foodSpent;

    const nextExam = s.study.exams.filter(function (e) { return !e.done && e.date >= today; })
      .sort(function (a, b) { return (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')); })[0];
    let examVal, examLbl = 'Ближайший зачёт', examSub;
    if (nextExam) {
      const dd = PU.d.diff(today, nextExam.date);
      examVal = dd === 0 ? 'сегодня' : dd === 1 ? 'завтра' : 'через ' + dd + ' ' + PU.d.plural(dd, ['день', 'дня', 'дней']);
      examLbl = 'Ближайший ' + (nextExam.kind === 'экзамен' ? 'экзамен' : 'зачёт');
      examSub = (PU.study.subjectName(nextExam.subjectId) || 'Предмет') + (nextExam.time ? ' · ' + nextExam.time : '');
    } else {
      examVal = classes.length ? classes.length + ' ' + PU.d.plural(classes.length, ['пара', 'пары', 'пар']) : 'свободно';
      examLbl = 'Учёба сегодня';
      examSub = classes.length ? 'первая в ' + classes[0].start : 'пар в расписании нет';
    }

    const nextChore = ch.find(function (x) { return !PU.chores.isDone(x.task.id, today); });
    const stats =
      '<div class="stat-grid">' +
        '<button type="button" class="stat" data-act="go-sub" data-tab="money" data-key="moneySub" data-val="nutrition">' +
          '<span class="stat-ico">' + ic('leaf', 15) + '</span><span class="stat-lbl">Питание</span>' +
          '<span class="stat-val">' + (fb > 0 ? money(foodLeft) : '—') + '</span>' +
          '<span class="stat-sub">' + (fb > 0 ? 'осталось из ' + money(fb) + ' на месяц' : 'укажи бюджет на питание') + '</span></button>' +
        '<button type="button" class="stat is-pink" data-act="go-sub" data-tab="planner" data-key="plannerSub" data-val="planner">' +
          '<span class="stat-ico">' + ic('target', 15) + '</span><span class="stat-lbl">Привычки</span>' +
          '<span class="stat-val">' + habDone + ' из ' + habits.length + '</span>' +
          '<span class="stat-sub">' + (habits.length ? 'отмечено на сегодня' : 'добавь чтение и язык') + '</span></button>' +
        '<button type="button" class="stat is-pink" data-act="go-sub" data-tab="study" data-key="studySub" data-val="session">' +
          '<span class="stat-ico">' + ic('cap', 15) + '</span><span class="stat-lbl">' + esc(examLbl) + '</span>' +
          '<span class="stat-val">' + esc(examVal) + '</span><span class="stat-sub">' + esc(examSub) + '</span></button>' +
        '<button type="button" class="stat" data-act="nav" data-tab="care">' +
          '<span class="stat-ico">' + ic('broom', 15) + '</span><span class="stat-lbl">Быт</span>' +
          '<span class="stat-val">' + chDone + ' из ' + ch.length + '</span>' +
          '<span class="stat-sub">' + (nextChore ? 'дальше: ' + esc(nextChore.task.title) : (ch.length ? 'на сегодня всё сделано' : 'задач на сегодня нет')) + '</span></button>' +
      '</div>';

    /* ---- today plan ---- */
    const blocks = [];
    if (classes.length) {
      blocks.push('<div class="group-lbl">Пары</div>' + classes.map(function (cl) {
        const sub = PU.study.subjectById(cl.subjectId);
        return '<div class="row">' +
          '<span class="time-chip">' + esc(cl.start || '—') + '</span>' +
          '<div class="row-main"><div class="row-title">' + esc(sub ? sub.name : 'Предмет удалён') + '</div>' +
            '<div class="row-sub">' + esc(cl.kind || 'занятие') + (cl.room ? ' · ' + esc(cl.room) : '') + (cl.end ? ' · до ' + esc(cl.end) : '') + '</div></div>' +
          '<span class="dot" style="--c:' + esc(sub ? sub.color : '#5d766c') + '"></span>' +
        '</div>';
      }).join(''));
    }
    if (pt.length) {
      blocks.push('<div class="group-lbl">Дела на день</div>' + pt.map(function (t) {
        return '<div class="row' + (t.done ? ' is-done' : '') + '">' +
          '<button type="button" class="check' + (t.done ? ' is-on' : '') + '" data-act="planner:toggle-task" data-id="' + esc(t.id) + '" aria-label="Выполнено">' + (t.done ? ic('check', 14) : '') + '</button>' +
          '<span class="time-chip' + (t.time ? '' : ' none') + '">' + (t.time ? esc(t.time) : '—') + '</span>' +
          '<div class="row-main"><div class="row-title">' + esc(t.title) + '</div></div>' +
        '</div>';
      }).join(''));
    }
    if (ch.length) {
      blocks.push('<div class="group-lbl">По дому</div>' + ch.map(function (x) {
        const t = x.task, isDone = PU.chores.isDone(t.id, today);
        const area = PU.AREAS[t.area] || PU.AREAS.other;
        return '<div class="row' + (isDone ? ' is-done' : '') + '">' +
          '<button type="button" class="check' + (isDone ? ' is-on' : '') + '" data-act="care:toggle" data-task="' + esc(t.id) + '" data-date="' + today + '" aria-label="Отметить">' + (isDone ? ic('check', 14) : '') + '</button>' +
          '<div class="row-main"><div class="row-title">' + esc(t.title) + '</div>' +
            '<div class="row-sub">' + ic(area.icon, 11) + ' ' + esc(area.label) + (t.time ? ' · ' + esc(t.time) : '') + '</div></div>' +
          '<span class="assignee ' + PU.chores.assigneeClass(x.kind) + '">' + esc(PU.chores.assigneeLabel(x.kind)) + '</span>' +
        '</div>';
      }).join(''));
    }
    if (habits.length) {
      blocks.push('<div class="group-lbl">Привычки</div>' + habits.map(function (h) {
        const isDone = h.log.indexOf(today) !== -1;
        return '<div class="row' + (isDone ? ' is-done' : '') + '">' +
          '<button type="button" class="check is-pink' + (isDone ? ' is-on' : '') + '" data-act="planner:habit-toggle" data-id="' + esc(h.id) + '" data-date="' + today + '" aria-label="Отметить привычку">' + (isDone ? ic('check', 14) : '') + '</button>' +
          '<div class="row-main"><div class="row-title">' + esc(h.title) + '</div>' +
            '<div class="row-sub">' + (h.minutes ? h.minutes + ' мин · ' : '') + (isDone ? 'выполнено сегодня' : 'ещё не отмечено') + '</div></div>' +
        '</div>';
      }).join(''));
    }
    if (hwDue.length) {
      blocks.push('<div class="group-lbl">Сдать</div>' + hwDue.map(function (h) {
        const overdue = h.due < today;
        return '<div class="row">' +
          '<button type="button" class="check" data-act="study:hw-toggle" data-id="' + esc(h.id) + '" aria-label="Выполнено"></button>' +
          '<div class="row-main"><div class="row-title">' + esc(h.text) + '</div>' +
            '<div class="row-sub">' + esc(PU.study.subjectName(h.subjectId) || 'Предмет') + ' · сдать ' + esc(PU.d.fmtDayMonth(h.due)) + '</div></div>' +
          '<span class="pill ' + (overdue ? 'pink' : 'amber') + '">' + (overdue ? 'просрочено' : 'сегодня') + '</span>' +
        '</div>';
      }).join(''));
    }

    const todayCard =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>План на сегодня</div>' +
          '<span class="pill soft">' + esc(PU.d.fmtDayMonth(today)) + '</span></div>' +
        (blocks.length ? blocks.join('') : PU.ui.empty('sun', 'На сегодня ничего не запланировано', 'Начни с одного дела: добавить расход, отметить привычку или записать задачу.', true)) +
        (blocks.length ? '<div class="quick-row" style="margin-top:10px">' +
          '<button type="button" class="quick" data-act="go-sub" data-tab="planner" data-key="plannerSub" data-val="planner">' + ic('notebook', 17) + 'Планер</button>' +
          '<button type="button" class="quick" data-act="go-sub" data-tab="study" data-key="studySub" data-val="classes">' + ic('calendar', 17) + 'Пары</button>' +
          '<button type="button" class="quick" data-act="go-sub" data-tab="planner" data-key="plannerSub" data-val="calendar">' + ic('calendar', 17) + 'Календарь</button>' +
          '<button type="button" class="quick" data-act="nav" data-tab="care">' + ic('broom', 17) + 'Быт</button>' +
        '</div>' : '') +
      '</div>';

    /* ---- upcoming ---- */
    const up = PU.calendar.upcoming(14).slice(0, 5);
    const upcomingCard = up.length ?
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Ближайшие 2 недели</div></div>' +
        '<div class="rows">' + up.map(function (u) {
          const isExam = u.type === 'exam';
          return '<button type="button" class="tx" data-act="go-sub" data-tab="' + (isExam ? 'study' : 'planner') + '" data-key="' + (isExam ? 'studySub' : 'plannerSub') + '" data-val="' + (isExam ? 'session' : 'calendar') + '">' +
            '<span class="date-badge ' + (isExam ? 'amber' : 'pink') + '"><b>' + Number(u.date.slice(8, 10)) + '</b><small>' + PU.d.MONTHS_SHORT[Number(u.date.slice(5, 7)) - 1] + '</small></span>' +
            '<span class="row-main"><span class="row-title" style="display:block">' + esc(u.title) + '</span>' +
              '<span class="row-sub" style="display:block">' + esc(u.sub) + (u.time ? ' · ' + esc(u.time) : '') + ' · ' + esc(PU.d.relDay(u.date)) + '</span></span>' +
            '<span class="pill ' + (isExam ? 'pink' : 'soft') + '">' + (isExam ? 'сессия' : 'событие') + '</span></button>';
        }).join('') + '</div>' +
      '</div>' : '';

    /* ---- quick links ---- */
    const links =
      '<div class="quick-row">' +
        '<button type="button" class="quick" data-act="go-sub" data-tab="money" data-key="moneySub" data-val="nutrition">' + ic('leaf', 18) + 'Питание</button>' +
        '<button type="button" class="quick" data-act="go-sub" data-tab="planner" data-key="plannerSub" data-val="calendar">' + ic('calendar', 18) + 'Календарь</button>' +
        '<button type="button" class="quick" data-act="go-sub" data-tab="planner" data-key="plannerSub" data-val="notes">' + ic('notebook', 18) + 'Заметки</button>' +
        '<button type="button" class="quick" data-act="go-sub" data-tab="planner" data-key="plannerSub" data-val="lists">' + ic('list', 18) + 'Списки</button>' +
      '</div>';

    return hero + quick + moneyCard + stats + todayCard + upcomingCard + links;
  }

  PU.dashboard = { html: html };
})();

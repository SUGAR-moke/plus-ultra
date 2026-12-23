(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  function subjectById(id) { return st().study.subjects.find(function (s) { return s.id === id; }); }
  function subjectName(id) { const s = subjectById(id); return s ? s.name : ''; }
  function todayClasses(date) {
    const wd = PU.d.wd(date);
    return st().study.classes.filter(function (c) { return Number(c.day) === wd; })
      .sort(function (a, b) { return (a.start || '').localeCompare(b.start || ''); });
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function kindCls(kind) {
    if (kind === 'экзамен') return 'pink';
    if (kind === 'диф. зачёт') return 'amber';
    return '';
  }

  /* ================= SUBJECTS ================= */
  function subjectsHtml() {
    const subs = st().study.subjects;
    const list = subs.length ? subs.map(function (s) {
      const examPill = s.examType && s.examType !== 'не указано'
        ? '<span class="pill ' + (/экзамен/.test(s.examType) ? 'pink' : '') + '">' + esc(s.examType) + '</span>'
        : '<span class="pill soft">тип не указан</span>';
      return '<button type="button" class="subj" data-act="study:subj-edit" data-id="' + esc(s.id) + '" style="--c:' + esc(s.color || '#10a374') + '">' +
        '<span class="subj-bar"></span>' +
        '<span class="subj-main">' +
          '<span class="subj-name" style="display:block">' + esc(s.name) + '</span>' +
          '<span class="subj-teacher" style="display:block">' + (s.teacher ? esc(s.teacher) : 'преподаватель не указан') + '</span>' +
          '<span class="subj-top">' + examPill + '</span>' +
          (s.requirements ? '<span class="subj-req" style="display:-webkit-box">' + esc(s.requirements) + '</span>' : '') +
        '</span>' +
      '</button>';
    }).join('') : PU.ui.empty('cap', 'Предметов пока нет', 'Добавь дисциплины — и указывай преподавателей, требования и даты экзаменов.');

    return '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Мои дисциплины</div>' +
        '<button class="link-btn" type="button" data-act="study:subj-new">' + ic('plus', 13) + ' Предмет</button></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' + list + '</div>' +
      (subs.length ? '<div class="hint tc">Нажми на предмет, чтобы указать преподавателя, тип зачёта и требования к сессии.</div>' : '');
  }

  function openSubjectSheet(subject) {
    const edit = !!subject;
    const cur = subject || { name: '', teacher: '', examType: 'не указано', color: PU.PALETTE[st().study.subjects.length % PU.PALETTE.length], requirements: '' };
    const typeOpts = PU.EXAM_TYPES.map(function (t) {
      return '<option value="' + esc(t) + '"' + (cur.examType === t ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
    const colors = PU.PALETTE.map(function (col) {
      return '<label class="choice sw"><input type="radio" name="color" value="' + col + '"' + (cur.color === col ? ' checked' : '') + '><span style="--c:' + col + '"></span></label>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="sb-name">Дисциплина</label><input class="input" id="sb-name" name="name" maxlength="70" placeholder="Например, Математический анализ" value="' + esc(cur.name) + '"></div>' +
      '<div class="field"><label for="sb-teacher">Преподаватель</label><input class="input" id="sb-teacher" name="teacher" maxlength="70" placeholder="Имя, отчество, фамилия" value="' + esc(cur.teacher) + '"></div>' +
      '<div class="field"><label for="sb-type">Форма контроля</label><select class="input" id="sb-type" name="examType">' + typeOpts + '</select></div>' +
      '<div class="field"><span class="field-label">Цвет</span><div class="choices">' + colors + '</div></div>' +
      '<div class="field"><label for="sb-req">Требования к зачёту / экзамену</label><textarea class="input" id="sb-req" name="requirements" rows="4" placeholder="Что нужно сдать, какие темы знать, допуск…">' + esc(cur.requirements) + '</textarea></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="study:subj-del" data-id="' + esc(subject.id) + '">' + ic('trash', 16) + ' Удалить предмет</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Предмет' : 'Новый предмет',
      kicker: 'Учёба',
      html: htmlStr,
      onSubmit: function (data) {
        const name = (data.name || '').trim();
        if (!name) { PU.ui.toast('Введи название дисциплины'); return false; }
        const obj = {
          name: name, teacher: (data.teacher || '').trim(), examType: data.examType || 'не указано',
          color: data.color || PU.PALETTE[0], requirements: (data.requirements || '').trim()
        };
        if (edit) { Object.assign(subject, obj); }
        else { obj.id = PU.uid('s'); st().study.subjects.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Предмет обновлён' : 'Предмет добавлен', 'green');
      }
    });
  }

  /* ================= CLASSES ================= */
  function classesHtml() {
    const all = st().study.classes;
    if (!all.length) {
      return '<div class="card">' + PU.ui.empty('calendar', 'Расписание пустое', 'Добавь пары: предмет, день, время и аудиторию. На главной они появятся в блоке «Сегодня».', true) +
        '<button type="button" class="btn btn-primary btn-block" data-act="study:class-new">' + ic('plus', 16) + ' Добавить занятие</button></div>';
    }
    const todayWd = PU.d.wd(PU.d.today());
    const groups = [];
    for (let day = 1; day <= 7; day++) {
      const list = all.filter(function (c) { return Number(c.day) === day; }).sort(function (a, b) { return (a.start || '').localeCompare(b.start || ''); });
      if (!list.length) continue;
      const rows = list.map(function (c) {
        const sub = subjectById(c.subjectId);
        const color = sub ? sub.color : '#5d766c';
        return '<button type="button" class="class-row" data-act="study:class-edit" data-id="' + esc(c.id) + '">' +
          '<span class="class-time">' + esc(c.start || '—') + (c.end ? '<small>' + esc(c.end) + '</small>' : '') + '</span>' +
          '<span class="class-dot" style="--c:' + esc(color) + '"></span>' +
          '<span class="row-main"><span class="row-title" style="display:block">' + esc(sub ? sub.name : 'Предмет удалён') + '</span>' +
            '<span class="row-sub" style="display:block">' + esc(c.kind || 'занятие') + (c.room ? ' · ' + esc(c.room) : '') + '</span></span>' +
        '</button>';
      }).join('');
      groups.push('<div class="day-group"><div class="day-group-title">' + cap(PU.d.WD_FULL[day - 1]) + (day === todayWd ? ' · <span style="color:var(--pink-600)">сегодня</span>' : '') + '</div>' + rows + '</div>');
    }
    return '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Расписание пар</div>' +
        '<button class="link-btn" type="button" data-act="study:class-new">' + ic('plus', 13) + ' Занятие</button></div>' +
      '<div class="card">' + groups.join('') + '</div>' +
      '<div class="hint tc">Нажми на пару, чтобы изменить время, аудиторию или вид занятия.</div>';
  }

  function openClassSheet(cls, day) {
    const subs = st().study.subjects;
    if (!subs.length) { PU.ui.toast('Сначала добавь предмет во вкладке «Предметы»'); return; }
    const edit = !!cls;
    const cur = cls || { subjectId: subs[0].id, day: day || PU.d.wd(PU.d.today()), start: '09:00', end: '10:30', room: '', kind: 'лекция' };
    const subOpts = subs.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (cur.subjectId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');
    const dayOpts = PU.d.WD_FULL.map(function (w, i) {
      return '<option value="' + (i + 1) + '"' + (Number(cur.day) === i + 1 ? ' selected' : '') + '>' + cap(w) + '</option>';
    }).join('');
    const kindOpts = PU.CLASS_KINDS.map(function (k) {
      return '<option value="' + esc(k) + '"' + (cur.kind === k ? ' selected' : '') + '>' + esc(cap(k)) + '</option>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="cl-sub">Предмет</label><select class="input" id="cl-sub" name="subjectId">' + subOpts + '</select></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="cl-day">День недели</label><select class="input" id="cl-day" name="day">' + dayOpts + '</select></div>' +
        '<div class="field"><label for="cl-kind">Вид занятия</label><select class="input" id="cl-kind" name="kind">' + kindOpts + '</select></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="cl-start">Начало</label><input class="input" id="cl-start" name="start" type="time" value="' + esc(cur.start || '') + '"></div>' +
        '<div class="field"><label for="cl-end">Конец</label><input class="input" id="cl-end" name="end" type="time" value="' + esc(cur.end || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label for="cl-room">Аудитория</label><input class="input" id="cl-room" name="room" maxlength="30" placeholder="ауд. 201 / онлайн" value="' + esc(cur.room || '') + '"></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="study:class-del" data-id="' + esc(cls.id) + '">' + ic('trash', 16) + ' Удалить занятие</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Занятие' : 'Новое занятие',
      kicker: 'Учёба',
      html: htmlStr,
      onSubmit: function (data) {
        if (!data.start) { PU.ui.toast('Укажи время начала'); return false; }
        if (data.end && data.end <= data.start) { PU.ui.toast('Конец пары должен быть позже начала'); return false; }
        const obj = {
          subjectId: data.subjectId, day: Number(data.day) || 1, start: data.start, end: data.end || '',
          room: (data.room || '').trim(), kind: data.kind || 'лекция'
        };
        if (edit) { Object.assign(cls, obj); }
        else { obj.id = PU.uid('c'); st().study.classes.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Занятие обновлено' : 'Занятие добавлено', 'green');
      }
    });
  }

  /* ================= HOMEWORK ================= */
  function hwRow(h) {
    const today = PU.d.today();
    const overdue = !h.done && h.due && h.due < today;
    const soon = !h.done && h.due && h.due >= today && h.due <= PU.d.add(today, 1);
    let dueTxt = 'без срока';
    if (h.due) dueTxt = 'сдать ' + PU.d.fmtDayMonth(h.due) + ' · ' + PU.d.relDay(h.due);
    let pill = '';
    if (overdue) pill = '<span class="pill pink">просрочено</span>';
    else if (soon) pill = '<span class="pill amber">' + esc(PU.d.relDay(h.due)) + '</span>';
    return '<div class="row' + (h.done ? ' is-done' : '') + '">' +
      '<button type="button" class="check' + (h.done ? ' is-on' : '') + '" data-act="study:hw-toggle" data-id="' + esc(h.id) + '" aria-label="Выполнено">' + (h.done ? ic('check', 14) : '') + '</button>' +
      '<button type="button" class="row-main" style="border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer" data-act="study:hw-edit" data-id="' + esc(h.id) + '">' +
        '<span class="hw-text" style="display:block">' + esc(h.text) + '</span>' +
        '<span class="row-sub" style="display:block">' + esc(subjectName(h.subjectId) || 'Предмет') + ' · ' + esc(dueTxt) + '</span></button>' +
      pill +
    '</div>';
  }
  function homeworkHtml() {
    const all = st().study.homework;
    const active = all.filter(function (h) { return !h.done; }).sort(function (a, b) {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });
    const done = all.filter(function (h) { return h.done; }).sort(function (a, b) { return (b.due || '').localeCompare(a.due || ''); });
    let body;
    if (!all.length) {
      body = PU.ui.empty('book', 'Заданий пока нет', 'Записывай сюда домашку по всем предметам — с дедлайнами и отметками о выполнении.', true);
    } else {
      body = (active.length ? '<div class="rows">' + active.map(hwRow).join('') + '</div>' : '<div class="hint">Активных заданий нет — всё сдано.</div>') +
        (done.length ? '<div class="group-lbl">Выполнено</div><div class="rows">' + done.slice(0, 8).map(hwRow).join('') + '</div>' : '');
    }
    return '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Домашние задания</div>' +
        '<button class="link-btn" type="button" data-act="study:hw-new">' + ic('plus', 13) + ' Задание</button></div>' +
      '<div class="card">' + body + '</div>' +
      (all.length ? '<div class="hint tc">Просроченные задания подсвечиваются — отметь выполненное кружком слева.</div>' : '');
  }

  function openHwSheet(hw) {
    const subs = st().study.subjects;
    if (!subs.length) { PU.ui.toast('Сначала добавь предмет во вкладке «Предметы»'); return; }
    const edit = !!hw;
    const cur = hw || { subjectId: subs[0].id, text: '', due: PU.d.add(PU.d.today(), 1), done: false };
    const subOpts = subs.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (cur.subjectId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="hw-sub">Предмет</label><select class="input" id="hw-sub" name="subjectId">' + subOpts + '</select></div>' +
      '<div class="field"><label for="hw-text">Что задано</label><textarea class="input" id="hw-text" name="text" rows="3" maxlength="300" placeholder="Например, решить задачи №12–20">' + esc(cur.text) + '</textarea></div>' +
      '<div class="field"><label for="hw-due">Сдать до</label><input class="input" id="hw-due" name="due" type="date" value="' + esc(cur.due || '') + '"></div>' +
      '<div class="choices"><label class="choice"><input type="checkbox" name="done"' + (cur.done ? ' checked' : '') + '><span>' + ic('check', 13) + ' Выполнено</span></label></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="study:hw-del" data-id="' + esc(hw.id) + '">' + ic('trash', 16) + ' Удалить задание</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Задание' : 'Новое задание',
      kicker: 'Учёба',
      html: htmlStr,
      onSubmit: function (data) {
        const text = (data.text || '').trim();
        if (!text) { PU.ui.toast('Напиши, что задано'); return false; }
        const obj = { subjectId: data.subjectId, text: text, due: data.due || '', done: !!data.done };
        if (edit) { Object.assign(hw, obj); }
        else { obj.id = PU.uid('hw'); st().study.homework.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Задание обновлено' : 'Задание добавлено', 'green');
      }
    });
  }

  /* ================= SESSION ================= */
  function examCard(e) {
    const sub = subjectById(e.subjectId);
    const today = PU.d.today();
    const d = PU.d.parse(e.date);
    const diff = PU.d.diff(today, e.date);
    let when = '';
    if (!e.done) {
      if (diff === 0) when = '<span class="pill pink">сегодня</span>';
      else if (diff === 1) when = '<span class="pill amber">завтра</span>';
      else if (diff > 1) when = '<span class="pill soft">через ' + diff + ' ' + PU.d.plural(diff, ['день', 'дня', 'дней']) + '</span>';
      else when = '<span class="pill pink">было ' + PU.d.fmtDayMonth(e.date) + '</span>';
    }
    return '<button type="button" class="exam' + (e.done ? ' is-done' : '') + '" data-act="study:exam-edit" data-id="' + esc(e.id) + '">' +
      '<span class="date-badge ' + kindCls(e.kind) + '"><b>' + d.getDate() + '</b><small>' + PU.d.MONTHS_SHORT[d.getMonth()] + '</small></span>' +
      '<span class="subj-main">' +
        '<span class="exam-title" style="display:block">' + esc(sub ? sub.name : 'Предмет удалён') + '</span>' +
        '<span class="exam-sub" style="display:block">' + esc(cap(e.kind || 'зачёт')) + (e.time ? ' · ' + esc(e.time) : '') + (e.place ? ' · ' + esc(e.place) : '') + '</span>' +
        '<span style="display:block;margin-top:4px">' + when + (e.done ? ' <span class="pill">сдано</span>' : '') + '</span>' +
        (e.notes ? '<span class="exam-notes" style="display:block">' + esc(e.notes) + '</span>' : '') +
        (sub && sub.requirements ? '<span class="exam-notes" style="display:block"><b>Требования:</b> ' + esc(sub.requirements) + '</span>' : '') +
      '</span>' +
    '</button>';
  }
  function sessionHtml() {
    const exams = st().study.exams;
    const active = exams.filter(function (e) { return !e.done; }).sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
    const done = exams.filter(function (e) { return e.done; }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    const hols = st().study.holidays.slice().sort(function (a, b) { return (a.start || '').localeCompare(b.start || ''); });

    let examsBody;
    if (!exams.length) {
      examsBody = PU.ui.empty('cap', 'Зачёты и экзамены не добавлены', 'Когда объявят даты — добавь их сюда. Они появятся на главной и в календаре.', true);
    } else {
      examsBody = (active.length ? '<div style="display:flex;flex-direction:column;gap:8px">' + active.map(examCard).join('') + '</div>' : '<div class="hint">Всё сдано — красота!</div>') +
        (done.length ? '<div class="group-lbl">Уже сдано</div><div style="display:flex;flex-direction:column;gap:8px">' + done.map(examCard).join('') + '</div>' : '');
    }

    const holRows = hols.length ? hols.map(function (h) {
      const days = h.start && h.end ? PU.d.diff(h.start, h.end) + 1 : 0;
      return '<div class="hol-row"><span class="date-badge"><b>' + (h.start ? Number(h.start.slice(8, 10)) : '—') + '</b><small>' + (h.start ? PU.d.MONTHS_SHORT[Number(h.start.slice(5, 7)) - 1] : '') + '</small></span>' +
        '<button type="button" class="row-main" style="border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer" data-act="study:hol-edit" data-id="' + esc(h.id) + '">' +
          '<span class="row-title" style="display:block">' + esc(h.name) + '</span>' +
          '<span class="row-sub" style="display:block">' + esc(PU.d.fmtDayMonth(h.start)) + ' – ' + esc(PU.d.fmtDayMonth(h.end)) + ' · ' + days + ' ' + PU.d.plural(days, ['день', 'дня', 'дней']) + '</span></button>' +
      '</div>';
    }).join('') : '<div class="hint">Каникул пока нет. Добавь зимние или летние — они подсветятся в календаре.</div>';

    return '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Зачёты и экзамены</div>' +
        '<button class="link-btn" type="button" data-act="study:exam-new">' + ic('plus', 13) + ' Добавить</button></div>' +
      examsBody +
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Каникулы</div>' +
          '<button class="link-btn" type="button" data-act="study:hol-new">' + ic('plus', 13) + ' Каникулы</button></div>' +
        holRows +
      '</div>';
  }

  function openExamSheet(exam) {
    const subs = st().study.subjects;
    if (!subs.length) { PU.ui.toast('Сначала добавь предмет во вкладке «Предметы»'); return; }
    const edit = !!exam;
    const cur = exam || { subjectId: subs[0].id, kind: 'зачёт', date: PU.d.add(PU.d.today(), 14), time: '', place: '', notes: '', done: false };
    const subOpts = subs.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (cur.subjectId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');
    const kinds = ['зачёт', 'диф. зачёт', 'экзамен', 'курсовая'];
    const kindOpts = kinds.map(function (k) {
      return '<option value="' + esc(k) + '"' + (cur.kind === k ? ' selected' : '') + '>' + esc(cap(k)) + '</option>';
    }).join('');
    const htmlStr =
      '<div class="grid2">' +
        '<div class="field"><label for="ex-sub">Предмет</label><select class="input" id="ex-sub" name="subjectId">' + subOpts + '</select></div>' +
        '<div class="field"><label for="ex-kind">Что сдаёшь</label><select class="input" id="ex-kind" name="kind">' + kindOpts + '</select></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="ex-date">Дата</label><input class="input" id="ex-date" name="date" type="date" value="' + esc(cur.date || '') + '"></div>' +
        '<div class="field"><label for="ex-time">Время</label><input class="input" id="ex-time" name="time" type="time" value="' + esc(cur.time || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label for="ex-place">Аудитория / место</label><input class="input" id="ex-place" name="place" maxlength="40" placeholder="ауд. 201" value="' + esc(cur.place || '') + '"></div>' +
      '<div class="field"><label for="ex-notes">Заметка</label><textarea class="input" id="ex-notes" name="notes" rows="2" maxlength="200" placeholder="Допуск, что взять с собой…">' + esc(cur.notes || '') + '</textarea></div>' +
      '<div class="choices"><label class="choice"><input type="checkbox" name="done"' + (cur.done ? ' checked' : '') + '><span>' + ic('check', 13) + ' Уже сдано</span></label></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="study:exam-del" data-id="' + esc(exam.id) + '">' + ic('trash', 16) + ' Удалить запись</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Зачёт или экзамен' : 'Новый зачёт / экзамен',
      kicker: 'Сессия',
      html: htmlStr,
      onSubmit: function (data) {
        if (!data.date) { PU.ui.toast('Укажи дату'); return false; }
        const obj = {
          subjectId: data.subjectId, kind: data.kind || 'зачёт', date: data.date, time: data.time || '',
          place: (data.place || '').trim(), notes: (data.notes || '').trim(), done: !!data.done
        };
        if (edit) { Object.assign(exam, obj); }
        else { obj.id = PU.uid('ex'); st().study.exams.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Запись обновлена' : 'Запись добавлена', 'green');
      }
    });
  }

  function openHolidaySheet(hol) {
    const edit = !!hol;
    const cur = hol || { name: '', start: PU.d.today(), end: PU.d.add(PU.d.today(), 6) };
    const htmlStr =
      '<div class="field"><label for="hl-name">Название</label><input class="input" id="hl-name" name="name" maxlength="50" placeholder="Например, Зимние каникулы" value="' + esc(cur.name) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="hl-start">С</label><input class="input" id="hl-start" name="start" type="date" value="' + esc(cur.start || '') + '"></div>' +
        '<div class="field"><label for="hl-end">По</label><input class="input" id="hl-end" name="end" type="date" value="' + esc(cur.end || '') + '"></div>' +
      '</div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="study:hol-del" data-id="' + esc(hol.id) + '">' + ic('trash', 16) + ' Удалить каникулы</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Каникулы' : 'Каникулы',
      kicker: 'Учёба',
      html: htmlStr,
      onSubmit: function (data) {
        const name = (data.name || '').trim();
        if (!name) { PU.ui.toast('Введи название'); return false; }
        if (!data.start || !data.end) { PU.ui.toast('Укажи начало и конец каникул'); return false; }
        if (data.end < data.start) { PU.ui.toast('Конец не может быть раньше начала'); return false; }
        const obj = { name: name, start: data.start, end: data.end };
        if (edit) { Object.assign(hol, obj); }
        else { obj.id = PU.uid('hol'); st().study.holidays.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Каникулы обновлены' : 'Каникулы добавлены', 'green');
      }
    });
  }

  /* ================= view ================= */
  function html() {
    const sub = ui().studySub || 'subjects';
    if (sub === 'classes') return classesHtml();
    if (sub === 'homework') return homeworkHtml();
    if (sub === 'session') return sessionHtml();
    return subjectsHtml();
  }

  /* ================= actions ================= */
  A['study:subj-new'] = function () { openSubjectSheet(null); };
  A['study:subj-edit'] = function (el) { const s = subjectById(el.dataset.id); if (s) openSubjectSheet(s); };
  A['study:subj-del'] = function (el) {
    const id = el.dataset.id;
    const s = subjectById(id);
    if (!s) return;
    PU.ui.confirm('Удалить предмет «' + s.name + '»? Пары, задания и экзамены по нему тоже удалятся.', function () {
      const stt = st().study;
      stt.subjects = stt.subjects.filter(function (x) { return x.id !== id; });
      stt.classes = stt.classes.filter(function (x) { return x.subjectId !== id; });
      stt.homework = stt.homework.filter(function (x) { return x.subjectId !== id; });
      stt.exams = stt.exams.filter(function (x) { return x.subjectId !== id; });
      S.save(); PU.render(); PU.ui.toast('Предмет удалён');
    }, { kicker: 'Учёба' });
  };

  A['study:class-new'] = function () { openClassSheet(null); };
  A['study:class-edit'] = function (el) {
    const c = st().study.classes.find(function (x) { return x.id === el.dataset.id; });
    if (c) openClassSheet(c);
  };
  A['study:class-del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить это занятие из расписания?', function () {
      st().study.classes = st().study.classes.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Занятие удалено');
    }, { kicker: 'Учёба' });
  };

  A['study:hw-new'] = function () { openHwSheet(null); };
  A['study:hw-edit'] = function (el) {
    const h = st().study.homework.find(function (x) { return x.id === el.dataset.id; });
    if (h) openHwSheet(h);
  };
  A['study:hw-del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить это задание?', function () {
      st().study.homework = st().study.homework.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Задание удалено');
    }, { kicker: 'Учёба' });
  };
  A['study:hw-toggle'] = function (el) {
    const h = st().study.homework.find(function (x) { return x.id === el.dataset.id; });
    if (!h) return;
    h.done = !h.done; S.save();
    if (h.done) PU.ui.toast('Задание выполнено', 'green');
    PU.render();
  };

  A['study:exam-new'] = function () { openExamSheet(null); };
  A['study:exam-edit'] = function (el) {
    const e = st().study.exams.find(function (x) { return x.id === el.dataset.id; });
    if (e) openExamSheet(e);
  };
  A['study:exam-del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить эту запись о зачёте или экзамене?', function () {
      st().study.exams = st().study.exams.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Запись удалена');
    }, { kicker: 'Сессия' });
  };
  A['study:exam-toggle'] = function (el) {
    const e = st().study.exams.find(function (x) { return x.id === el.dataset.id; });
    if (!e) return;
    e.done = !e.done; S.save(); PU.render();
  };

  A['study:hol-new'] = function () { openHolidaySheet(null); };
  A['study:hol-edit'] = function (el) {
    const h = st().study.holidays.find(function (x) { return x.id === el.dataset.id; });
    if (h) openHolidaySheet(h);
  };
  A['study:hol-del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить эти каникулы из календаря?', function () {
      st().study.holidays = st().study.holidays.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Каникулы удалены');
    }, { kicker: 'Учёба' });
  };

  PU.study = { html: html, todayClasses: todayClasses, subjectName: subjectName, subjectById: subjectById };
})();

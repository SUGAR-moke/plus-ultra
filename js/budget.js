(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons, money = PU.fmtMoney;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  const ICON_LABELS = {
    cart: 'Корзина', home: 'Дом', bus: 'Транспорт', book: 'Учёба', heart: 'Здоровье', sparkles: 'Досуг',
    phone: 'Связь', star: 'Копилка', utensils: 'Еда', droplet: 'Красота', tag: 'Другое', leaf: 'Еда/растения',
    shield: 'Защита', users: 'Люди', flame: 'Энергия'
  };

  function shiftMonth(mk, dir) {
    const p = mk.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1 + dir, 1);
    return d.getFullYear() + '-' + PU.d.pad2(d.getMonth() + 1);
  }

  function calc(mk) {
    const s = st().budget;
    const txs = s.tx.filter(function (t) { return t.date.slice(0, 7) === mk; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    let income = 0, expense = 0;
    const byCat = {};
    txs.forEach(function (t) {
      if (t.type === 'income') { income += t.amount; }
      else {
        expense += t.amount;
        const k = t.cat || 'none';
        byCat[k] = (byCat[k] || 0) + t.amount;
      }
    });
    const planIncome = Number(s.incomePlan) || 0;
    const base = planIncome > 0 ? planIncome : income;
    const available = base - expense;
    const today = PU.d.today();
    const isCurrent = mk === today.slice(0, 7);
    const daysLeft = isCurrent ? PU.d.daysInMonth(mk) - Number(today.slice(8, 10)) + 1 : 0;
    const safe = isCurrent && daysLeft > 0 ? available / daysLeft : null;
    const limitsTotal = s.categories.reduce(function (a, c) { return a + (Number(c.limit) || 0); }, 0);
    return {
      txs: txs, income: income, expense: expense, balance: income - expense,
      planIncome: planIncome, base: base, available: available, isCurrent: isCurrent,
      daysLeft: daysLeft, safe: safe, limitsTotal: limitsTotal, unallocated: planIncome - limitsTotal, byCat: byCat
    };
  }

  function insights(c) {
    const out = [];
    const cats = st().budget.categories;
    if (c.planIncome > 0 && c.limitsTotal > c.planIncome) {
      out.push(['amber', 'alert', 'Лимиты на ' + money(c.limitsTotal - c.planIncome) + ' больше плана дохода. Уменьши пару лимитов или подними план.']);
    }
    if (c.available < 0) {
      out.push(['pink', 'alert', 'Расходы больше ' + (c.planIncome > 0 ? 'плана' : 'дохода') + ' на ' + money(-c.available) + '. Загляни в категории — где проще урезать?']);
    }
    let over = null;
    cats.forEach(function (cat) {
      const spent = c.byCat[cat.id] || 0, lim = Number(cat.limit) || 0;
      if (lim > 0 && spent > lim && (!over || spent - lim > over.diff)) over = { name: cat.name, diff: spent - lim };
    });
    if (over) out.push(['pink', 'alert', '«' + over.name + '» вышла за лимит на ' + money(over.diff) + '.']);
    if (c.expense > 0) {
      let top = null;
      Object.keys(c.byCat).forEach(function (k) {
        if (!top || c.byCat[k] > top.v) top = { k: k, v: c.byCat[k] };
      });
      if (top) {
        const nm = top.k === 'none' ? 'Без категории' : ((cats.find(function (x) { return x.id === top.k; }) || {}).name || 'Другое');
        out.push(['green', 'target', 'Больше всего ушло на «' + nm + '» — ' + money(top.v) + ' (' + Math.round(top.v / c.expense * 100) + '% расходов).']);
      }
    }
    if (c.planIncome > 0 && c.unallocated > 0) {
      out.push(['green', 'sparkles', 'Нераспределёнными остались ' + money(c.unallocated) + '. Их можно отправить в копилку или на досуг.']);
    }
    return out.slice(0, 3);
  }

  function html() {
    const mk = ui().budgetMonth;
    const c = calc(mk);
    const cats = st().budget.categories;
    const isCur = mk === PU.d.today().slice(0, 7);

    let nav = '<div class="month-nav">' +
      '<button class="icon-btn" type="button" data-act="budget:month" data-dir="-1" aria-label="Предыдущий месяц">' + ic('chevronLeft', 20) + '</button>' +
      '<div class="month-title">' + esc(PU.d.monthName(mk)) + '</div>' +
      '<button class="icon-btn" type="button" data-act="budget:month" data-dir="1" aria-label="Следующий месяц">' + ic('chevronRight', 20) + '</button>' +
      '</div>';
    if (!isCur) nav += '<div class="tc"><button class="link-btn" type="button" data-act="budget:month-now">Вернуться к текущему месяцу</button></div>';

    const safeLine = c.safe == null ? '' :
      '<div class="safe-line' + (c.safe < 0 ? ' is-bad' : '') + '">' + ic(c.safe < 0 ? 'alert' : 'shield', 14) + '<span>' +
      (c.safe >= 0
        ? 'Безопасно тратить в день: ' + money(c.safe) + ' · осталось ' + c.daysLeft + ' ' + PU.d.plural(c.daysLeft, ['день', 'дня', 'дней'])
        : 'В минусе на ' + money(-c.available) + ' — трать осторожно или поправь план') +
      '</span></div>';

    const availLabel = c.planIncome > 0 ? 'Остаток от плана дохода' : (isCur ? 'Свободно до конца месяца' : 'Остаток за месяц');
    const sumCard =
      '<div class="sum-card">' +
        '<div class="sum-label">' + esc(availLabel) + '</div>' +
        '<div class="sum-big' + (c.available < 0 ? ' is-neg' : '') + '">' + money(c.available) + '</div>' +
        '<div class="sum-row">' +
          '<div class="sum-cell sum-in"><span>Доходы</span><b>+' + money(c.income) + '</b></div>' +
          '<div class="sum-cell sum-out"><span>Расходы</span><b>−' + money(c.expense) + '</b></div>' +
        '</div>' + safeLine +
      '</div>';

    let planMeta, barCls = '';
    if (c.planIncome <= 0) {
      planMeta = 'Укажи, сколько денег приходит за месяц, — приложение подскажет, как их разделить.';
    } else if (c.unallocated > 0) {
      planMeta = 'Лимиты: <b>' + money(c.limitsTotal) + '</b> из <b>' + money(c.planIncome) + '</b>. Нераспределено: <b>' + money(c.unallocated) + '</b> — разложи по категориям или отправь в «Накопления».';
    } else if (c.unallocated < 0) {
      planMeta = '<span class="over">Лимиты больше дохода на ' + money(-c.unallocated) + '.</span> Уменьши лимиты, чтобы не уйти в минус.';
      barCls = 'is-over';
    } else {
      planMeta = 'Лимиты: <b>' + money(c.limitsTotal) + '</b> — тютелька в тютельку с планом.';
      barCls = 'is-pink';
    }
    const planBar = c.planIncome > 0 ? PU.ui.bar(c.limitsTotal / c.planIncome * 100, 'is-thin ' + barCls) : '';
    const takeIncome = (c.planIncome !== c.income && c.income > 0)
      ? '<button class="link-btn" type="button" data-act="budget:fill-income">Взять фактические доходы месяца (' + money(c.income) + ')</button>' : '';

    const planCard =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Распределение дохода</div>' +
          '<button class="link-btn" type="button" data-act="budget:split">' + ic('sparkles', 13) + ' Разложить по шаблону</button></div>' +
        '<div class="plan-box">' +
          '<div class="plan-input"><label class="field-label" for="plan-income" style="flex:0 0 auto">План дохода</label>' +
            '<input class="input grow" id="plan-income" type="number" inputmode="decimal" min="0" step="100" placeholder="0" value="' + (c.planIncome || '') + '" data-change="budget:plan-change">' +
            '<span class="muted strong">₽</span></div>' +
          planBar +
          '<div class="plan-meta">' + planMeta + '</div>' + takeIncome +
        '</div>' +
      '</div>';

    const catsHtml = cats.map(function (cat) {
      const spent = c.byCat[cat.id] || 0, lim = Number(cat.limit) || 0;
      const pct = lim > 0 ? spent / lim * 100 : 0;
      const over = lim > 0 && spent > lim;
      const barCls2 = over ? 'is-over' : pct >= 80 ? 'is-warn' : '';
      const metaLeft = lim > 0
        ? (over ? 'Перерасход ' + money(spent - lim) : 'Осталось ' + money(lim - spent))
        : (spent > 0 ? 'Лимит не задан' : 'Нажми, чтобы задать лимит');
      return '<button type="button" class="cat' + (over ? ' is-over' : '') + '" data-act="budget:cat-edit" data-id="' + esc(cat.id) + '" style="--c:' + esc(cat.color || '#10a374') + '">' +
        '<div class="cat-top"><span class="cat-ico">' + ic(cat.icon || 'tag', 16) + '</span>' +
          '<span class="cat-name">' + esc(cat.name) + '</span>' +
          '<span class="cat-nums">' + money(spent) + (lim > 0 ? ' <small>/ ' + money(lim) + '</small>' : '') + '</span></div>' +
        (lim > 0 ? PU.ui.bar(pct, barCls2) : '') +
        '<div class="cat-meta"><span>' + esc(metaLeft) + '</span>' + (lim > 0 ? '<span>' + Math.round(pct) + '%</span>' : '') + '</div>' +
      '</button>';
    }).join('');

    const uncategorized = c.byCat.none
      ? '<div class="info-box amber">' + ic('alert', 15) + '<span>Без категории: ' + money(c.byCat.none) + '. Нажми на операцию в списке и выбери категорию.</span></div>'
      : '';

    const catsCard =
      '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Категории и лимиты</div>' +
        '<button class="link-btn" type="button" data-act="budget:cat-new">' + ic('plus', 13) + ' Категория</button></div>' +
      '<div class="stack" style="display:flex;flex-direction:column;gap:8px">' + catsHtml + '</div>' + uncategorized;

    let txHtml = '';
    if (!c.txs.length) {
      txHtml = PU.ui.empty('wallet', 'Операций пока нет', 'Добавь первый расход или доход — остальное приложение посчитает само.', true);
    } else {
      const groups = {};
      const order = [];
      c.txs.forEach(function (t) { if (!groups[t.date]) { groups[t.date] = []; order.push(t.date); } groups[t.date].push(t); });
      txHtml = order.map(function (date) {
        const label = date === PU.d.today() ? 'Сегодня' : (date === PU.d.add(PU.d.today(), -1) ? 'Вчера' : PU.d.fmtDayMonth(date));
        const rows = groups[date].map(function (t) {
          const isInc = t.type === 'income';
          const cat = cats.find(function (x) { return x.id === t.cat; });
          const title = t.note || (isInc ? 'Доход' : (cat ? cat.name : 'Без категории'));
          const sub = isInc ? 'Доход' : (cat ? cat.name : 'Без категории');
          const color = isInc ? '#10a374' : (cat ? cat.color : '#5d766c');
          const icon = isInc ? 'arrowDown' : (cat ? (cat.icon || 'tag') : 'tag');
          return '<button type="button" class="tx" data-act="budget:edit-tx" data-id="' + esc(t.id) + '">' +
            '<span class="tx-ico" style="--c:' + esc(color) + '">' + ic(icon, 16) + '</span>' +
            '<span class="row-main"><span class="row-title" style="display:block">' + esc(title) + '</span>' +
              (title !== sub ? '<span class="row-sub" style="display:block">' + esc(sub) + '</span>' : '') + '</span>' +
            '<span class="tx-amt ' + (isInc ? 'in' : 'out') + '">' + (isInc ? '+' : '−') + money(t.amount) + '</span>' +
          '</button>';
        }).join('');
        return '<div class="tx-day"><span>' + esc(label) + '</span><span>' + esc(PU.d.wdName(date, true)) + '</span></div>' + rows;
      }).join('');
    }
    const txCard =
      '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Операции</div>' +
        '<div class="btn-row">' +
          '<button class="btn btn-soft btn-sm" type="button" data-act="budget:add-tx" data-type="income">' + ic('plus', 14) + ' Доход</button>' +
          '<button class="btn btn-pink btn-sm" type="button" data-act="budget:add-tx" data-type="expense">' + ic('plus', 14) + ' Расход</button>' +
        '</div></div>' +
      '<div class="card">' + txHtml + '</div>';

    const tips = insights(c).map(function (t) {
      return '<div class="info-box ' + t[0] + '">' + ic(t[1], 15) + '<span>' + esc(t[2]) + '</span></div>';
    }).join('');

    return nav + sumCard + planCard + catsCard + txCard + (tips ? '<div style="display:flex;flex-direction:column;gap:8px">' + tips + '</div>' : '');
  }

  /* ---------- sheets ---------- */
  function openTxSheet(type, tx) {
    const s = st().budget;
    const edit = !!tx;
    const cats = s.categories;
    const cur = tx || {
      type: type === 'income' ? 'income' : 'expense',
      amount: '', cat: (cats[0] ? cats[0].id : null),
      date: PU.d.today(), note: ''
    };
    const catOptions = cats.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (cur.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    const htmlStr =
      '<div class="field"><span class="field-label">Тип операции</span><div class="choices">' +
        '<label class="choice"><input type="radio" name="type" value="expense"' + (cur.type === 'expense' ? ' checked' : '') + '><span>' + ic('arrowUp', 14) + ' Расход</span></label>' +
        '<label class="choice"><input type="radio" name="type" value="income"' + (cur.type === 'income' ? ' checked' : '') + '><span>' + ic('arrowDown', 14) + ' Доход</span></label>' +
      '</div></div>' +
      '<div class="field"><label for="tx-amount">Сумма, ₽</label>' +
        '<input class="input" id="tx-amount" name="amount" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0" value="' + (cur.amount !== '' && cur.amount != null ? esc(cur.amount) : '') + '"></div>' +
      '<div class="field cat-field"><label for="tx-cat">Категория</label><select class="input" id="tx-cat" name="cat">' + catOptions + '</select></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="tx-date">Дата</label><input class="input" id="tx-date" name="date" type="date" value="' + esc(cur.date) + '"></div>' +
        '<div class="field"><label for="tx-note">Заметка</label><input class="input" id="tx-note" name="note" type="text" maxlength="80" placeholder="Пятёрочка" value="' + esc(cur.note || '') + '"></div>' +
      '</div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="budget:del-tx" data-id="' + esc(tx.id) + '">' + ic('trash', 16) + ' Удалить операцию</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Операция' : (cur.type === 'income' ? 'Новый доход' : 'Новый расход'),
      kicker: 'Деньги',
      submitLabel: edit ? 'Сохранить' : 'Добавить',
      html: htmlStr,
      onRender: function (form) {
        const sync = function () {
          const checked = form.querySelector('input[name="type"]:checked');
          const cf = form.querySelector('.cat-field');
          if (cf) cf.style.display = (checked && checked.value === 'income') ? 'none' : '';
        };
        form.querySelectorAll('input[name="type"]').forEach(function (r) { r.addEventListener('change', sync); });
        sync();
      },
      onSubmit: function (data) {
        const amount = Math.round((Number(String(data.amount).replace(',', '.')) || 0) * 100) / 100;
        if (!(amount > 0)) { PU.ui.toast('Введи сумму больше нуля'); return false; }
        if (!data.date) { PU.ui.toast('Укажи дату'); return false; }
        const typ = data.type === 'income' ? 'income' : 'expense';
        const cat = typ === 'income' ? null : (data.cat || null);
        if (typ === 'expense' && !cat) { PU.ui.toast('Выбери категорию'); return false; }
        if (edit) {
          tx.type = typ; tx.amount = amount; tx.cat = cat; tx.date = data.date; tx.note = data.note || '';
        } else {
          s.tx.unshift({ id: PU.uid('tx'), type: typ, amount: amount, cat: cat, date: data.date, note: data.note || '' });
        }
        S.save(); PU.render();
        PU.ui.toast(edit ? 'Операция обновлена' : (typ === 'income' ? 'Доход добавлен' : 'Расход добавлен'), 'green');
      }
    });
  }

  function openCatSheet(cat) {
    const edit = !!cat;
    const cats = st().budget.categories;
    const cur = cat || { name: '', limit: 0, color: PU.PALETTE[cats.length % PU.PALETTE.length], icon: 'tag' };
    const colorChoices = PU.PALETTE.map(function (col) {
      return '<label class="choice sw"><input type="radio" name="color" value="' + col + '"' + (cur.color === col ? ' checked' : '') + '><span style="--c:' + col + '"></span></label>';
    }).join('');
    const iconOpts = PU.CAT_ICONS.map(function (i) {
      return '<option value="' + i + '"' + (cur.icon === i ? ' selected' : '') + '>' + esc(ICON_LABELS[i] || i) + '</option>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="cat-name">Название</label><input class="input" id="cat-name" name="name" maxlength="40" placeholder="Например, Хобби" value="' + esc(cur.name) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="cat-limit">Лимит в месяц, ₽</label><input class="input" id="cat-limit" name="limit" type="number" inputmode="decimal" min="0" step="10" placeholder="0" value="' + (cur.limit ? esc(cur.limit) : '') + '"></div>' +
        '<div class="field"><label for="cat-icon">Иконка</label><select class="input" id="cat-icon" name="icon">' + iconOpts + '</select></div>' +
      '</div>' +
      '<div class="field"><span class="field-label">Цвет</span><div class="choices">' + colorChoices + '</div></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="budget:cat-del" data-id="' + esc(cat.id) + '">' + ic('trash', 16) + ' Удалить категорию</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Категория' : 'Новая категория',
      kicker: 'Деньги',
      html: htmlStr,
      onSubmit: function (data) {
        const name = (data.name || '').trim();
        if (!name) { PU.ui.toast('Введи название категории'); return false; }
        const limit = Math.max(0, Number(String(data.limit).replace(',', '.')) || 0);
        const color = data.color || PU.PALETTE[0];
        const icon = data.icon || 'tag';
        if (edit) {
          cat.name = name; cat.limit = limit; cat.color = color; cat.icon = icon;
        } else {
          cats.push({ id: PU.uid('cat'), name: name, icon: icon, color: color, limit: limit, w: 5 });
        }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Категория обновлена' : 'Категория добавлена', 'green');
      }
    });
  }

  /* ---------- actions ---------- */
  A['budget:month'] = function (el) { ui().budgetMonth = shiftMonth(ui().budgetMonth, Number(el.dataset.dir)); PU.render(); };
  A['budget:month-now'] = function () { ui().budgetMonth = PU.d.today().slice(0, 7); PU.render(); };
  A['budget:plan-change'] = function (el) {
    st().budget.incomePlan = Math.max(0, Math.round((Number(String(el.value).replace(',', '.')) || 0) * 100) / 100);
    S.save(); PU.render();
  };
  A['budget:fill-income'] = function () {
    const c = calc(ui().budgetMonth);
    st().budget.incomePlan = c.income; S.save();
    PU.ui.toast('План дохода = ' + money(c.income), 'green'); PU.render();
  };
  A['budget:split'] = function () {
    const s = st().budget;
    const c = calc(ui().budgetMonth);
    const plan = c.planIncome > 0 ? c.planIncome : c.income;
    if (!(plan > 0)) { PU.ui.toast('Сначала укажи план дохода или добавь доход'); return; }
    PU.ui.confirm(
      'Разложить ' + money(plan) + ' по категориям по шаблону (продукты, быт, транспорт, учёба…)? Текущие лимиты заменятся — потом сможешь поправить каждый.',
      function () {
        const cats = s.categories;
        const tw = cats.reduce(function (a, x) { return a + (Number(x.w) || 1); }, 0) || 1;
        let left = plan;
        cats.forEach(function (x, i) {
          const share = i === cats.length - 1 ? left : Math.round(plan * ((Number(x.w) || 1) / tw) / 10) * 10;
          x.limit = Math.max(0, Math.min(share, left));
          left -= x.limit;
        });
        S.save(); PU.render();
        PU.ui.toast('Готово: лимиты разложены под ' + money(plan), 'green');
      },
      { title: 'Разложить доход', yes: 'Разложить', danger: false, kicker: 'Бюджет' }
    );
  };
  A['budget:add-tx'] = function (el) { openTxSheet(el.dataset.type || 'expense'); };
  A['budget:edit-tx'] = function (el) {
    const tx = st().budget.tx.find(function (t) { return t.id === el.dataset.id; });
    if (tx) openTxSheet(null, tx);
  };
  A['budget:del-tx'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить эту операцию? Баланс пересчитается автоматически.', function () {
      const s = st().budget;
      s.tx = s.tx.filter(function (t) { return t.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Операция удалена');
    }, { kicker: 'Деньги' });
  };
  A['budget:cat-new'] = function () { openCatSheet(null); };
  A['budget:cat-edit'] = function (el) {
    const cat = st().budget.categories.find(function (c) { return c.id === el.dataset.id; });
    if (cat) openCatSheet(cat);
  };
  A['budget:cat-del'] = function (el) {
    const id = el.dataset.id;
    const cat = st().budget.categories.find(function (c) { return c.id === id; });
    if (!cat) return;
    PU.ui.confirm('Удалить категорию «' + cat.name + '»? Операции останутся, но станут «Без категории».', function () {
      const s = st().budget;
      s.categories = s.categories.filter(function (c) { return c.id !== id; });
      s.tx.forEach(function (t) { if (t.cat === id) t.cat = null; });
      S.save(); PU.render(); PU.ui.toast('Категория удалена');
    }, { kicker: 'Деньги' });
  };

  PU.budget = { calc: calc, html: html, openTxSheet: openTxSheet };
})();

(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons, money = PU.fmtMoney;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  const MEALS = [
    { key: 'breakfast', label: 'Завтрак', icon: 'sun' },
    { key: 'lunch', label: 'Обед', icon: 'utensils' },
    { key: 'dinner', label: 'Ужин', icon: 'flame' },
    { key: 'snack', label: 'Перекус', icon: 'heart' }
  ];

  const MENU = {
    breakfast: [
      { name: 'Овсянка с яблоком и корицей', desc: 'Хлопья на молоке или воде, яблоко кусочками, щепотка корицы.', cost: 32, b: true },
      { name: 'Гречневая каша с молоком', desc: 'Гречка + горячее молоко. Дёшево, сытно и без готовки на несколько дней.', cost: 28, b: true },
      { name: 'Омлет из 2 яиц с овощной смесью', desc: 'Яйца, горсть замороженных овощей, немного масла.', cost: 55, b: true },
      { name: 'Творог с бананом', desc: 'Творог 5% (150 г) + половина банана. Много белка с утра.', cost: 80, b: false },
      { name: 'Овсянка на кефире с яблоком', desc: 'Ночная овсянка: хлопья залить кефиром с вечера, утром добавить яблоко.', cost: 48, b: false }
    ],
    lunch: [
      { name: 'Гречка с куриным бедром и тушёной капустой', desc: 'Бедро обжарить, капусту потушить с луком и морковью. Хватит на два дня.', cost: 75, b: true },
      { name: 'Суп-пюре из чечевицы', desc: 'Чечевица, морковь, лук, немного масла. К супу — ломоть ржаного хлеба.', cost: 45, b: true },
      { name: 'Рис с фасолью и морковью', desc: 'Отварной рис + тушёная фасоль с овощами. Дёшево и много клетчатки.', cost: 42, b: true },
      { name: 'Макароны с сыром и салатом из капусты', desc: 'Макароны, тёртый сыр, капустный салат с маслом.', cost: 70, b: false },
      { name: 'Рис с тунцом и овощной смесью', desc: 'Быстрый «боул»: рис, полбанки тунца, обжаренная овощная смесь.', cost: 115, b: false },
      { name: 'Картофельное пюре с минтаем', desc: 'Пюре на молоке, минтай запечь или обжарить, салат из капусты.', cost: 90, b: false }
    ],
    dinner: [
      { name: 'Тушёная капуста с курицей', desc: 'Капуста, лук, морковь и кусочки бедра на сковороде.', cost: 75, b: true },
      { name: 'Гречка с яйцом и тунцом', desc: 'Вчерашняя гречка + яйцо + немного тунца. Готовится за 10 минут.', cost: 85, b: true },
      { name: 'Омлет с овощной смесью и хлебом', desc: 'Лёгкий ужин: 2 яйца, овощи, ломоть ржаного хлеба.', cost: 60, b: true },
      { name: 'Минтай с картофелем в духовке', desc: 'Минтай и картофель дольками, немного масла и специй.', cost: 95, b: false },
      { name: 'Макароны с курицей и капустой', desc: 'Макароны, обжаренное бедро, капуста и морковь.', cost: 85, b: false },
      { name: 'Творог с кефиром и яблоком', desc: 'Лёгкий белковый ужин без готовки.', cost: 90, b: false }
    ],
    snack: [
      { name: 'Яблоко', desc: 'Клетчатка и витамины, всегда под рукой.', cost: 15, b: true },
      { name: 'Морковные палочки', desc: 'Морковь соломкой — хруст без лишних калорий.', cost: 10, b: true },
      { name: 'Кефир 200 мл', desc: 'Стакан кефира для сытости.', cost: 25, b: true },
      { name: 'Горсть семечек', desc: 'Немного семечек — перекус с белком.', cost: 20, b: false },
      { name: 'Банан', desc: 'Быстрый энергетический перекус.', cost: 30, b: false },
      { name: 'Йогурт натуральный', desc: 'Йогурт без добавок, можно с яблоком.', cost: 40, b: false }
    ]
  };

  function prodById(id) { return st().nutrition.products.find(function (p) { return p.id === id; }); }
  function basketEntry(pid) { return st().nutrition.basket.find(function (b) { return b.pid === pid; }); }
  function basketTotal() {
    return st().nutrition.basket.reduce(function (a, b) { const p = prodById(b.pid); return a + (p ? p.price * b.qty : 0); }, 0);
  }
  function per10Protein(p) {
    return (p.protein > 0 && p.pack > 0) ? p.price * 1000 / (p.pack * p.protein) : null;
  }
  function foodCat() {
    const cats = st().budget.categories;
    return cats.find(function (c) { return c.id === 'cat_food'; }) || cats.find(function (c) { return /продукт|еда|питание/i.test(c.name); }) || null;
  }
  function foodBudget() {
    const fb = Number(st().settings.foodBudget) || 0;
    if (fb > 0) return fb;
    const c = foodCat();
    return c ? (Number(c.limit) || 0) : 0;
  }
  function buildMenu(seed, mode) {
    const out = {};
    MEALS.forEach(function (m, i) {
      const list = mode === 'budget' ? MENU[m.key].filter(function (r) { return r.b; }) : MENU[m.key];
      out[m.key] = list[(seed + i) % list.length];
    });
    return out;
  }

  function html() {
    const n = st().nutrition;
    const fb = foodBudget();
    const cat = foodCat();
    const curMonth = PU.d.today().slice(0, 7);
    const spent = cat ? (PU.budget.calc(curMonth).byCat[cat.id] || 0) : 0;
    const remaining = fb - spent;

    /* ---- food budget ---- */
    const fbHtml =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Бюджет на питание</div>' +
          '<span class="pill soft">' + esc(PU.d.monthName(curMonth)) + '</span></div>' +
        '<div class="food-top">' +
          '<div class="food-input-wrap"><input class="input" type="number" inputmode="decimal" min="0" step="100" placeholder="0" value="' + (fb || '') + '" data-change="nutrition:budget-change" aria-label="Бюджет на питание в месяц"><span class="muted strong small">₽ / мес</span></div>' +
          '<div style="text-align:right"><div class="tiny muted strong" style="text-transform:uppercase;letter-spacing:.05em">осталось</div>' +
            '<div class="food-num" style="color:' + (remaining < 0 ? 'var(--pink-600)' : 'var(--green-700)') + '">' + money(remaining) + '</div></div>' +
        '</div>' +
        (fb > 0 ? '<div class="mt8">' + PU.ui.bar(spent / fb * 100, remaining < 0 ? 'is-over' : spent / fb >= 0.8 ? 'is-warn' : '') + '</div>' +
          '<div class="plan-meta mt8">Потрачено в этом месяце: <b>' + money(spent) + '</b> из <b>' + money(fb) + '</b>. Это ≈ <b>' + money(fb / 4.33) + '</b> в неделю и <b>' + money(fb / 30) + '</b> в день.</div>'
          : '<div class="hint mt8">Укажи сумму — например, 5000 ₽. Ориентир для студентки: продукты обычно занимают 35–40% дохода. Ниже — меню и корзина, которые помогут в этот бюджет уложиться.</div>') +
      '</div>';

    /* ---- menu ---- */
    const seed = ui().menuSeed || 0;
    const mode = ui().menuMode || 'budget';
    const menu = buildMenu(seed, mode);
    let menuTotal = 0;
    MEALS.forEach(function (m) { menuTotal += menu[m.key].cost; });
    const weekTotal = menuTotal * 7;
    const weekBudget = fb > 0 ? fb / 4.33 : 0;
    const weekOk = weekBudget > 0 && weekTotal <= weekBudget * 1.02;

    const menuRows = MEALS.map(function (m) {
      const r = menu[m.key];
      return '<div class="menu-meal"><div class="menu-ico">' + ic(m.icon, 17) + '</div>' +
        '<div class="row-main"><div class="menu-lbl">' + esc(m.label) + '</div><div class="menu-name">' + esc(r.name) + '</div>' +
        '<div class="menu-desc">' + esc(r.desc) + '</div></div>' +
        '<div class="menu-cost">≈ ' + money(r.cost) + '</div></div>';
    }).join('');

    const menuHtml =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Меню на день</div>' +
          '<button class="link-btn" type="button" data-act="nutrition:menu-next">' + ic('repeat', 13) + ' Другое меню</button></div>' +
        '<div class="btn-row" style="margin-bottom:4px">' +
          '<button type="button" class="btn btn-xs ' + (mode === 'budget' ? 'btn-primary' : 'btn-ghost') + '" data-act="nutrition:menu-mode" data-val="budget">Экономно</button>' +
          '<button type="button" class="btn btn-xs ' + (mode === 'mix' ? 'btn-primary' : 'btn-ghost') + '" data-act="nutrition:menu-mode" data-val="mix">Разнообразно</button>' +
          '<span class="hint" style="margin-left:auto">простые блюда для общежития</span>' +
        '</div>' +
        menuRows +
        '<div class="flex between center mt8" style="padding-top:8px;border-top:1.5px dashed var(--line)">' +
          '<div><div class="tiny muted strong" style="text-transform:uppercase;letter-spacing:.05em">Итого за день</div><div class="food-num">≈ ' + money(menuTotal) + '</div></div>' +
          (weekBudget > 0 ? '<span class="pill ' + (weekOk ? '' : 'pink') + '">' + (weekOk ? 'влезает в неделю' : 'дороже на ' + money(weekTotal - weekBudget)) + '</span>' : '') +
        '</div>' +
        '<div class="hint mt4">На неделю: ≈ <b>' + money(weekTotal) + '</b>' + (weekBudget > 0 ? ' · недельный ориентир ' + money(weekBudget) : '') + '. Стоимость примерная — зависит от магазина и аппетита.</div>' +
      '</div>';

    /* ---- basket ---- */
    let basketHtml = '';
    if (n.basket.length) {
      const total = basketTotal();
      const rows = n.basket.map(function (b) {
        const p = prodById(b.pid);
        if (!p) return '';
        return '<div class="basket-item">' +
          '<div class="row-main"><div class="row-title">' + esc(p.name) + '</div><div class="row-sub">' + esc(p.unit) + ' · ' + money(p.price) + '</div></div>' +
          '<div class="qty">' +
            '<button type="button" data-act="nutrition:dec" data-id="' + esc(p.id) + '" aria-label="Убрать одну">' + ic('minus', 13) + '</button>' +
            '<b>' + b.qty + '</b>' +
            '<button type="button" data-act="nutrition:inc" data-id="' + esc(p.id) + '" aria-label="Добавить одну">' + ic('plus', 13) + '</button>' +
          '</div>' +
          '<div class="tx-amt" style="min-width:62px;text-align:right">' + money(p.price * b.qty) + '</div>' +
        '</div>';
      }).join('');
      basketHtml =
        '<div class="card">' +
          '<div class="sec-head"><div class="sec-title"><i></i>Корзина покупок</div><span class="pill soft">' + n.basket.length + ' ' + PU.d.plural(n.basket.length, ['позиция', 'позиции', 'позиций']) + '</span></div>' +
          rows +
          (fb > 0 && total > fb ? '<div class="info-box amber mt8">' + ic('alert', 15) + '<span>Корзина дороже месячного бюджета на ' + money(total - fb) + '. Убери что-то или поправь бюджет.</span></div>' : '') +
          '<div class="flex between center mt8" style="padding-top:8px;border-top:1.5px dashed var(--line)">' +
            '<div><div class="tiny muted strong" style="text-transform:uppercase;letter-spacing:.05em">Итого</div><div class="food-num">' + money(total) + '</div></div>' +
            '<button class="btn btn-primary btn-sm" type="button" data-act="nutrition:checkout">' + ic('check', 14) + ' Записать в расходы</button>' +
          '</div>' +
          '<div class="btn-row mt8"><button class="btn btn-ghost btn-sm" type="button" data-act="nutrition:clear-basket">' + ic('trash', 14) + ' Очистить корзину</button></div>' +
        '</div>';
    }

    /* ---- catalog ---- */
    const filters = [['all', 'Все'], ['fav', 'Любимые'], ['protein', 'Белок'], ['dairy', 'Молочное'], ['grain', 'Крупы'], ['veg', 'Овощи'], ['fruit', 'Фрукты'], ['pantry', 'Запас']];
    const curFilter = ui().foodFilter || 'all';
    const filterHtml = '<div class="filters">' + filters.map(function (f) {
      return '<button type="button" class="filter' + (curFilter === f[0] ? ' is-on' : '') + '" data-act="nutrition:filter" data-val="' + f[0] + '">' + esc(f[1]) + '</button>';
    }).join('') + '</div>';

    let prods = n.products.slice();
    if (curFilter === 'fav') prods = prods.filter(function (p) { return p.fav; });
    else if (curFilter !== 'all') prods = prods.filter(function (p) { return p.cat === curFilter; });
    prods.sort(function (a, b) { return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name, 'ru'); });

    const prodRows = prods.length ? prods.map(function (p) {
      const inB = !!basketEntry(p.id);
      const v = per10Protein(p);
      return '<div class="prod">' +
        '<div class="prod-main">' +
          '<button type="button" class="prod-name" style="border:0;background:none;padding:0;text-align:left;cursor:pointer;display:block" data-act="nutrition:prod-edit" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>' +
          '<div class="prod-meta">' + esc(p.unit) + ' · ' + esc((PU.FOOD_CATS[p.cat] || {}).label || 'Разное') +
            (p.protein > 0 ? ' · белок ' + PU.fmtNum(p.protein) + ' г/100 г' : '') +
            (v ? ' · <b>' + Math.round(v) + ' ₽</b> за 10 г белка' : '') + '</div>' +
        '</div>' +
        '<div class="prod-right">' +
          '<div class="prod-price">' + money(p.price) + '</div>' +
          '<div class="prod-acts">' +
            '<button type="button" class="fav-btn' + (p.fav ? ' is-fav' : '') + '" data-act="nutrition:fav" data-id="' + esc(p.id) + '" aria-label="Любимый продукт">' + ic('heart', 18) + '</button>' +
            '<button type="button" class="add-mini' + (inB ? ' in-basket' : '') + '" data-act="nutrition:add" data-id="' + esc(p.id) + '" aria-label="Добавить в корзину">' + ic('plus', 16) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : PU.ui.empty('cart', 'Здесь пока пусто', curFilter === 'fav' ? 'Отмечай любимые продукты сердечком — они всегда будут под рукой.' : 'Добавь свой продукт кнопкой «Свой продукт».', true);

    const catalogHtml =
      '<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>Каталог продуктов</div>' +
        '<button class="link-btn" type="button" data-act="nutrition:prod-new">' + ic('plus', 13) + ' Свой продукт</button></div>' +
      filterHtml +
      '<div class="card">' + prodRows + '</div>' +
      (!n.basket.length ? '<div class="hint tc">Корзина пуста. Нажимай «+» у продуктов — приложение посчитает сумму и запишет её в расходы.</div>' : '');

    /* ---- protein value ---- */
    const top = n.products.map(function (p) { return { p: p, v: per10Protein(p) }; })
      .filter(function (x) { return x.v != null; })
      .sort(function (a, b) { return a.v - b.v; })
      .slice(0, 6);
    const valueHtml = top.length ? '<div class="card">' +
      '<div class="sec-head"><div class="sec-title"><i></i>Максимум белка за рубль</div></div>' +
      top.map(function (x, i) {
        return '<div class="value-row"><span class="num">' + (i + 1) + '</span><b>' + esc(x.p.name) + '</b><span>≈ ' + Math.round(x.v) + ' ₽ / 10 г белка</span></div>';
      }).join('') +
      '<div class="hint mt8">Считается по цене и белку в упаковке. Крупы и бобовые — чемпионы по цене, но растительный белок усваивается чуть хуже: сочетание с яйцами, творогом и курицей решает.</div>' +
      '</div>' : '';

    const noteHtml = '<div class="hint tc" style="padding:0 6px">' + esc(PU.PRICES_NOTE) + '</div>';

    return fbHtml + menuHtml + basketHtml + catalogHtml + valueHtml + noteHtml;
  }

  /* ---------- product sheet ---------- */
  function openProdSheet(prod) {
    const edit = !!prod;
    const cur = prod || { name: '', cat: 'protein', unit: '1 кг', price: '', pack: '', protein: '', fav: false };
    const catOpts = Object.keys(PU.FOOD_CATS).map(function (k) {
      return '<option value="' + k + '"' + (cur.cat === k ? ' selected' : '') + '>' + esc(PU.FOOD_CATS[k].label) + '</option>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="pr-name">Название</label><input class="input" id="pr-name" name="name" maxlength="60" placeholder="Например, Куриная грудка акция" value="' + esc(cur.name) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="pr-cat">Раздел</label><select class="input" id="pr-cat" name="cat">' + catOpts + '</select></div>' +
        '<div class="field"><label for="pr-unit">Единица</label><input class="input" id="pr-unit" name="unit" maxlength="20" placeholder="1 кг / 200 г / шт" value="' + esc(cur.unit) + '"></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="pr-price">Цена, ₽</label><input class="input" id="pr-price" name="price" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0" value="' + (cur.price !== '' && cur.price != null ? esc(cur.price) : '') + '"></div>' +
        '<div class="field"><label for="pr-pack">Вес упаковки, г</label><input class="input" id="pr-pack" name="pack" type="number" inputmode="decimal" min="0" step="1" placeholder="1000" value="' + (cur.pack ? esc(cur.pack) : '') + '"></div>' +
      '</div>' +
      '<div class="field"><label for="pr-protein">Белок, г на 100 г (необязательно)</label><input class="input" id="pr-protein" name="protein" type="number" inputmode="decimal" min="0" step="0.1" placeholder="0" value="' + (cur.protein ? esc(cur.protein) : '') + '"></div>' +
      '<div class="choices"><label class="choice"><input type="checkbox" name="fav"' + (cur.fav ? ' checked' : '') + '><span>' + ic('heart', 14) + ' Любимый продукт</span></label></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="nutrition:prod-del" data-id="' + esc(prod.id) + '">' + ic('trash', 16) + ' Удалить продукт</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Продукт' : 'Свой продукт',
      kicker: 'Питание',
      submitLabel: edit ? 'Сохранить' : 'Добавить',
      html: htmlStr,
      onSubmit: function (data) {
        const name = (data.name || '').trim();
        if (!name) { PU.ui.toast('Введи название продукта'); return false; }
        const price = Math.max(0, Number(String(data.price).replace(',', '.')) || 0);
        if (!(price > 0)) { PU.ui.toast('Введи цену больше нуля'); return false; }
        const pack = Math.max(0, Number(String(data.pack).replace(',', '.')) || 0);
        const protein = Math.max(0, Number(String(data.protein).replace(',', '.')) || 0);
        const obj = {
          name: name, cat: data.cat || 'protein', unit: (data.unit || 'шт').trim(), price: price,
          pack: pack, protein: protein, fav: !!data.fav
        };
        if (edit) { Object.assign(prod, obj); }
        else { obj.id = PU.uid('p'); st().nutrition.products.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Продукт обновлён' : 'Продукт добавлен', 'green');
      }
    });
  }

  /* ---------- actions ---------- */
  A['nutrition:filter'] = function (el) { ui().foodFilter = el.dataset.val; PU.render(); };
  A['nutrition:budget-change'] = function (el) {
    st().settings.foodBudget = Math.max(0, Math.round((Number(String(el.value).replace(',', '.')) || 0) * 100) / 100);
    S.save(); PU.render();
  };
  A['nutrition:menu-next'] = function () { ui().menuSeed = (ui().menuSeed || 0) + 1; PU.render(); };
  A['nutrition:menu-mode'] = function (el) { ui().menuMode = el.dataset.val; PU.render(); };
  A['nutrition:fav'] = function (el) {
    const p = prodById(el.dataset.id);
    if (!p) return;
    p.fav = !p.fav; S.save(); PU.render();
  };
  A['nutrition:add'] = function (el) {
    const p = prodById(el.dataset.id);
    if (!p) return;
    const arr = st().nutrition.basket;
    const b = basketEntry(p.id);
    if (b) b.qty += 1; else arr.push({ pid: p.id, qty: 1 });
    S.save(); PU.render();
    PU.ui.toast(p.name + ' — в корзине');
  };
  A['nutrition:inc'] = function (el) { const b = basketEntry(el.dataset.id); if (b) { b.qty += 1; S.save(); PU.render(); } };
  A['nutrition:dec'] = function (el) {
    const arr = st().nutrition.basket;
    const i = arr.findIndex(function (b) { return b.pid === el.dataset.id; });
    if (i < 0) return;
    if (arr[i].qty > 1) arr[i].qty -= 1; else arr.splice(i, 1);
    S.save(); PU.render();
  };
  A['nutrition:clear-basket'] = function () {
    if (!st().nutrition.basket.length) return;
    PU.ui.confirm('Очистить корзину? Продукты не попадут в расходы.', function () {
      st().nutrition.basket = []; S.save(); PU.render(); PU.ui.toast('Корзина очищена');
    }, { kicker: 'Питание', yes: 'Очистить' });
  };
  A['nutrition:checkout'] = function () {
    const arr = st().nutrition.basket;
    if (!arr.length) { PU.ui.toast('Корзина пуста'); return; }
    const total = Math.round(basketTotal() * 100) / 100;
    const names = arr.map(function (b) { const p = prodById(b.pid); return p ? p.name + ' ×' + b.qty : ''; }).filter(Boolean).join(', ');
    const cat = foodCat();
    st().budget.tx.unshift({
      id: PU.uid('tx'), type: 'expense', amount: total, cat: cat ? cat.id : null,
      date: PU.d.today(), note: ('Продукты: ' + names).slice(0, 120)
    });
    st().nutrition.basket = [];
    S.save(); PU.render();
    PU.ui.toast('Записано в расходы: ' + money(total), 'green');
  };
  A['nutrition:prod-new'] = function () { openProdSheet(null); };
  A['nutrition:prod-edit'] = function (el) { const p = prodById(el.dataset.id); if (p) openProdSheet(p); };
  A['nutrition:prod-del'] = function (el) {
    const id = el.dataset.id;
    const p = prodById(id);
    if (!p) return;
    PU.ui.confirm('Удалить «' + p.name + '» из каталога?', function () {
      const n = st().nutrition;
      n.products = n.products.filter(function (x) { return x.id !== id; });
      n.basket = n.basket.filter(function (b) { return b.pid !== id; });
      S.save(); PU.render(); PU.ui.toast('Продукт удалён');
    }, { kicker: 'Питание' });
  };

  PU.nutrition = { html: html, foodBudget: foodBudget, foodCat: foodCat, basketTotal: basketTotal };
})();

(function () {
  const KEY = 'plusultra.v1';
  const PU = window.PU = window.PU || {};

  /* ---------- dates ---------- */
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const WD_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const WD_FULL = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];

  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { const p = String(s).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function todayYmd() { return ymd(new Date()); }
  function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }
  function wdOf(s) { const g = parseYmd(s).getDay(); return g === 0 ? 7 : g; }
  function weekStart(s) { return addDays(s, 1 - wdOf(s)); }
  function daysInMonth(mk) { const p = mk.split('-').map(Number); return new Date(p[0], p[1], 0).getDate(); }
  function monthOf(s) { return String(s).slice(0, 7); }
  function monthName(mk) { const p = mk.split('-').map(Number); return MONTHS_NOM[p[1] - 1] + ' ' + p[0]; }
  function fmtDayMonth(s) { const d = parseYmd(s); return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()]; }
  function fmtFull(s) { const d = parseYmd(s); return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear(); }
  function wdName(s, short) { return short ? WD_SHORT[wdOf(s) - 1] : WD_FULL[wdOf(s) - 1]; }
  function weekIndex(s) { return Math.floor(diffDays('2026-01-05', weekStart(s)) / 7); }
  function plural(n, forms) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }
  function relDay(s) {
    const t = diffDays(todayYmd(), s);
    if (t === 0) return 'сегодня';
    if (t === 1) return 'завтра';
    if (t === -1) return 'вчера';
    if (t > 1 && t < 7) return 'через ' + t + ' ' + plural(t, ['день', 'дня', 'дней']);
    if (t < -1 && t > -7) return t * -1 + ' ' + plural(-t, ['день', 'дня', 'дней']) + ' назад';
    return fmtDayMonth(s);
  }

  PU.d = {
    pad2, ymd, parse: parseYmd, today: todayYmd, add: addDays, diff: diffDays, wd: wdOf,
    weekStart, daysInMonth, monthKey: monthOf, monthName, fmtDayMonth, fmtFull, wdName, weekIndex, plural, relDay,
    MONTHS_GEN, MONTHS_NOM, MONTHS_SHORT, WD_SHORT, WD_FULL
  };

  /* ---------- money ---------- */
  const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  PU.fmtMoney = function (n) {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    return nf.format(v).replace(/\u00A0/g, ' ') + ' ₽';
  };
  PU.fmtNum = function (n) { return nf.format(Number(n) || 0).replace(/\u00A0/g, ' '); };
  PU.uid = function (p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

  /* ---------- reference data ---------- */
  const PALETTE = ['#10a374', '#0e8f86', '#ff5c9a', '#e8387f', '#f2a33c', '#3b82b8', '#8a6cd9', '#e0603c'];
  const CAT_ICONS = ['cart', 'home', 'bus', 'book', 'heart', 'sparkles', 'phone', 'star', 'utensils', 'droplet', 'tag', 'leaf', 'shield', 'users', 'flame'];
  PU.PALETTE = PALETTE;
  PU.CAT_ICONS = CAT_ICONS;
  PU.FOOD_CATS = {
    protein: { label: 'Белок', icon: 'flame' },
    dairy: { label: 'Молочное', icon: 'droplet' },
    grain: { label: 'Крупы и хлеб', icon: 'leaf' },
    veg: { label: 'Овощи', icon: 'leaf' },
    fruit: { label: 'Фрукты', icon: 'heart' },
    pantry: { label: 'Запас', icon: 'tag' }
  };
  PU.AREAS = {
    room: { label: 'Комната', icon: 'home' },
    block: { label: 'Блок', icon: 'broom' },
    trash: { label: 'Мусор', icon: 'trash' },
    cook: { label: 'Готовка', icon: 'utensils' },
    other: { label: 'Другое', icon: 'sparkles' }
  };
  PU.HABIT_ICONS = [['book', 'Книга'], ['chat', 'Язык'], ['globe', 'Мир'], ['flame', 'Спорт'], ['droplet', 'Вода'], ['heart', 'Здоровье'], ['star', 'Цель'], ['leaf', 'Прогулка']];
  PU.EXAM_TYPES = ['не указано', 'зачёт', 'диф. зачёт', 'экзамен', 'курсовая'];
  PU.CLASS_KINDS = ['лекция', 'практика', 'семинар', 'лабораторная'];
  PU.PRICES_NOTE = 'Цены — ориентир по Воронежской области на ноябрь–декабрь 2026: средние потребительские цены Воронежстата и онлайн-каталоги Пятёрочки, Магнита, Ленты. В магазинах у дома может быть иначе — правь цену под себя.';

  /* ---------- defaults ---------- */
  function defaultProducts() {
    return [
      { id: 'p_eggs', name: 'Яйца куриные С1', cat: 'protein', unit: '10 шт', price: 101, pack: 550, protein: 12.7, fav: true },
      { id: 'p_chicken_fillet', name: 'Куриное филе (грудка)', cat: 'protein', unit: '1 кг', price: 499, pack: 1000, protein: 23.6, fav: false },
      { id: 'p_chicken_thigh', name: 'Куриное бедро / голень', cat: 'protein', unit: '1 кг', price: 315, pack: 1000, protein: 19, fav: true },
      { id: 'p_mintai', name: 'Минтай замороженный', cat: 'protein', unit: '1 кг', price: 340, pack: 1000, protein: 17, fav: false },
      { id: 'p_tuna', name: 'Тунец консервированный', cat: 'protein', unit: '185 г', price: 160, pack: 185, protein: 22, fav: false },
      { id: 'p_beans', name: 'Фасоль сухая', cat: 'protein', unit: '500 г', price: 110, pack: 500, protein: 22, fav: false },
      { id: 'p_lentils', name: 'Чечевица сухая', cat: 'protein', unit: '400 г', price: 135, pack: 400, protein: 24, fav: false },
      { id: 'p_peas', name: 'Горох сухой', cat: 'protein', unit: '800 г', price: 77, pack: 800, protein: 20, fav: false },
      { id: 'p_sunflower', name: 'Семечки подсолнечные', cat: 'protein', unit: '200 г', price: 130, pack: 200, protein: 20, fav: false },
      { id: 'p_nuts', name: 'Орехи грецкие', cat: 'protein', unit: '100 г', price: 170, pack: 100, protein: 15, fav: false },
      { id: 'p_cottage', name: 'Творог 5%', cat: 'dairy', unit: '200 г', price: 88, pack: 200, protein: 16, fav: true },
      { id: 'p_kefir', name: 'Кефир 1%', cat: 'dairy', unit: '1 л', price: 111, pack: 1000, protein: 3, fav: true },
      { id: 'p_milk', name: 'Молоко 2,5%', cat: 'dairy', unit: '1 л', price: 98, pack: 1000, protein: 3, fav: false },
      { id: 'p_sourcream', name: 'Сметана 15%', cat: 'dairy', unit: '200 г', price: 68, pack: 200, protein: 2.5, fav: false },
      { id: 'p_cheese', name: 'Сыр', cat: 'dairy', unit: '1 кг', price: 875, pack: 1000, protein: 24, fav: false },
      { id: 'p_yogurt', name: 'Йогурт натуральный', cat: 'dairy', unit: '150 г', price: 40, pack: 150, protein: 4, fav: false },
      { id: 'p_oat', name: 'Овсяные хлопья', cat: 'grain', unit: '500 г', price: 95, pack: 500, protein: 12, fav: true },
      { id: 'p_buckwheat', name: 'Гречка', cat: 'grain', unit: '1 кг', price: 74, pack: 1000, protein: 12.6, fav: true },
      { id: 'p_rice', name: 'Рис', cat: 'grain', unit: '1 кг', price: 78, pack: 1000, protein: 7, fav: false },
      { id: 'p_pasta', name: 'Макароны', cat: 'grain', unit: '500 г', price: 42, pack: 500, protein: 12, fav: false },
      { id: 'p_bread', name: 'Хлеб ржаной', cat: 'grain', unit: 'буханка 500 г', price: 50, pack: 500, protein: 7, fav: false },
      { id: 'p_potato', name: 'Картофель', cat: 'veg', unit: '1 кг', price: 40, pack: 1000, protein: 2, fav: false },
      { id: 'p_cabbage', name: 'Капуста белокочанная', cat: 'veg', unit: '1 кг', price: 36, pack: 1000, protein: 1.8, fav: false },
      { id: 'p_carrot', name: 'Морковь', cat: 'veg', unit: '1 кг', price: 41, pack: 1000, protein: 1.3, fav: false },
      { id: 'p_onion', name: 'Лук репчатый', cat: 'veg', unit: '1 кг', price: 49, pack: 1000, protein: 1.4, fav: false },
      { id: 'p_mix', name: 'Овощная смесь замороженная', cat: 'veg', unit: '400 г', price: 140, pack: 400, protein: 2.5, fav: true },
      { id: 'p_tomato', name: 'Помидоры / огурцы', cat: 'veg', unit: '1 кг', price: 185, pack: 1000, protein: 1, fav: false },
      { id: 'p_apple', name: 'Яблоки', cat: 'fruit', unit: '1 кг', price: 88, pack: 1000, protein: 0.4, fav: true },
      { id: 'p_banana', name: 'Бананы', cat: 'fruit', unit: '1 кг', price: 163, pack: 1000, protein: 1.5, fav: false },
      { id: 'p_oil', name: 'Масло растительное', cat: 'pantry', unit: '1 л', price: 157, pack: 1000, protein: 0, fav: false },
      { id: 'p_sugar', name: 'Сахар', cat: 'pantry', unit: '1 кг', price: 71, pack: 1000, protein: 0, fav: false },
      { id: 'p_salt', name: 'Соль', cat: 'pantry', unit: '1 кг', price: 20, pack: 1000, protein: 0, fav: false }
    ];
  }

  function defaultState() {
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      profile: { name: '', roommate: '', room: '', onboardingDone: false },
      settings: { foodBudget: 0 },
      budget: {
        incomePlan: 0,
        categories: [
          { id: 'cat_food', name: 'Продукты', icon: 'cart', color: '#10a374', limit: 0, w: 38 },
          { id: 'cat_dorm', name: 'Общежитие и быт', icon: 'home', color: '#0e8f86', limit: 0, w: 12 },
          { id: 'cat_transport', name: 'Транспорт', icon: 'bus', color: '#3b82b8', limit: 0, w: 8 },
          { id: 'cat_study', name: 'Учёба', icon: 'book', color: '#8a6cd9', limit: 0, w: 7 },
          { id: 'cat_health', name: 'Здоровье и красота', icon: 'heart', color: '#ff5c9a', limit: 0, w: 5 },
          { id: 'cat_fun', name: 'Кафе и досуг', icon: 'sparkles', color: '#e8387f', limit: 0, w: 10 },
          { id: 'cat_comm', name: 'Связь и интернет', icon: 'phone', color: '#f2a33c', limit: 0, w: 3 },
          { id: 'cat_save', name: 'Накопления', icon: 'star', color: '#0b6b50', limit: 0, w: 12 },
          { id: 'cat_other', name: 'Другое', icon: 'tag', color: '#5d766c', limit: 0, w: 5 }
        ],
        tx: []
      },
      nutrition: {
        products: defaultProducts(),
        basket: []
      },
      chores: {
        tasks: [
          { id: 'ch_trash', title: 'Вынести мусор', area: 'trash', days: [1, 4], assignee: 'alt', time: '19:00', note: '' },
          { id: 'ch_dishes', title: 'Помыть посуду', area: 'cook', days: [1, 2, 3, 4, 5, 6, 7], assignee: 'alt', time: '21:00', note: '' },
          { id: 'ch_cook', title: 'Готовка на день', area: 'cook', days: [3, 7], assignee: 'both', time: '17:00', note: '' },
          { id: 'ch_floor_room', title: 'Протереть полы в комнате', area: 'room', days: [6], assignee: 'both', time: '11:00', note: '' },
          { id: 'ch_clean_room', title: 'Уборка комнаты: пыль, вещи', area: 'room', days: [6], assignee: 'both', time: '12:00', note: '' },
          { id: 'ch_floor_block', title: 'Протереть полы в блоке', area: 'block', days: [7], assignee: 'alt', time: '11:00', note: '' },
          { id: 'ch_clean_block', title: 'Уборка блока: кухня, санузел', area: 'block', days: [7], assignee: 'both', time: '12:00', note: '' },
          { id: 'ch_laundry', title: 'Стирка', area: 'other', days: [6], assignee: 'me', time: '14:00', note: '' }
        ],
        log: {}
      },
      planner: {
        tasks: [],
        habits: [
          { id: 'h_read', title: 'Чтение', icon: 'book', minutes: 20, target: 5, log: [] },
          { id: 'h_kor', title: 'Корейский', icon: 'chat', minutes: 15, target: 5, log: [] }
        ]
      },
      study: {
        subjects: [
          { id: 's_math', name: 'Математический анализ', teacher: '', examType: 'не указано', color: '#10a374', requirements: '' },
          { id: 's_algebra', name: 'Алгебра и геометрия', teacher: '', examType: 'не указано', color: '#0e8f86', requirements: '' },
          { id: 's_dm', name: 'Дискретная математика', teacher: '', examType: 'не указано', color: '#ff5c9a', requirements: '' },
          { id: 's_prog', name: 'Программирование', teacher: '', examType: 'не указано', color: '#8a6cd9', requirements: '' },
          { id: 's_ped', name: 'Педагогика', teacher: '', examType: 'не указано', color: '#e8387f', requirements: '' },
          { id: 's_psy', name: 'Психология', teacher: '', examType: 'не указано', color: '#f2a33c', requirements: '' }
        ],
        classes: [],
        homework: [],
        exams: [],
        holidays: [
          { id: 'hol_newyear', name: 'Новогодние каникулы', start: '2027-01-01', end: '2027-01-08' }
        ]
      },
      calendar: { events: [] },
      notes: [],
      lists: [
        { id: 'l_dorm', title: 'Покупки для быта', items: [
          { id: 'li_1', text: 'Средство для мытья полов (≈ 140 ₽)', done: false },
          { id: 'li_2', text: 'Стиральный порошок, 1 кг (≈ 220 ₽)', done: false },
          { id: 'li_3', text: 'Мыло хозяйственное (≈ 70 ₽)', done: false },
          { id: 'li_4', text: 'Туалетная бумага, рулон (≈ 20 ₽)', done: false }
        ] },
        { id: 'l_books', title: 'Книги к прочтению', items: [] }
      ]
    };
  }

  /* ---------- storage ---------- */
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function fill(def, src) {
    if (Array.isArray(def)) return Array.isArray(src) ? src : def;
    if (isObj(def)) {
      if (!isObj(src)) return def;
      const out = {};
      Object.keys(def).forEach((k) => { out[k] = k in src ? fill(def[k], src[k]) : def[k]; });
      Object.keys(src).forEach((k) => { if (!(k in out)) out[k] = src[k]; });
      return out;
    }
    return src === undefined ? def : src;
  }

  function migrate(st) {
    if (st && st.planner && Array.isArray(st.planner.habits)) {
      st.planner.habits.forEach(function (h) {
        if (h && h.id === 'h_eng') {
          h.id = 'h_kor';
          if (h.title === 'Английский') h.title = 'Корейский';
        }
      });
    }
    return st;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const saved = JSON.parse(raw);
      if (!isObj(saved)) return defaultState();
      return migrate(fill(defaultState(), saved));
    } catch (e) {
      console.warn('Не удалось прочитать сохранённые данные', e);
      return defaultState();
    }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(PU.state));
      return true;
    } catch (e) {
      console.warn('Не удалось сохранить', e);
      if (PU.ui && PU.ui.toast) PU.ui.toast('Не получилось сохранить данные на устройстве');
      return false;
    }
  }
  function hydrate(obj) { PU.state = migrate(fill(defaultState(), obj || {})); return PU.state; }
  function reset() { PU.state = defaultState(); save(); return PU.state; }

  /* ---------- demo ---------- */
  function demoState() {
    const st = defaultState();
    const t = todayYmd();
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth(), dayNum = now.getDate();
    const dd = (back) => ymd(new Date(y, m, Math.max(1, dayNum - back)));
    const plus = (n) => addDays(t, n);

    st.profile = { name: 'Аня', roommate: 'Даша', room: 'общежитие №3, блок 12', onboardingDone: true };
    st.budget.incomePlan = 12000;
    const limits = { cat_food: 4600, cat_dorm: 1400, cat_transport: 900, cat_study: 800, cat_health: 600, cat_fun: 1200, cat_comm: 400, cat_save: 1500, cat_other: 600 };
    st.budget.categories.forEach((c) => { c.limit = limits[c.id] || 0; });
    st.budget.tx = [
      { id: 'tx_1', date: dd(6), type: 'income', amount: 4000, cat: null, note: 'Стипендия' },
      { id: 'tx_2', date: dd(5), type: 'income', amount: 8000, cat: null, note: 'Помощь родителей' },
      { id: 'tx_3', date: dd(5), type: 'expense', amount: 500, cat: 'cat_dorm', note: 'Общежитие' },
      { id: 'tx_4', date: dd(4), type: 'expense', amount: 300, cat: 'cat_comm', note: 'Связь и интернет' },
      { id: 'tx_5', date: dd(4), type: 'expense', amount: 250, cat: 'cat_study', note: 'Тетради и ручки' },
      { id: 'tx_6', date: dd(3), type: 'expense', amount: 300, cat: 'cat_transport', note: 'Проездной' },
      { id: 'tx_7', date: dd(2), type: 'expense', amount: 1450, cat: 'cat_food', note: 'Пятёрочка: продукты на неделю' },
      { id: 'tx_8', date: dd(2), type: 'expense', amount: 380, cat: 'cat_health', note: 'Шампунь и зубная паста' },
      { id: 'tx_9', date: dd(2), type: 'expense', amount: 1000, cat: 'cat_save', note: 'Отложила в копилку' },
      { id: 'tx_10', date: dd(1), type: 'expense', amount: 450, cat: 'cat_fun', note: 'Кино с Дашей' },
      { id: 'tx_11', date: dd(0), type: 'expense', amount: 620, cat: 'cat_food', note: 'Рынок: овощи и фрукты' }
    ];
    st.nutrition.basket = [
      { pid: 'p_eggs', qty: 1 },
      { pid: 'p_buckwheat', qty: 1 },
      { pid: 'p_chicken_thigh', qty: 1 },
      { pid: 'p_apple', qty: 1 }
    ];
    st.chores.log = {};
    st.chores.log[dd(1)] = ['ch_dishes', 'ch_trash'];
    st.planner.tasks = [
      { id: 'pt_1', date: t, time: '18:00', title: 'Прочитать 20 страниц', done: true },
      { id: 'pt_2', date: t, time: '19:30', title: 'Повторить формулы по матанализу', done: false },
      { id: 'pt_3', date: t, time: '21:00', title: 'Корейский: 15 минут слов', done: false },
      { id: 'pt_4', date: plus(1), time: '12:00', title: 'Сдать конспект по педагогике', done: false },
      { id: 'pt_5', date: plus(2), time: '', title: 'Записаться в библиотеку', done: false }
    ];
    st.planner.habits[0].log = [dd(3), dd(2), dd(1), t];
    st.planner.habits[1].log = [dd(2), dd(1)];

    st.study.subjects = [
      { id: 's_math', name: 'Математический анализ', teacher: 'Смирнова Елена Викторовна', examType: 'экзамен', color: '#10a374', requirements: 'Знать определения предела и производной, уметь решать задачи из списка №1–40. Допуск — сданные коллоквиумы.' },
      { id: 's_algebra', name: 'Алгебра и геометрия', teacher: 'Кузнецов Андрей Сергеевич', examType: 'зачёт', color: '#0e8f86', requirements: 'Защитить три индивидуальных задания, знать теорию по билетам.' },
      { id: 's_dm', name: 'Дискретная математика', teacher: 'Орлова Наталья Игоревна', examType: 'зачёт', color: '#ff5c9a', requirements: 'Графы, комбинаторика, логика. Контрольная №2 — обязательна.' },
      { id: 's_prog', name: 'Программирование', teacher: 'Белов Дмитрий Олегович', examType: 'диф. зачёт', color: '#8a6cd9', requirements: 'Лабораторные 1–6 и итоговый мини-проект на Python.' },
      { id: 's_ped', name: 'Педагогика', teacher: 'Иванова Марина Петровна', examType: 'зачёт', color: '#e8387f', requirements: 'Эссе о мотивации учения и защита фрагмента урока.' },
      { id: 's_psy', name: 'Психология', teacher: 'Лебедева Ольга Николаевна', examType: 'зачёт', color: '#f2a33c', requirements: 'Конспект по возрастной психологии, тест.' }
    ];
    st.study.classes = [
      { id: 'c_1', subjectId: 's_math', day: 1, start: '09:00', end: '10:30', room: 'ауд. 201', kind: 'лекция' },
      { id: 'c_2', subjectId: 's_algebra', day: 1, start: '10:45', end: '12:15', room: 'ауд. 305', kind: 'практика' },
      { id: 'c_3', subjectId: 's_prog', day: 2, start: '09:00', end: '10:30', room: 'комп. класс 112', kind: 'лабораторная' },
      { id: 'c_4', subjectId: 's_ped', day: 2, start: '12:30', end: '14:00', room: 'ауд. 410', kind: 'лекция' },
      { id: 'c_5', subjectId: 's_dm', day: 3, start: '09:00', end: '10:30', room: 'ауд. 201', kind: 'лекция' },
      { id: 'c_6', subjectId: 's_psy', day: 3, start: '10:45', end: '12:15', room: 'ауд. 208', kind: 'семинар' },
      { id: 'c_7', subjectId: 's_math', day: 4, start: '09:00', end: '10:30', room: 'ауд. 305', kind: 'практика' },
      { id: 'c_8', subjectId: 's_prog', day: 4, start: '12:30', end: '14:00', room: 'комп. класс 112', kind: 'лабораторная' },
      { id: 'c_9', subjectId: 's_algebra', day: 5, start: '09:00', end: '10:30', room: 'ауд. 201', kind: 'лекция' },
      { id: 'c_10', subjectId: 's_dm', day: 5, start: '10:45', end: '12:15', room: 'ауд. 305', kind: 'практика' }
    ];
    st.study.homework = [
      { id: 'hw_1', subjectId: 's_math', text: 'Решить задачи №12–20 из сборника', due: plus(1), done: false },
      { id: 'hw_2', subjectId: 's_ped', text: 'Конспект по теме «Мотивация учения»', due: t, done: false },
      { id: 'hw_3', subjectId: 's_prog', text: 'Лабораторная №5: сортировки', due: plus(4), done: false },
      { id: 'hw_4', subjectId: 's_dm', text: 'Контрольная №2, вариант 3', due: dd(2), done: true }
    ];
    st.study.exams = [
      { id: 'ex_1', subjectId: 's_ped', kind: 'зачёт', date: plus(4), time: '10:00', place: 'ауд. 410', notes: 'Принести эссе и конспект урока', done: false },
      { id: 'ex_2', subjectId: 's_algebra', kind: 'зачёт', date: plus(12), time: '09:00', place: 'ауд. 305', notes: '', done: false },
      { id: 'ex_3', subjectId: 's_math', kind: 'экзамен', date: plus(16), time: '10:00', place: 'ауд. 201', notes: 'Допуск — зачёт по коллоквиуму', done: false }
    ];
    st.calendar.events = [
      { id: 'ev_1', date: plus(1), time: '16:00', title: 'Встреча с куратором', kind: 'study', note: 'Обсудить практику' },
      { id: 'ev_2', date: plus(5), time: '18:30', title: 'Кино с соседкой', kind: 'personal', note: '' },
      { id: 'ev_3', date: dd(2), time: '', title: 'Оплатить общежитие', kind: 'event', note: '' }
    ];
    st.notes = [
      { id: 'n_1', title: 'Идеи для уроков информатики', body: '1. Игра «Алгоритмы в жизни»: ребята объясняют, как заварить чай, по шагам.\n2. Разбор задачи про робота на клетчатом поле.\n3. Мини-проект: «Мой первый сайт» за два урока.\n4. Проверочная в формате квеста.', updatedAt: Date.now() - 86400000 * 2, pinned: true },
      { id: 'n_2', title: 'Книги и ресурсы по педагогике', body: '— «Педагогическая психология»: главы про мотивацию\n— Статьи на «Педсовете» о молодом учителе\n— Задачник по дискретной математике (список от Орловой)', updatedAt: Date.now() - 86400000 * 5, pinned: false }
    ];
    st.lists[1].items = [
      { id: 'li_b1', text: '«Маленький принц» — Антуан де Сент-Экзюпери', done: false },
      { id: 'li_b2', text: '«Педагогическая поэма» — Антон Макаренко', done: false },
      { id: 'li_b3', text: '«Гарри Поттер и философский камень»', done: true }
    ];
    return st;
  }

  PU.store = {
    KEY, load, save, hydrate, reset, demoState, defaultState, defaultProducts, fill
  };
})();

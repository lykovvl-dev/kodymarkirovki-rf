/*!
 * Консьерж «Автопомощник Владимира» для кодымаркировки.рф
 * Ванильный JS, без бэкенда, без ключей, без сторонних сервисов.
 * Данные посетителя никуда не отправляются: заявка собирается в текст
 * и открывается в WhatsApp у самого посетителя.
 *
 * ===== КАК РЕДАКТИРОВАТЬ =====
 * KB      — база ответов: { id, title?, keys: [...], answer: "HTML" }.
 *           keys — начала слов (основы) или фразы; опечатки в 1 букву прощаются.
 * TIERS   — тарифная сетка (как на сайте).
 * QUICK   — быстрые кнопки.
 * Чтобы позже подключить живой ИИ, замените функцию findAnswer(text).
 * Отступ снизу (bottom: 20px) — без плашки deed.page (сборка для REG.RU).
 */
(function () {
  "use strict";
  if (window.__kmcLoaded) return;
  window.__kmcLoaded = true;

  // ---------- НАСТРОЙКИ ----------
  var PHONE = "79241678008";
  var PHONE_HUMAN = "+7 924 167-80-08";
  var WA_PREFIX = "Здравствуйте Владимир, хочу заказать маркировку на товар";
  var GREET_DELAY_MS = 15000; // предложение: было 5000

  // ---------- ТАРИФЫ (с сайта) ----------
  var TIERS = [
    { from: 100, to: 199, rate: 35, label: "100 – 199" },
    { from: 200, to: 499, rate: 25, label: "200 – 499" },
    { from: 500, to: 999, rate: 22, label: "500 – 999" },
    { from: 1000, to: 2999, rate: 20, label: "1 000 – 2 999" },
    { from: 3000, to: 4999, rate: 17.5, label: "3 000 – 4 999" },
    { from: 5000, to: 10000, rate: 15.5, label: "5 000 – 10 000" },
    { from: 10001, to: Infinity, rate: 14.5, label: "от 10 000" }
  ];

  function priceTable() {
    return "<div class='tbl'>" + TIERS.map(function (t) {
      return "<div><span>" + t.label + "</span><b>" + fmt(t.rate) + " ₽</b></div>";
    }).join("") + "</div>";
  }

  // ---------- БАЗА ОТВЕТОВ (только факты с сайта и листовки) ----------
  var KB = [
    { id: "price", title: "Цены",
      keys: ["цен", "стоим", "стоит", "сколько стоит", "прайс", "тариф", "расцен", "почем", "руб", "₽", "деньг", "дорог", "дешев", "оплат", "бюджет", "входит в цен", "в цену"],
      answer: function () {
        return "Цена зависит от количества кодов — <b>чем больше кодов, тем ниже цена</b>:" + priceTable() +
          "Цена указана за 1 код. <b>В цену кода входит:</b> описание товара в Честном ЗНАКе, разрешительная документация, УПД от импортёра.<br><br>Хотите, посчитаю сумму? Просто напишите, сколько кодов нужно (например, <b>1500</b>).";
      }, actions: ["calc", "lead"] },
    { id: "time", title: "Сроки",
      keys: ["срок", "сколько дней", "как долго", "долго", "быстро", "быстр", "когда", "время", "дней", "дня", "недел", "успе", "скорост", "сроч"],
      answer: "По информации на сайте <b>весь цикл занимает 3–5 дней</b>: регистрация в Честном ЗНАКЕ, документы, коды — и товар можно продавать.<br><br>Точный срок для вашего товара подтвердит Владимир.",
      actions: ["lead", "wa"] },
    { id: "services", title: "Что входит",
      keys: ["услуг", "что входит", "что делает", "чем занима", "под ключ", "помоч", "помог", "делаете", "предлага", "цикл", "весь цикл"],
      answer: "Берём на себя весь цикл — <b>вы продаёте, мы маркируем</b>:<ul><li><b>Регистрация в Честном ЗНАКЕ</b> — заведём вас в системе и настроим всё для работы с кодами;</li><li><b>Коды маркировки</b> от 14,5 ₽: в цену кода входит описание товара в Честном ЗНАКЕ, разрешительная документация и УПД от импортёра;</li><li><b>Сертификация товара</b> — оформление берём на себя, отдельные подрядчики не нужны;</li><li><b>Автоматизация</b> — без ручной рутины: коды, учёт и данные идут сами.</li></ul>",
      actions: ["price", "lead"] },
    { id: "reg", keys: ["регистр", "зарегистр", "завести", "личный кабинет", "кабинет", "подключ", "эцп", "подпис"],
      answer: "<b>Регистрация в Честном ЗНАКЕ</b> входит в услугу: заведём вас в системе и настроим всё для работы с кодами.<br><br>Что именно понадобится от вас — подскажет Владимир.",
      actions: ["lead", "wa"] },
    { id: "upd", keys: ["упд", "документ", "накладн", "передаточн", "эдо", "отгруз", "описан товара"],
      answer: "<b>УПД от импортёра</b> и <b>описание товара в Честном ЗНАКЕ</b> входят в цену кода. Разрешительная документация — тоже.",
      actions: ["lead", "wa"] },
    { id: "cert", keys: ["сертиф", "декларац", "соответств", "разрешит"],
      answer: "<b>Разрешительная документация</b> входит в цену кода. Сертификацию товара тоже берём на себя, отдельные подрядчики не нужны.<br><br>Что нужно именно для вашего товара — уточнит Владимир.",
      actions: ["lead", "wa"] },
    { id: "auto", keys: ["автоматиз", "учет", "рутин", "программ", "1с"],
      answer: "<b>Автоматизация процессов</b>: без ручной рутины — коды, учёт и данные идут сами. Детали под ваш магазин обсудите с Владимиром.",
      actions: ["wa"] },
    { id: "cats", title: "Что маркируем",
      keys: ["что маркир", "категор", "товар", "одежд", "обув", "косметик", "шуб", "мех", "игрушк", "шин", "покрышк", "постельн", "бель", "купальн", "носк", "джинс", "детск", "дух", "парфюм", "туалетн", "велосипед", "фотоаппарат", "фототовар", "куртк", "плать", "футболк", "кроссовк", "пиджак", "рубаш", "сапог", "туфл"],
      answer: "Маркируем:<div class='chips-static'>Одежда · Обувь · Косметика · Шубы · Игрушки · Шины и покрышки · Постельное бельё · Купальные принадлежности · Носки · Нижнее бельё · Джинсы · Детская одежда · Духи и туалетная вода · Велосипеды · Фотоаппараты</div>Если вашего товара нет в списке — спросите Владимира.",
      actions: ["calc", "lead"] },
    { id: "steps", title: "Как работаем",
      keys: ["как работ", "этап", "шаг", "порядок", "процесс", "с чего начать", "начать", "как заказ", "заказать", "схема"],
      answer: "Четыре шага до маркированного товара:<ol><li><b>Заявка</b> — пишете в мессенджер, что и сколько нужно маркировать.</li><li><b>Документы</b> — регистрируем в Честном ЗНАКЕ, помогаем с сертификацией и УПД.</li><li><b>Коды</b> — получаете коды по цене от 14,5 ₽ и готовую схему работы.</li><li><b>Продажи</b> — товар можно продавать. Весь цикл занимает 3–5 дней.</li></ol>Могу прямо сейчас собрать заявку.",
      actions: ["lead"] },
    { id: "clients", title: "Клиенты",
      keys: ["клиент", "отзыв", "кто уже", "доверя", "работали с", "пример", "кейс", "магазин"],
      answer: "Нам доверяют бренды и магазины: Торговый дом Ридо, Подиум (ТЦ ЦУМ), Меховой салон ВАНДА, магазин SOVAGE, магазин МАХЫС, ВИ ТОП, Мир Футбола, ВАСА, MISO, магазин ДАРХАН.<br><br>Опыт работы с маркировкой — <b>5+ лет</b>.",
      actions: ["lead"] },
    { id: "exp", keys: ["опыт", "давно", "сколько лет", "надежн", "довер"],
      answer: "Работаем с маркировкой <b>5+ лет</b> и знаем, где она ломается.",
      actions: ["lead"] },
    { id: "who", keys: ["кому", "импорт", "производ", "ип", "ооо", "юрлиц", "розниц", "продав", "селлер", "маркетплейс"],
      answer: "Работаем с <b>импортёрами и производителями</b>, помогаем и магазинам, которым нужно ввести товар в оборот или закрыть маркировку под ключ. Опишите свою ситуацию — Владимир подскажет, с чего начать.",
      actions: ["lead", "wa"] },
    { id: "contacts", title: "Контакты",
      keys: ["контакт", "телефон", "номер", "позвон", "звон", "связ", "ватсап", "whatsapp", "вацап", "вотсап", "телеграм", "telegram", "тг", "написать", "владимир", "человек", "менеджер", "оператор", "живой"],
      answer: "Живой человек — Владимир:<br>WhatsApp и Telegram: <b>" + PHONE_HUMAN + "</b><br>Сайт: кодымаркировки.рф",
      actions: ["wa", "tg"] },
    { id: "city", keys: ["город", "якутск", "регион", "приех", "доставк", "удален", "дистанц", "офис", "адрес", "росси", "рф", "по всей", "другом город", "из регион"],
      answer: "<b>Работаем по всей России.</b> База в Якутске — заявки принимаем из любого региона. Напишите, что и откуда нужно маркировать. WhatsApp: <b>" + PHONE_HUMAN + "</b>.",
      actions: ["wa", "lead"] },
    { id: "small", keys: ["мало", "немного", "меньше 100", "штучн", "пару", "несколько штук", "минимал", "минимум", "от скольки"],
      answer: "Тарифная сетка на сайте начинается с партии <b>100 кодов</b> (35 ₽ за код). Если нужно меньше — уточните условия у Владимира.",
      actions: ["wa", "calc"] },
    { id: "dm", title: "Что такое DataMatrix",
      keys: ["datamatrix", "дата матрикс", "датаматрикс", "матрикс", "что такое код", "код маркир", "qr", "штрихкод", "штрих код", "этикетк", "наклейк", "бирк"],
      answer: "<b>DataMatrix</b> — двумерный штрихкод, который наносят на каждую единицу маркируемого товара (на упаковку, ярлык или этикетку). Код уникален для каждой вещи, по нему движение товара фиксируется в системе «Честный ЗНАК».<br><br><span class='src'>Источник: Постановление Правительства РФ № 1956, Роспотребнадзор.</span>",
      actions: ["price", "lead"] },
    { id: "why", title: "Зачем маркировка",
      keys: ["зачем", "обязател", "нужна ли", "надо ли", "закон", "честный знак", "честныи знак", "честном знаке", "что такое маркир", "без маркир", "можно ли продавать"],
      answer: "Для товаров лёгкой промышленности (одежда, бельё и др.) маркировка в «Честном ЗНАКЕ» обязательна с 2021 года: товар без кода маркировки продавать нельзя. Обязательные товарные группы и сроки лучше сверять на честныйзнак.рф.<br><br><span class='src'>Источник: Роспотребнадзор, Постановление Правительства РФ № 1956.</span>",
      actions: ["services", "lead"] },
    { id: "fine", title: "Штрафы",
      keys: ["штраф", "наказан", "ответствен", "коап", "проверк", "конфиск", "санкц", "накажут"],
      answer: "За производство, ввод в оборот и продажу товара без обязательной маркировки предусмотрена ответственность по <b>статье 15.12 КоАП РФ</b> — штрафы и конфискация товара. Размер зависит от нарушения и от того, кто нарушил (организация, должностное лицо, ИП). Точные суммы смотрите в тексте статьи.<br><br><span class='src'>Это справка, не юридическая консультация.</span>",
      actions: ["services", "lead"] },
    { id: "hello", keys: ["привет", "здравств", "добрый", "доброе", "хай", "hello", "hi"],
      answer: "Здравствуйте! Я автопомощник Владимира. Подскажу цены и сроки, посчитаю стоимость кодов или соберу заявку. Что вас интересует?",
      actions: ["price", "calc", "lead"] },
    { id: "thanks", keys: ["спасиб", "благодар", "понятно", "ок", "хорошо"],
      answer: "Пожалуйста! Если будут вопросы — пишите сюда или Владимиру в WhatsApp.",
      actions: ["lead", "wa"] }
  ];

  var QUICK = [
    { label: "💰 Цены", kb: "price" },
    { label: "🧮 Посчитать стоимость", act: "calc" },
    { label: "⏱ Сроки", kb: "time" },
    { label: "📦 Что входит", kb: "services" },
    { label: "👕 Что маркируем", kb: "cats" },
    { label: "🪜 Как работаем", kb: "steps" },
    { label: "❓ Что такое DataMatrix", kb: "dm" },
    { label: "⚖️ Штрафы", kb: "fine" },
    { label: "📝 Оставить заявку", act: "lead" },
    { label: "💬 Живой человек", kb: "contacts" }
  ];

  var ACTIONS = {
    calc: "🧮 Посчитать стоимость",
    lead: "📝 Оставить заявку",
    wa: "💬 Написать в WhatsApp",
    tg: "✈️ Telegram",
    price: "💰 Цены",
    services: "📦 Что входит",
    skip: "Пропустить"
  };

  // ---------- УТИЛИТЫ ----------
  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    return r.toLocaleString("ru-RU", { minimumFractionDigits: r % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s).toLowerCase().replace(/ё/g, "е").replace(/й/g, "и")
      .replace(/[^a-zа-я0-9₽\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function tierFor(q) {
    for (var i = 0; i < TIERS.length; i++) if (q >= TIERS[i].from && q <= TIERS[i].to) return TIERS[i];
    return null;
  }
  function parseQty(text) {
    var t = String(text).toLowerCase().replace(/(\d)[\s\u00a0.](?=\d{3}\b)/g, "$1");
    var m = t.match(/(\d+(?:[.,]\d+)?)\s*(тыс\w*|т\b|k\b|к\b)?/);
    if (!m) return null;
    var v = parseFloat(m[1].replace(",", "."));
    if (m[2]) v = v * 1000;
    v = Math.round(v);
    return v > 0 ? v : null;
  }
  function waLink(text) { return "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(text); }

  // ---------- ПОИСК ПО БАЗЕ (заменить на ИИ при желании) ----------
  function findAnswer(text) {
    var t = norm(text);
    if (!t) return null;
    var tokens = t.split(" ");
    var best = null, bestScore = 0;
    KB.forEach(function (e) {
      var score = 0;
      e.keys.forEach(function (k) {
        var key = norm(k) || k;
        if (key.indexOf(" ") >= 0) { if (t.indexOf(key) >= 0) score += key.length + 3; return; }
        for (var i = 0; i < tokens.length; i++) {
          var w = tokens[i];
          if (w.indexOf(key) === 0 && (key.length >= 3 || w === key)) { score += key.length; break; }
          if (key.length >= 4 && w.length >= 4) {
            var part = w.slice(0, key.length);
            if (lev(part, key) <= 1 && key.length >= 5) { score += key.length - 1; break; }
            if (key.length >= 4 && lev(w, key) <= 1) { score += key.length - 1; break; }
          }
        }
      });
      if (score > bestScore) { bestScore = score; best = e; }
    });
    return bestScore >= 3 ? best : null;
  }

  // ---------- СТИЛИ ----------
  var CSS = "\
:host{all:initial}\
*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}\
.launch{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 40px);padding:14px 22px 14px 14px;border:2px solid #0a0a0a;border-radius:999px;background:#ffeb00;color:#0a0a0a;font-size:17px;font-weight:800;line-height:1.2;text-align:left;cursor:pointer;box-shadow:0 14px 40px rgba(10,10,10,.22);animation:kmc-pulse 2.4s infinite;transition:transform .2s}\
.launch:hover{transform:translateY(-3px)}\
.launch .hand{flex:none;width:46px;height:46px;border-radius:50%;background:#0a0a0a;display:flex;align-items:center;justify-content:center;font-size:24px;animation:kmc-wave 2.4s ease-in-out infinite;transform-origin:70% 70%}\
.launch small{display:block;font-size:12.5px;font-weight:600;opacity:.75;margin-top:2px}\
@keyframes kmc-pulse{0%{box-shadow:0 14px 40px rgba(10,10,10,.22),0 0 0 0 rgba(255,235,0,.7)}70%{box-shadow:0 14px 40px rgba(10,10,10,.22),0 0 0 16px rgba(255,235,0,0)}100%{box-shadow:0 14px 40px rgba(10,10,10,.22),0 0 0 0 rgba(255,235,0,0)}}\
@keyframes kmc-wave{0%,60%,100%{transform:rotate(0)}10%,30%{transform:rotate(16deg)}20%,40%{transform:rotate(-10deg)}}\
.greet{position:fixed;right:20px;bottom:104px;z-index:2147483001;width:300px;max-width:calc(100vw - 40px);padding:16px 36px 16px 16px;background:#fff;color:#0a0a0a;border:1px solid rgba(0,0,0,.1);border-radius:20px 20px 6px 20px;box-shadow:0 18px 50px rgba(10,10,10,.18);font-size:15px;line-height:1.45;cursor:pointer;animation:kmc-in .35s cubic-bezier(.2,.7,.2,1)}\
.greet b{display:block;margin-bottom:4px}\
.x{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;border-radius:50%;background:rgba(0,0,0,.06);color:#0a0a0a;font-size:18px;line-height:28px;cursor:pointer;padding:0}\
.panel{position:fixed;right:20px;bottom:20px;z-index:2147483002;width:400px;height:min(640px,calc(100vh - 40px));display:flex;flex-direction:column;background:#f6f6f3;color:#0a0a0a;border:1px solid rgba(0,0,0,.1);border-radius:26px;overflow:hidden;box-shadow:0 30px 80px rgba(10,10,10,.28);animation:kmc-in .3s cubic-bezier(.2,.7,.2,1)}\
@keyframes kmc-in{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}\
.head{flex:none;display:flex;align-items:center;gap:12px;padding:14px 14px 14px 16px;background:#ffeb00;border-bottom:1px solid rgba(0,0,0,.08)}\
.ava{flex:none;width:42px;height:42px;border-radius:14px;background:#0a0a0a;color:#ffeb00;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px}\
.ttl{flex:1;min-width:0}.ttl b{display:block;font-size:16px}.ttl span{display:block;font-size:12.5px;font-weight:600;opacity:.75;line-height:1.3}\
.close{flex:none;width:38px;height:38px;border:0;border-radius:50%;background:rgba(0,0,0,.1);font-size:22px;cursor:pointer;color:#0a0a0a}\
.log{flex:1;overflow-y:auto;padding:16px 14px 8px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}\
.msg{max-width:88%;padding:11px 14px;border-radius:18px;font-size:14.5px;line-height:1.5;word-wrap:break-word}\
.bot{align-self:flex-start;background:#fff;border:1px solid rgba(0,0,0,.07);border-bottom-left-radius:6px;box-shadow:0 4px 14px rgba(10,10,10,.04)}\
.me{align-self:flex-end;background:#0a0a0a;color:#fff;border-bottom-right-radius:6px}\
.msg ul,.msg ol{margin:6px 0 0;padding-left:20px}.msg li{margin:3px 0}\
.tbl{margin:8px 0;border:1px solid rgba(0,0,0,.08);border-radius:12px;overflow:hidden}\
.tbl div{display:flex;justify-content:space-between;padding:6px 10px;font-size:14px}.tbl div:nth-child(odd){background:rgba(255,235,0,.18)}\
.chips-static{margin:6px 0;font-weight:600}\
.src{font-size:12px;color:#5c5c5c}\
.sum{margin-top:8px;padding:10px 12px;border-radius:14px;background:#ffeb00;font-weight:700}\
.sum .big{font-size:24px;font-weight:900;letter-spacing:-.02em}\
.note{font-size:12.5px;color:#5c5c5c;margin-top:6px}\
.acts{align-self:flex-start;display:flex;flex-wrap:wrap;gap:6px;max-width:100%}\
.chip,.btn{border:1.5px solid rgba(0,0,0,.14);background:#fff;color:#0a0a0a;border-radius:999px;padding:8px 13px;font-size:13.5px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;line-height:1.2}\
.chip:hover{border-color:#0a0a0a}\
.btn{background:#25d366;border-color:#25d366;color:#fff;padding:11px 16px;font-size:14.5px}\
.btn.y{background:#ffeb00;border-color:#0a0a0a;color:#0a0a0a}\
.quick{flex:none;display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-top:1px solid rgba(0,0,0,.06);scrollbar-width:none}.quick::-webkit-scrollbar{display:none}\
.quick .chip{flex:none;white-space:nowrap}\
form{flex:none;display:flex;gap:8px;padding:10px 12px 12px;background:#fff;border-top:1px solid rgba(0,0,0,.06)}\
input{flex:1;min-width:0;height:46px;padding:0 16px;border:1.5px solid rgba(0,0,0,.14);border-radius:999px;font-size:16px;outline:none;background:#f6f6f3;color:#0a0a0a}\
input:focus{border-color:#0a0a0a;background:#fff}\
.send{flex:none;width:46px;height:46px;border:0;border-radius:50%;background:#0a0a0a;color:#ffeb00;font-size:20px;cursor:pointer}\
.foot{flex:none;text-align:center;font-size:11.5px;color:#5c5c5c;padding:0 12px 10px;background:#fff}\
.foot a{color:#0a0a0a;font-weight:700}\
.hidden{display:none!important}\
@media(max-width:600px){\
.launch{display:none!important} /* предложение: на телефоне кнопку заменяет нижняя панель сайта */\
.launch .hand{width:38px;height:38px;font-size:20px}\
.launch small{font-size:11.5px}\
.greet{right:12px;bottom:134px;max-width:calc(100vw - 24px)}\
.panel{inset:0;right:0;bottom:0;width:100%;height:100%;height:100dvh;border-radius:0;border:0}\
.msg{max-width:92%}\
.foot{padding-bottom:58px}\
}\
@media(prefers-reduced-motion:reduce){.launch,.launch .hand,.greet,.panel{animation:none!important}}\
";

  // ---------- РАЗМЕТКА ----------
  var host = document.createElement("div");
  host.id = "kmc-concierge";
  var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  root.innerHTML = "<style>" + CSS + "</style>" +
    "<button class='launch' type='button' aria-label='Открыть автопомощника: быстрый расчёт по маркировке'>" +
      "<span class='hand' aria-hidden='true'>👋</span>" +
      "<span>Нужен быстрый расчёт по маркировке?<small>Нажмите — ответ сразу</small></span></button>" +
    "<div class='greet hidden' role='status'><button class='x' type='button' aria-label='Закрыть'>×</button>" +
      "<b>Здравствуйте! 👋</b>Подскажу цены и сроки и посчитаю стоимость кодов за 10 секунд. Сколько кодов вам нужно?</div>" +
    "<div class='panel hidden' role='dialog' aria-label='Автопомощник Владимира'>" +
      "<div class='head'><div class='ava'>В</div><div class='ttl'><b>Автопомощник Владимира</b>" +
      "<span>Автоматические ответы · живой человек — в WhatsApp</span></div>" +
      "<button class='close' type='button' aria-label='Закрыть'>×</button></div>" +
      "<div class='log' aria-live='polite'></div>" +
      "<div class='quick'></div>" +
      "<form autocomplete='off'><input type='text' placeholder='Спросите о цене, сроках, документах…' aria-label='Ваш вопрос' maxlength='500'>" +
      "<button class='send' type='submit' aria-label='Отправить'>➤</button></form>" +
      "<div class='foot'>Это автопомощник, ответы автоматические. Живой человек — <a href='" + waLink(WA_PREFIX) + "' target='_blank' rel='noopener noreferrer'>Владимир в WhatsApp</a></div>" +
    "</div>";

  var $ = function (s) { return root.querySelector(s); };
  var launch, greet, panel, log, quick, form, input;
  var started = false, flow = null, lead = {};

  function scroll() { log.scrollTop = log.scrollHeight; }
  function say(html, who) {
    var d = document.createElement("div");
    d.className = "msg " + (who === "me" ? "me" : "bot");
    d.innerHTML = html;
    log.appendChild(d); scroll();
    return d;
  }
  function acts(list) {
    if (!list || !list.length) return;
    var w = document.createElement("div"); w.className = "acts";
    list.forEach(function (a) {
      if (a === "wa") {
        var l = document.createElement("a"); l.className = "chip"; l.textContent = ACTIONS.wa;
        l.href = waLink(WA_PREFIX); l.target = "_blank"; l.rel = "noopener noreferrer"; w.appendChild(l); return;
      }
      if (a === "tg") {
        var t = document.createElement("a"); t.className = "chip"; t.textContent = ACTIONS.tg;
        t.href = "https://t.me/+" + PHONE; t.target = "_blank"; t.rel = "noopener noreferrer"; w.appendChild(t); return;
      }
      var b = document.createElement("button"); b.type = "button"; b.className = "chip";
      b.textContent = ACTIONS[a] || a; b.setAttribute("data-act", a);
      w.appendChild(b);
    });
    log.appendChild(w); scroll();
  }
  function waButton(text, label) {
    var w = document.createElement("div"); w.className = "acts";
    var l = document.createElement("a"); l.className = "btn"; l.href = waLink(text);
    l.target = "_blank"; l.rel = "noopener noreferrer"; l.textContent = label || "💬 Отправить в WhatsApp";
    l.setAttribute("data-wa", "1");
    w.appendChild(l); log.appendChild(w); scroll();
    return l;
  }
  function answerKb(e) {
    flow = null;
    say(typeof e.answer === "function" ? e.answer() : e.answer);
    acts(e.actions);
  }
  function kbById(id) { for (var i = 0; i < KB.length; i++) if (KB[i].id === id) return KB[i]; return null; }

  function calcText(q) {
    var t = tierFor(q);
    if (!t) {
      return "Тарифная сетка на сайте начинается с партии <b>100 кодов</b>. Для " + fmt(q) + " шт. условия уточнит Владимир.";
    }
    var total = q * t.rate;
    var save = q * 35 - total;
    return "Для <b>" + fmt(q) + "</b> кодов тариф «" + t.label + "» — <b>" + fmt(t.rate) + " ₽</b> за код." +
      "<div class='sum'>Примерно: <div class='big'>" + fmt(total) + " ₽</div>" +
      (save > 0 ? "<span style='font-weight:600'>Экономия против малой партии: " + fmt(save) + " ₽</span>" : "") + "</div>" +
      "<div class='note'>Расчёт предварительный, по прайсу с сайта. Точную цену назовёт Владимир.</div>";
  }
  function startCalc() {
    flow = "calc";
    say("Сколько кодов маркировки нужно? Напишите число, например <b>1500</b>.");
  }
  function doCalc(q) {
    flow = null;
    say(calcText(q));
    lead.qty = lead.qty || q;
    acts(tierFor(q) ? ["lead", "wa"] : ["wa", "lead"]);
  }

  // ----- заявка -----
  var LEAD_STEPS = [
    { k: "name", q: "Как вас зовут?" },
    { k: "product", q: "Какой товар нужно маркировать? (например: одежда, обувь, шубы)" },
    { k: "qty", q: "Сколько примерно кодов нужно?" },
    { k: "city", q: "Из какого вы города?" },
    { k: "phone", q: "Телефон для связи (необязательно — можно написать «нет»)", optional: true }
  ];
  var leadStep = 0, prefillQty = null;
  function startLead() {
    flow = "lead"; leadStep = 0;
    prefillQty = typeof lead.qty === "number" ? lead.qty : null; lead = {};
    say("Соберу заявку — это 5 коротких вопросов. Данные никуда не отправляются: в конце откроется WhatsApp с готовым текстом, и вы сами решите, отправлять ли его.");
    askLead();
  }
  function askLead() {
    if (leadStep >= LEAD_STEPS.length) return finishLead();
    var s = LEAD_STEPS[leadStep];
    say(s.q);
    if (s.k === "qty" && prefillQty) {
      ACTIONS.useqty = "Как в расчёте: " + fmt(prefillQty);
      acts(["useqty"]);
    }
    if (s.optional) acts(["skip"]);
  }
  function takeLead(text) {
    var s = LEAD_STEPS[leadStep];
    var v = String(text).trim();
    if (s.k === "qty") {
      var q = parseQty(v);
      lead.qty = q || v;
    } else if (s.k === "phone") {
      lead.phone = /^(нет|не|-|пропуст|skip)/i.test(v) ? "" : v;
    } else {
      lead[s.k] = v;
    }
    leadStep++;
    askLead();
  }
  function leadText() {
    var lines = [WA_PREFIX + "."];
    if (lead.name) lines.push("Имя: " + lead.name);
    if (lead.product) lines.push("Товар: " + lead.product);
    if (lead.qty) {
      var q = typeof lead.qty === "number" ? lead.qty : parseQty(lead.qty);
      lines.push("Количество кодов: " + (typeof lead.qty === "number" ? fmt(lead.qty) : lead.qty));
      var t = q ? tierFor(q) : null;
      if (t) lines.push("Предварительно по прайсу сайта: " + fmt(t.rate) + " ₽/код, около " + fmt(q * t.rate) + " ₽");
    }
    if (lead.city) lines.push("Город: " + lead.city);
    if (lead.phone) lines.push("Телефон: " + lead.phone);
    return lines.join("\n");
  }
  function finishLead() {
    flow = null;
    var txt = leadText();
    say("Готово! Вот ваша заявка:<div class='sum' style='font-weight:500;white-space:pre-line'>" + esc(txt) + "</div>" +
      "<div class='note'>Нажмите кнопку — откроется WhatsApp с этим текстом. Отправка — за вами.</div>");
    waButton(txt, "💬 Отправить заявку в WhatsApp");
  }

  function handleText(text) {
    text = String(text).trim();
    if (!text) return;
    say(esc(text), "me");
    if (flow === "lead") return takeLead(text);
    var q = parseQty(text);
    var onlyNum = /^[\d\s.,]+(тыс\w*|шт\w*|кодов|код|k|к)?\.?$/i.test(text);
    var e = findAnswer(text);
    if (flow === "calc") {
      if (q) return doCalc(q);
      if (!e) { say("Не понял число. Напишите, например, <b>2000</b>."); return; }
    }
    if (q && (onlyNum || (e && e.id === "price") || /код|шт|штук|сколько будет|посчита|расчет|расчёт/i.test(text))) return doCalc(q);
    if (/посчита|расчет|расчёт|калькул/i.test(text)) return startCalc();
    if (/заявк|оформ|хочу заказ|заказать/i.test(text) && !/как/i.test(text)) return startLead();
    if (e) return answerKb(e);
    flow = null;
    say("Точного ответа на этот вопрос у меня нет — лучше спросить Владимира напрямую. Нажмите кнопку, ваш вопрос уже подставлен в сообщение.");
    waButton(WA_PREFIX + ". Вопрос: " + text, "💬 Спросить Владимира в WhatsApp");
    acts(["price", "lead"]);
  }

  function onAct(a) {
    if (a === "calc") { say(esc(ACTIONS.calc), "me"); return startCalc(); }
    if (a === "lead") { say(esc(ACTIONS.lead), "me"); return startLead(); }
    if (a === "useqty") { if (flow === "lead" && LEAD_STEPS[leadStep].k === "qty") { say(esc(String(prefillQty)), "me"); return takeLead(String(prefillQty)); } return; }
    if (a === "skip") { if (flow !== "lead") return; say("Пропустить", "me"); return takeLead("нет"); }
    var e = kbById(a);
    if (e) { say(esc(ACTIONS[a] || e.title || a), "me"); answerKb(e); }
  }

  var savedOverflow = "";
  function isMobile() { return window.matchMedia && window.matchMedia("(max-width:600px)").matches; }
  function open() {
    hideGreet(true);
    panel.classList.remove("hidden");
    launch.classList.add("hidden");
    if (isMobile()) { savedOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden"; }
    if (!started) {
      started = true;
      say("Здравствуйте! Я <b>автопомощник Владимира</b> — отвечаю автоматически по информации с сайта. Подскажу цены и сроки, посчитаю стоимость кодов или соберу заявку. Живой человек — Владимир в WhatsApp.");
      acts(["calc", "price", "lead"]);
    }
    if (!isMobile()) setTimeout(function () { input.focus(); }, 50);
  }
  function close() {
    panel.classList.add("hidden");
    launch.classList.remove("hidden");
    document.documentElement.style.overflow = savedOverflow;
  }
  function hideGreet(remember) {
    greet.classList.add("hidden");
    if (remember) try { sessionStorage.setItem("kmc_greeted", "1"); } catch (e) {}
  }

  function init() {
    document.body.appendChild(host);
    launch = $(".launch"); greet = $(".greet"); panel = $(".panel");
    log = $(".log"); quick = $(".quick"); form = $("form"); input = $("input");

    QUICK.forEach(function (q) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = q.label;
      b.addEventListener("click", function () {
        if (q.act) return onAct(q.act);
        say(esc(q.label), "me"); answerKb(kbById(q.kb));
      });
      quick.appendChild(b);
    });

    launch.addEventListener("click", open);
    $(".close").addEventListener("click", close);
    greet.addEventListener("click", function (ev) {
      if (ev.target && ev.target.classList && ev.target.classList.contains("x")) { ev.stopPropagation(); hideGreet(true); return; }
      open(); startCalc();
    });
    log.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (t) onAct(t.getAttribute("data-act"));
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = input.value; input.value = "";
      handleText(v);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !panel.classList.contains("hidden")) close();
    });

    var greeted = false;
    try { greeted = sessionStorage.getItem("kmc_greeted") === "1"; } catch (e) {}
    if (!greeted && !isMobile()) setTimeout(function () {
      if (panel.classList.contains("hidden")) {
        greet.classList.remove("hidden");
        try { sessionStorage.setItem("kmc_greeted", "1"); } catch (e) {}
      }
    }, GREET_DELAY_MS);

    window.KMConcierge = { open: open, close: close, ask: function (t) { open(); handleText(t); }, findAnswer: findAnswer, KB: KB, TIERS: TIERS };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

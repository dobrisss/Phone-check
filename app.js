(() => {
  const $ = (s) => document.querySelector(s);
  const list = $("#list");
  const overlay = $("#overlay");
  const overlayBody = $("#overlayBody");
  const overlayTitle = $("#overlayTitle");
  const summaryText = $("#summaryText");

  // Состояние результатов: id -> "passed" | "failed" | null
  const results = {};
  let cleanup = null;

  /* ---------- Описание тестов ---------- */
  const TESTS = [
    { id: "info",      icon: "📱", title: "Характеристики",     desc: "Модель, экран, память, процессор, сеть",  run: runInfo,      auto: true },
    { id: "multitouch",icon: "✋", title: "Мультитач",          desc: "Одновременные касания до 10 пальцев",      run: runMultitouch },
    { id: "touch",     icon: "🔲", title: "Тач экрана",         desc: "Закрасьте всю сетку, проверяя каждую зону", run: runTouchGrid },
    { id: "display",   icon: "🖥️", title: "Тест экрана",        desc: "Цвета, битые пиксели, равномерность",      run: runDisplay },
    { id: "cameras",   icon: "📷", title: "Камеры",             desc: "Список камер и предпросмотр",              run: runCameras },
    { id: "fingerprint",icon: "👆", title: "Сканер отпечатков", desc: "Проверка наличия и работы сканера",        run: runFingerprint },
    { id: "volume",    icon: "🔊", title: "Кнопки громкости",   desc: "Нажмите «+» и «−» на корпусе",             run: runVolume },
    { id: "sensors",   icon: "🧭", title: "Датчики",            desc: "Акселерометр и гироскоп",                  run: runSensors },
    { id: "vibration", icon: "📳", title: "Вибрация",           desc: "Короткий отклик устройства",               run: runVibration },
    { id: "battery",   icon: "🔋", title: "Батарея и сеть",     desc: "Заряд, зарядка и подключение",             run: runBattery, auto: true },
  ];

  /* ---------- Утилиты ---------- */
  function openOverlay(title, render) {
    overlayTitle.textContent = title;
    overlayBody.innerHTML = "";
    overlayBody.scrollTop = 0;
    overlay.hidden = false;
    render(overlayBody);
  }

  function closeOverlay() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    overlay.hidden = true;
    overlayBody.innerHTML = "";
    renderList();
  }

  function el(tag, attrs = {}, children = []) {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    });
    children.forEach((c) => n.append(c));
    return n;
  }

  function verdictButtons(id, container, onDone) {
    const wrap = el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult(id, "passed"); onDone && onDone("passed"); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult(id, "failed"); onDone && onDone("failed"); } }),
      el("button", { class: "btn tonal", text: "Пропустить", onclick: () => { setResult(id, null); closeOverlay(); } }),
    ]);
    container.append(wrap);
  }

  function setResult(id, value) {
    results[id] = value;
    updateSummary();
  }

  function updateSummary() {
    const total = TESTS.length;
    const passed = TESTS.filter((t) => results[t.id] === "passed").length;
    const failed = TESTS.filter((t) => results[t.id] === "failed").length;
    summaryText.textContent = `Пройдено ${passed} · С ошибкой ${failed} · Всего ${total}`;
  }

  /* ---------- Список ---------- */
  function renderList() {
    list.innerHTML = "";
    TESTS.forEach((t) => {
      const r = results[t.id];
      const badge = r === "passed" ? "Ок" : r === "failed" ? "Ошибка" : "Не проверено";
      const card = el("button", {
        class: `card ${r || ""}`,
        onclick: () => openOverlay(t.title, (body) => t.run(body, t.id)),
      }, [
        el("div", { class: "icon", text: t.icon }),
        el("div", { class: "text" }, [
          el("div", { class: "title", text: t.title }),
          el("div", { class: "desc", text: t.desc }),
        ]),
        el("span", { class: "badge", text: badge }),
      ]);
      list.append(card);
    });
    updateSummary();
  }

  /* ---------- 1. Характеристики ---------- */
  function runInfo(body) {
    const ua = navigator.userAgent;
    const android = /Android\s?([\d.]+)/.exec(ua);
    const ios = /OS (\d+[_\d]*)/.exec(ua);
    const conn = navigator.connection || {};
    const rows = [
      ["Производитель / модель", (navigator.userAgentData && navigator.userAgentData.platform) || "—"],
      ["Платформа", navigator.platform || "—"],
      ["Версия ОС", android ? "Android " + android[1] : ios ? "iOS " + ios[1].replace(/_/g, ".") : "—"],
      ["Браузер", ua.split(") ").pop().slice(0, 60)],
      ["Экран (CSS)", `${screen.width} × ${screen.height}`],
      ["Экран (px)", `${Math.round(screen.width * devicePixelRatio)} × ${Math.round(screen.height * devicePixelRatio)}`],
      ["Плотность", `${devicePixelRatio}x`],
      ["Частота обновления", "—"],
      ["Ориентация", (screen.orientation && screen.orientation.type) || "—"],
      ["Точек касания (макс.)", String(navigator.maxTouchPoints || 0)],
      ["Процессор (ядер)", String(navigator.hardwareConcurrency || "—")],
      ["Память (ГБ, оценка)", navigator.deviceMemory ? String(navigator.deviceMemory) : "—"],
      ["Сеть", conn.effectiveType ? conn.effectiveType.toUpperCase() : "—"],
      ["Онлайн", navigator.onLine ? "Да" : "Нет"],
      ["Язык", navigator.language || "—"],
      ["Часовой пояс", Intl.DateTimeFormat().resolvedOptions().timeZone || "—"],
      ["Куки", navigator.cookieEnabled ? "Включены" : "Выключены"],
    ];
    body.append(el("h2", { text: "Характеристики" }));
    body.append(el("p", { text: "Браузер не видит модель телефона напрямую, поэтому часть данных оценочная." }));
    body.append(el("div", { class: "info-table" },
      rows.map(([k, v]) => el("div", { class: "info-row" }, [el("span", { text: k }), el("span", { text: v })]))
    ));
    const extra = el("div", { class: "info-table" });
    body.append(extra);
    if (screen.orientation) { /* already read */ }
    verdictButtons("info", body);
    // Отмечаем информационный тест как пройденный при открытии, если не пропущен
    if (results.info === undefined) setResult("info", "passed");
  }

  /* ---------- 2. Мультитач ---------- */
  function runMultitouch(body) {
    body.append(el("h2", { text: "Мультитач" }));
    body.append(el("p", { text: "Коснитесь экрана несколькими пальцами одновременно. Цель — 5 и более касаний." }));
    const stat = el("div", { class: "stat", text: "Максимум касаний: 0" });
    const area = el("div", { class: "touch-area" });
    body.append(stat, area);

    const active = new Map();
    let maxSeen = 0;
    const colors = ["#6750A4", "#7D5260", "#146C2E", "#B3261E", "#0061A4", "#8A5100", "#5E4B8B", "#006A6A", "#9C4D00", "#3A5E00"];

    function draw() {
      area.querySelectorAll(".dot").forEach((d) => d.remove());
      let i = 0;
      active.forEach((p) => {
        const d = el("div", { class: "dot", text: String(i + 1) });
        d.style.left = p.x + "px";
        d.style.top = p.y + "px";
        d.style.background = colors[i % colors.length];
        area.append(d);
        i++;
      });
      stat.textContent = `Сейчас касаний: ${active.size} · Максимум: ${maxSeen}`;
    }
    function rect(e) { const r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    const down = (e) => { e.preventDefault(); active.set(e.pointerId, rect(e)); maxSeen = Math.max(maxSeen, active.size); draw(); };
    const move = (e) => { if (active.has(e.pointerId)) { active.set(e.pointerId, rect(e)); draw(); } };
    const up = (e) => { active.delete(e.pointerId); draw(); };
    area.addEventListener("pointerdown", down);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerup", up);
    area.addEventListener("pointercancel", up);
    area.addEventListener("pointerleave", up);

    cleanup = () => {};
    const row = el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("multitouch", maxSeen >= 2 ? "passed" : "failed"); closeOverlay(); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("multitouch", "failed"); closeOverlay(); } }),
    ]);
    body.append(row);
    draw();
  }

  /* ---------- 3. Тач экрана (сетка) ---------- */
  function runTouchGrid(body) {
    body.append(el("h2", { text: "Тач экрана" }));
    body.append(el("p", { text: "Проведите пальцем по всем квадратам. Если какой-то не закрашивается — зона экрана не отвечает." }));
    const grid = el("div", { class: "grid-test" });
    const N = 36;
    const cells = [];
    for (let i = 0; i < N; i++) { const c = el("div", { class: "cell" }); cells.push(c); grid.append(c); }
    body.append(grid);
    const stat = el("div", { class: "stat", text: `Закрашено: 0 / ${N}` });
    body.append(stat);

    let hits = 0;
    const mark = (x, y) => {
      const t = document.elementFromPoint(x, y);
      if (t && t.classList.contains("cell") && !t.classList.contains("hit")) {
        t.classList.add("hit"); hits++;
        stat.textContent = `Закрашено: ${hits} / ${N}`;
        if (hits === N) stat.textContent += " · Всё отвечает!";
      }
    };
    grid.addEventListener("pointerdown", (e) => { e.preventDefault(); grid.setPointerCapture(e.pointerId); mark(e.clientX, e.clientY); });
    grid.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") mark(e.clientX, e.clientY); });

    const reset = el("button", { class: "btn tonal", text: "Сбросить", onclick: () => { cells.forEach((c) => c.classList.remove("hit")); hits = 0; stat.textContent = `Закрашено: 0 / ${N}`; } });
    body.append(reset);
    body.append(el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("touch", hits === N ? "passed" : "failed"); closeOverlay(); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("touch", "failed"); closeOverlay(); } }),
    ]));
  }

  /* ---------- 4. Тест экрана ---------- */
  function runDisplay(body) {
    body.append(el("h2", { text: "Тест экрана" }));
    body.append(el("p", { text: "Откроется полноэкранный режим. Нажимайте, чтобы переключать цвета: чёрный, белый, красный, зелёный, синий, серый." }));
    body.append(el("button", { class: "btn filled", text: "Начать тест", onclick: startDisplay }));
    function startDisplay() {
      const colors = ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#808080"];
      let i = 0;
      const full = el("div", { class: "display-full" }, [el("div", { class: "display-hint", text: "Нажмите, чтобы сменить цвет · Долгое нажатие — выход" })]);
      document.body.append(full);
      const paint = () => { full.style.background = colors[i]; full.firstChild.style.color = i === 1 ? "#000" : "#fff"; };
      paint();
      let pressTimer;
      full.addEventListener("pointerdown", () => { pressTimer = setTimeout(() => { full.remove(); askDisplay(); }, 900); });
      full.addEventListener("pointerup", () => { clearTimeout(pressTimer); if (pressTimer !== undefined) { i = (i + 1) % colors.length; paint(); } });
      full.addEventListener("pointercancel", () => clearTimeout(pressTimer));
      // ручная кнопка выхода, если пользователь не нашёл долгое нажатие
      full.firstChild.textContent = "Нажмите — сменить цвет · Удерживайте — выход";
    }
    function askDisplay() {
      overlayBody.innerHTML = "";
      overlayBody.append(el("h2", { text: "Экран в порядке?" }));
      overlayBody.append(el("p", { text: "Проверьте на битые и застрявшие пиксели, засветы, равномерность подсветки." }));
      overlayBody.append(el("div", { class: "verdict" }, [
        el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("display", "passed"); closeOverlay(); } }),
        el("button", { class: "btn danger", text: "✕ Есть дефекты", onclick: () => { setResult("display", "failed"); closeOverlay(); } }),
      ]));
    }
  }

  /* ---------- 5. Камеры ---------- */
  function runCameras(body) {
    body.append(el("h2", { text: "Камеры" }));
    const status = el("p", { text: "Запрашиваю доступ к камере…" });
    body.append(status);
    const box = el("div", { class: "video-box" });
    const video = el("video", { autoplay: "", playsinline: "", muted: "" });
    box.append(video);
    body.append(box);
    const list = el("div", { class: "info-table" });
    body.append(list);
    let stream = null;

    async function start(deviceId) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "environment" }, audio: false });
        video.srcObject = stream;
        status.textContent = "Камера работает. Проверьте картинку, фокус и цвета.";
      } catch (e) {
        status.textContent = "Не удалось открыть камеру: " + (e.name || e.message) + ". Разрешите доступ в настройках браузера.";
      }
    }

    (async () => {
      try {
        const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        list.innerHTML = "";
        devs.forEach((d, i) => list.append(el("div", { class: "info-row" }, [
          el("span", { text: d.label || `Камера ${i + 1}` }),
          el("span", { text: "Выбрать", onclick: () => start(d.deviceId), style: "cursor:pointer;color:var(--primary)" }),
        ])));
        if (!devs.length) list.append(el("div", { class: "info-row", text: "Камеры не найдены" }));
      } catch (e) { list.append(el("div", { class: "info-row", text: "Не удалось получить список камер" })); }
      start();
    })();

    cleanup = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); };
    body.append(el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("cameras", "passed"); closeOverlay(); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("cameras", "failed"); closeOverlay(); } }),
    ]));
  }

  /* ---------- 6. Сканер отпечатков ---------- */
  function runFingerprint(body) {
    body.append(el("h2", { text: "Сканер отпечатков" }));
    body.append(el("p", { text: "Браузер не читает сканер напрямую. Проверяем через систему безопасности, затем вы подтверждаете работу вручную." }));
    const status = el("p", { text: "Проверяю наличие биометрии…" });
    body.append(status);
    const testBtn = el("button", { class: "btn filled", text: "Проверить отпечаток" });
    body.append(testBtn);
    const verdictBox = el("div");
    body.append(verdictBox);

    (async () => {
      if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
        status.textContent = "Браузер не поддерживает проверку биометрии. Проверьте сканер вручную.";
        return;
      }
      const ok = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
      status.textContent = ok ? "Биометрия доступна на устройстве." : "Системная биометрия не настроена или недоступна.";
    })();

    testBtn.onclick = async () => {
      try {
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        await navigator.credentials.get({ publicKey: { challenge, timeout: 30000, userVerification: "required" } });
        status.textContent = "Отпечаток распознан.";
      } catch (e) {
        status.textContent = "Проверка не прошла или отменена. Возможно, отпечатки не добавлены или сканер не работает.";
      }
      verdictBox.innerHTML = "";
      verdictBox.append(el("div", { class: "verdict" }, [
        el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("fingerprint", "passed"); closeOverlay(); } }),
        el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("fingerprint", "failed"); closeOverlay(); } }),
      ]));
    };
  }

  /* ---------- 7. Кнопки громкости ---------- */
  function runVolume(body) {
    body.append(el("h2", { text: "Кнопки громкости" }));
    body.append(el("p", { text: "Нажмите кнопку «+», затем «−». На некоторых устройствах браузер не получает эти нажатия — тогда проверьте кнопки вручную." }));
    const up = el("div", { class: "pill", text: "+" });
    const down = el("div", { class: "pill", text: "−" });
    body.append(el("div", { class: "press-visual" }, [up, down]));
    const log = el("div", { class: "key-log", text: "Ожидание нажатий…" });
    body.append(log);
    const seen = { up: false, down: false };
    const onKey = (e) => {
      const k = e.key;
      if (k === "AudioVolumeUp" || k === "VolumeUp") { up.classList.add("on"); seen.up = true; log.textContent += "\n+ нажата"; }
      else if (k === "AudioVolumeDown" || k === "VolumeDown") { down.classList.add("on"); seen.down = true; log.textContent += "\n− нажата"; }
      else { log.textContent += `\nДругая клавиша: ${k}`; }
      if (seen.up && seen.down) log.textContent += "\n\nОба нажатия зафиксированы.";
    };
    window.addEventListener("keydown", onKey);
    cleanup = () => window.removeEventListener("keydown", onKey);
    body.append(el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("volume", "passed"); closeOverlay(); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("volume", "failed"); closeOverlay(); } }),
    ]));
  }

  /* ---------- 8. Датчики ---------- */
  function runSensors(body) {
    body.append(el("h2", { text: "Датчики" }));
    body.append(el("p", { text: "Наклоните телефон: значения должны меняться. Если нет — датчик не работает или не поддерживается." }));
    const a = el("div", { class: "stat", text: "Акселерометр: —" });
    const g = el("div", { class: "stat", text: "Гироскоп: —" });
    body.append(a, g);
    let gotMotion = false;
    const onMotion = (e) => {
      const acc = e.accelerationIncludingGravity;
      if (acc && acc.x !== null) { gotMotion = true; a.textContent = `Акселерометр: x ${acc.x.toFixed(1)} y ${acc.y.toFixed(1)} z ${acc.z.toFixed(1)}`; }
      const r = e.rotationRate;
      if (r && r.alpha !== null) g.textContent = `Гироскоп: α ${r.alpha.toFixed(0)} β ${r.beta.toFixed(0)} γ ${r.gamma.toFixed(0)}`;
    };
    const start = async () => {
      try {
        if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) {
          const p = await DeviceMotionEvent.requestPermission();
          if (p !== "granted") { a.textContent = "Доступ к датчикам запрещён"; return; }
        }
        window.addEventListener("devicemotion", onMotion);
      } catch (e) { a.textContent = "Датчики недоступны в браузере"; }
    };
    body.append(el("button", { class: "btn filled", text: "Включить датчики", onclick: start }));
    cleanup = () => window.removeEventListener("devicemotion", onMotion);
    body.append(el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("sensors", gotMotion ? "passed" : "failed"); closeOverlay(); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("sensors", "failed"); closeOverlay(); } }),
    ]));
  }

  /* ---------- 9. Вибрация ---------- */
  function runVibration(body) {
    body.append(el("h2", { text: "Вибрация" }));
    const supported = "vibrate" in navigator;
    body.append(el("p", { text: supported ? "Нажмите, чтобы проверить вибрацию." : "Браузер не поддерживает вибрацию (на iPhone она недоступна в вебе)." }));
    if (supported) body.append(el("button", { class: "btn filled", text: "Вибрировать", onclick: () => navigator.vibrate([200, 100, 200]) }));
    body.append(el("div", { class: "verdict" }, [
      el("button", { class: "btn ok", text: "✓ Работает", onclick: () => { setResult("vibration", "passed"); closeOverlay(); } }),
      el("button", { class: "btn danger", text: "✕ Не работает", onclick: () => { setResult("vibration", "failed"); closeOverlay(); } }),
    ]));
  }

  /* ---------- 10. Батарея и сеть ---------- */
  function runBattery(body) {
    body.append(el("h2", { text: "Батарея и сеть" }));
    const box = el("div", { class: "info-table" });
    body.append(box);
    const conn = navigator.connection || {};
    const render = (rows) => { box.innerHTML = ""; rows.forEach(([k, v]) => box.append(el("div", { class: "info-row" }, [el("span", { text: k }), el("span", { text: v })]))); };
    const rows = [["Подключение", navigator.onLine ? "Есть" : "Нет"], ["Тип сети", conn.effectiveType ? conn.effectiveType.toUpperCase() : "—"]];
    render(rows);
    if (navigator.getBattery) {
      navigator.getBattery().then((b) => {
        const upd = () => render([
          ["Заряд", Math.round(b.level * 100) + "%"],
          ["Зарядка", b.charging ? "Подключена" : "Не подключена"],
          ...rows,
        ]);
        upd();
        b.addEventListener("levelchange", upd);
        b.addEventListener("chargingchange", upd);
      });
    } else {
      body.append(el("p", { text: "Точный заряд браузер не показывает на этом устройстве." }));
    }
    verdictButtons("battery", body);
  }

  /* ---------- Отчёт ---------- */
  $("#exportBtn").addEventListener("click", async () => {
    const lines = ["Отчёт проверки телефона", new Date().toLocaleString("ru-RU"), ""];
    const label = { passed: "OK", failed: "ОШИБКА" };
    TESTS.forEach((t) => lines.push(`${t.title}: ${label[results[t.id]] || "не проверено"}`));
    const text = lines.join("\n");
    try { await navigator.clipboard.writeText(text); summaryText.textContent = "Отчёт скопирован"; }
    catch (e) { alert(text); }
    setTimeout(updateSummary, 1500);
  });

  $("#closeOverlay").addEventListener("click", closeOverlay);
  renderList();
})();

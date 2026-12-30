(function () {
  const { DispatchGame, PROFILES, PROCEDURES, LOCATIONS, SCP_REGISTRY, CALL_TYPES, formatTime } = window.SCPDispatch;
  const game = new DispatchGame({ autoSpawn: true, events: true, defaultProcedure: 'standard' });
  game.addCall('SCP-173', 'routine');
  game.addCall('SCP-096', 'urgent');
  game.addCall('SCP-682', 'critical');

  const elements = {
    integrity: document.getElementById('integrity'),
    budget: document.getElementById('budget'),
    rating: document.getElementById('rating'),
    incidentCount: document.getElementById('incident-count'),
    calls: document.getElementById('calls'),
    teams: document.getElementById('teams'),
    log: document.getElementById('log'),
    message: document.getElementById('message'),
    toggle: document.getElementById('toggle'),
    newCall: document.getElementById('new-call'),
    repair: document.getElementById('repair'),
    restart: document.getElementById('restart'),
    mapPanel: document.querySelector('.map-panel'),
    mapStatus: document.getElementById('map-status'),
    mapIncidents: document.getElementById('map-incidents'),
    mapObjects: document.getElementById('map-objects'),
    musicToggle: document.getElementById('music-toggle'),
    musicVolume: document.getElementById('music-volume'),
    musicStatus: document.getElementById('music-status'),
    modal: document.getElementById('scp-modal'),
    dossier: document.getElementById('dossier')
  };

  const music = new window.SCPMusic.ChiptuneAmbient({ volume: 0.35 });
  const htmlCache = new WeakMap();
  let selectedCallId = null;
  let selectedScpId = 'SCP-173';
  let dossierOpen = false;
  let mapStructureKey = '';
  let running = false;
  let intervalId = null;

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function setText(element, value) {
    const text = String(value);
    if (element && element.textContent !== text) {
      element.textContent = text;
    }
  }

  function setHtml(element, html) {
    if (!element || htmlCache.get(element) === html) {
      return;
    }
    element.innerHTML = html;
    htmlCache.set(element, html);
  }

  function query(selector) {
    if (typeof document.querySelector !== 'function') {
      return null;
    }
    return document.querySelector(selector);
  }

  function updateText(selector, value) {
    const node = query(selector);
    if (node) {
      node.textContent = String(value);
    }
  }

  function showMessage(text, isError = false) {
    setText(elements.message, text);
    elements.message.classList.toggle('danger-text', isError);
  }

  function statusLabel(status) {
    const labels = {
      contained: 'Содержится',
      queued: 'В очереди',
      assigned: 'Отряд выехал',
      closed: 'Локализована',
      incident: 'Инцидент',
      free: 'Свободен',
      busy: 'Занят',
      injured: 'Ранен'
    };
    return labels[status] || status;
  }

  function portrait(team, instance = 'roster') {
    const index = Number(team.id.split('-')[1]) || 1;
    const palettes = [
      { skin: '#e0ac84', shadow: '#b97958', hair: '#202b2c', hairLight: '#42504d', accent: '#f2c14e', uniform: '#234b4c', bg: '#174b4c' },
      { skin: '#c98e68', shadow: '#9b6248', hair: '#101c22', hairLight: '#31434a', accent: '#65c4d2', uniform: '#173f46', bg: '#123b3d' },
      { skin: '#a96f55', shadow: '#7c4b3e', hair: '#251b2d', hairLight: '#51354f', accent: '#e78bb5', uniform: '#3b2942', bg: '#243b46' },
      { skin: '#e0ac84', shadow: '#b97958', hair: '#3b2520', hairLight: '#6b4434', accent: '#d98e32', uniform: '#4b3b2c', bg: '#3b3430' },
      { skin: '#b97958', shadow: '#8c5b46', hair: '#172b2c', hairLight: '#36504d', accent: '#8de6d2', uniform: '#173f40', bg: '#173f40' }
    ];
    const palette = palettes[(index - 1) % palettes.length];
    const id = `portrait-${instance}-${team.id}`;
    const hair = [
      `<path d="M43 62 Q38 22 80 17 Q122 22 117 62 L108 43 Q80 28 52 43Z" fill="${palette.hair}"/><path d="M52 39 Q80 22 108 39" fill="none" stroke="${palette.hairLight}" stroke-width="5" stroke-linecap="round" opacity=".65"/>`,
      `<path d="M43 58 Q42 20 80 18 Q118 20 117 58 L108 37 Q80 25 52 37Z" fill="${palette.hair}"/><path d="M49 34 Q80 17 111 34" fill="none" stroke="${palette.hairLight}" stroke-width="4" opacity=".6"/>`,
      `<path d="M42 64 Q36 24 80 17 Q124 24 118 64 L109 45 Q80 30 51 45Z" fill="${palette.hair}"/><path d="M46 42 Q80 20 114 42" fill="none" stroke="${palette.hairLight}" stroke-width="6" stroke-linecap="round" opacity=".55"/>`,
      `<path d="M43 61 Q40 25 80 19 Q120 25 117 61 L107 40 Q80 29 53 40Z" fill="${palette.hair}"/><path d="M55 34 Q80 24 105 34" fill="none" stroke="${palette.hairLight}" stroke-width="4" opacity=".6"/>`,
      `<path d="M40 61 Q38 18 80 16 Q122 18 120 61 L109 39 Q80 25 51 39Z" fill="${palette.hair}"/><path d="M45 35 Q80 18 115 35" fill="none" stroke="${palette.hairLight}" stroke-width="5" opacity=".6"/>`
    ][(index - 1) % 5];
    const accessories = [
      '<path d="M50 111 Q80 126 110 111 L105 139 H55Z" fill="#172b2c" opacity=".85"/><path d="M65 116h30" stroke="#f2c14e" stroke-width="4"/>',
      '<g fill="#102b2d" stroke="#8de6d2" stroke-width="3"><rect x="48" y="60" width="25" height="17" rx="7"/><rect x="87" y="60" width="25" height="17" rx="7"/><path d="M73 68h14"/></g>',
      '<path d="M43 60 Q40 28 80 24 Q120 28 117 60" fill="none" stroke="#8de6d2" stroke-width="5"/><rect x="105" y="70" width="13" height="25" rx="6" fill="#102b2d" stroke="#8de6d2" stroke-width="3"/>',
      '<path d="M50 105 Q80 130 110 105 L105 127 Q80 141 55 127Z" fill="#6b4434" opacity=".65"/><rect x="116" y="112" width="17" height="22" rx="3" fill="#e7dfc8"/><path d="M120 117h9v12h-9z" fill="#d56a5d"/>',
      '<path d="M42 50 Q44 18 80 16 Q116 18 118 50 L105 38 H55Z" fill="#172b2c"/><path d="M48 40 H112" stroke="#8de6d2" stroke-width="5"/><path d="M112 50 l18 8" stroke="#8de6d2" stroke-width="5" stroke-linecap="round"/>'
    ][(index - 1) % 5];
    return `<svg class="portrait-art" viewBox="0 0 160 160" role="img" aria-label="Портрет ${escapeHtml(team.name)}" shape-rendering="geometricPrecision"><defs><linearGradient id="${id}-bg" x1="0" y1="0" x2="100%" y2="100%"><stop offset="0" stop-color="${palette.bg}"/><stop offset="1" stop-color="#082729"/></linearGradient><linearGradient id="${id}-skin" x1="0" y1="0" x2="0" y2="100%"><stop offset="0" stop-color="${palette.skin}"/><stop offset="1" stop-color="${palette.shadow}"/></linearGradient><linearGradient id="${id}-uniform" x1="0" y1="0" x2="100%" y2="100%"><stop offset="0" stop-color="${palette.uniform}"/><stop offset="1" stop-color="#102b2d"/></linearGradient><pattern id="${id}-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#8de6d2" stroke-opacity=".12"/></pattern></defs><rect width="160" height="160" rx="12" fill="url(#${id}-bg)"/><rect width="160" height="160" rx="12" fill="url(#${id}-grid)"/><circle cx="80" cy="70" r="67" fill="${palette.accent}" opacity=".12"/><path d="M18 160 Q22 116 80 111 Q138 116 142 160Z" fill="url(#${id}-uniform)"/><path d="M65 99h30v25H65z" fill="${palette.shadow}"/><ellipse cx="43" cy="70" rx="9" ry="15" fill="${palette.shadow}"/><ellipse cx="117" cy="70" rx="9" ry="15" fill="${palette.shadow}"/><path d="M48 57 Q48 29 80 27 Q112 29 112 57 L106 99 Q96 123 80 128 Q64 123 54 99Z" fill="url(#${id}-skin)"/><path d="M54 70 Q60 111 80 119 Q100 111 106 70 Q96 123 80 128 Q64 123 54 99Z" fill="${palette.shadow}" opacity=".28"/>${hair}<path d="M54 58 Q63 51 72 58 M88 58 Q97 51 106 58" fill="none" stroke="${palette.hair}" stroke-width="5" stroke-linecap="round"/><g class="portrait-eyes"><path d="M54 69 Q63 62 72 69 Q63 77 54 69Z M88 69 Q97 62 106 69 Q97 77 88 69Z" fill="#f2ead5"/><ellipse class="portrait-eye" cx="64" cy="69" rx="4" ry="5" fill="#102b2d"/><ellipse class="portrait-eye" cx="97" cy="69" rx="4" ry="5" fill="#102b2d"/><circle cx="65" cy="67" r="1.5" fill="#f2ead5"/><circle cx="98" cy="67" r="1.5" fill="#f2ead5"/></g><path d="M80 70 L74 91 Q80 96 87 91" fill="none" stroke="${palette.shadow}" stroke-width="3" stroke-linecap="round"/><path d="M65 105 Q80 113 95 105" fill="none" stroke="#7b4c3c" stroke-width="3" stroke-linecap="round"/><path d="M58 88 Q63 91 68 88 M92 88 Q97 91 102 88" fill="none" stroke="${palette.shadow}" stroke-width="2" opacity=".55"/>${index === 5 ? '<path d="M103 82l12 17" stroke="#8c5b46" stroke-width="3" stroke-linecap="round"/>' : ''}${accessories}<path d="M48 127 L65 115 L80 132 L95 115 L112 127" fill="none" stroke="${palette.accent}" stroke-width="4"/><rect x="19" y="17" width="9" height="9" fill="${palette.accent}"/><path d="M132 132h10v10h-10z" fill="${palette.accent}" opacity=".7"/></svg>`;
  }

  function scpArt(scpId) {
    const scp = SCP_REGISTRY[scpId];
    const id = `scp-art-${scpId}`;
    const start = `<svg class="scp-art" viewBox="0 0 640 360" role="img" aria-label="Иллюстрация ${escapeHtml(scp.name)}" shape-rendering="geometricPrecision"><defs><linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#123f43"/><stop offset="1" stop-color="#071f25"/></linearGradient><linearGradient id="${id}-glow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2c14e"/><stop offset="1" stop-color="#d56a5d"/></linearGradient><pattern id="${id}-scan" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 1H8" stroke="#e7dfc8" stroke-opacity=".08"/></pattern><filter id="${id}-blur"><feGaussianBlur stdDeviation="10"/></filter></defs><rect width="640" height="360" fill="url(#${id}-bg)"/>`;
    const end = `<rect width="640" height="360" fill="url(#${id}-scan)"/><rect x="5" y="5" width="630" height="350" fill="none" stroke="#8de6d2" stroke-opacity=".35" stroke-width="2"/></svg>`;
    const art = {
      'SCP-173': `<circle cx="320" cy="180" r="130" fill="#8de6d2" opacity=".12" filter="url(#${id}-blur)"/><rect x="190" y="28" width="260" height="304" rx="8" fill="#102b2d" stroke="#8de6d2" stroke-width="8"/><rect x="211" y="49" width="218" height="262" fill="#1c5556" stroke="#e7dfc8" stroke-width="3"/><path d="M320 82 Q370 82 382 130 L372 230 Q360 278 320 292 Q280 278 268 230 L258 130 Q270 82 320 82Z" fill="#0a292d" opacity=".8"/><path d="M320 98 Q354 98 364 137 L355 219 Q347 257 320 270 Q293 257 285 219 L276 137 Q286 98 320 98Z" fill="#8de6d2" opacity=".22"/><ellipse cx="320" cy="145" rx="34" ry="18" fill="#e7dfc8" opacity=".8"/><ellipse cx="320" cy="145" rx="12" ry="15" fill="#102b2d"/><path d="M230 60 L410 300 M410 50 L230 300" stroke="#e7dfc8" stroke-opacity=".35" stroke-width="3"/><path d="M245 300 Q320 250 395 300" fill="none" stroke="#f2c14e" stroke-width="5" opacity=".7"/>`,
      'SCP-096': `<rect x="115" y="35" width="410" height="290" rx="12" fill="#0a292d" stroke="#65c4d2" stroke-width="5"/><rect x="145" y="60" width="350" height="235" fill="#174b4c" opacity=".65"/><path d="M320 90 Q365 90 378 142 L365 245 Q350 285 320 295 Q290 285 275 245 L262 142 Q275 90 320 90Z" fill="#061719"/><ellipse cx="320" cy="145" rx="42" ry="23" fill="#8de6d2" opacity=".2"/><path d="M280 145h80" stroke="#e7dfc8" stroke-width="5" stroke-linecap="round"/><path d="M190 120 Q150 180 190 240 M450 120 Q490 180 450 240 M160 90 Q95 180 160 270 M480 90 Q545 180 480 270" fill="none" stroke="#8de6d2" stroke-width="5" stroke-linecap="round" opacity=".65"/><path d="M210 300 Q320 260 430 300" fill="none" stroke="#f2c14e" stroke-width="4" stroke-dasharray="12 10"/>`,
      'SCP-682': `<path d="M80 300V70h480v230M110 300V100h420v200" fill="none" stroke="#806f4e" stroke-width="12"/><circle cx="320" cy="180" r="125" fill="#d98e32" opacity=".18" filter="url(#${id}-blur)"/><path d="M245 95 L395 95 L430 180 L390 290 H250 L210 180Z" fill="#6e3f2c" stroke="#d98e32" stroke-width="6"/><path d="M245 95 L195 150 L155 245 M395 95 L445 150 L485 245" fill="none" stroke="#6e3f2c" stroke-width="30" stroke-linecap="round"/><path d="M245 95 L195 150 L155 245 M395 95 L445 150 L485 245" fill="none" stroke="#d98e32" stroke-width="5" stroke-linecap="round"/><circle cx="320" cy="155" r="30" fill="#102b2d" stroke="#f2c14e" stroke-width="5"/><circle cx="320" cy="155" r="10" fill="#f2c14e"/><path d="M260 220h120M275 245h90" stroke="#e7dfc8" stroke-opacity=".45" stroke-width="5"/><path d="M130 80l25 25m-25 0l25-25M490 80l25 25m-25 0l25-25" stroke="#f2c14e" stroke-width="4"/>`,
      'SCP-391': `<path d="M100 40h440v280H100z" fill="#102b2d" stroke="#806f4e" stroke-width="5"/><path d="M140 70h130v220H140zM370 70h130v220H370z" fill="#1c5556" stroke="#8de6d2" stroke-width="3"/><path d="M155 100h100M155 140h100M155 180h100M155 220h100M385 100h100M385 140h100M385 180h100M385 220h100" stroke="#e7dfc8" stroke-opacity=".45" stroke-width="5"/><path d="M250 180 Q320 105 390 180 Q320 255 250 180Z" fill="#8de6d2" opacity=".18"/><path d="M275 180 Q320 135 365 180 Q320 225 275 180Z" fill="#e7dfc8" opacity=".7"/><ellipse cx="320" cy="180" rx="18" ry="25" fill="#102b2d"/><path d="M190 300 Q250 260 320 300 T450 300" fill="none" stroke="#d56a5d" stroke-width="5"/><path d="M220 55v250M420 55v250" stroke="#f2c14e" stroke-opacity=".35" stroke-width="3" stroke-dasharray="8 12"/>`,
      'SCP-512': `<path d="M100 300V70h440v230" fill="none" stroke="#806f4e" stroke-width="12"/><circle cx="320" cy="180" r="130" fill="#65c4d2" opacity=".16" filter="url(#${id}-blur)"/><circle cx="320" cy="180" r="105" fill="#102b2d" stroke="#65c4d2" stroke-width="7"/><circle cx="320" cy="180" r="60" fill="#174b4c" stroke="#e7dfc8" stroke-width="4"/><circle cx="320" cy="180" r="28" fill="#8de6d2"/><path d="M320 40v70M320 250v70M180 180h70M390 180h70" stroke="#65c4d2" stroke-width="12"/><path d="M230 90 Q190 150 230 210 Q270 270 230 320 M410 40 Q450 100 410 160 Q370 220 410 280" fill="none" stroke="#f2c14e" stroke-width="7" stroke-linecap="round" opacity=".75"/><path d="M250 180h140M320 110v140" stroke="#e7dfc8" stroke-opacity=".45" stroke-width="3"/>`
    }[scpId] || '';
    return `${start}${art}${end}`;
  }

  function radarChart(scp) {
    const values = [scp.stats.danger, scp.stats.anomaly, scp.stats.control, scp.stats.risk, scp.stats.stability || 60];
    const labels = ['ОПАС', 'АНОМ', 'КОНТР', 'РИСК', 'СТАБ'];
    const angles = [-90, -18, 54, 126, 198].map((angle) => angle * Math.PI / 180);
    const point = (angle, radius) => [160 + Math.cos(angle) * radius, 145 + Math.sin(angle) * radius];
    const polygon = (radius) => angles.map((angle) => point(angle, radius).join(',')).join(' ');
    const grid = [26, 52, 78, 104].map((radius) => `<polygon points="${polygon(radius)}" fill="none" stroke="#806f4e" stroke-width="1" opacity=".55"/>`).join('');
    const axes = angles.map((angle) => {
      const end = point(angle, 104);
      return `<line x1="160" y1="145" x2="${end[0]}" y2="${end[1]}" stroke="#806f4e" stroke-width="1" opacity=".55"/>`;
    }).join('');
    const data = angles.map((angle, index) => point(angle, 104 * values[index] / 100).join(',')).join(' ');
    const dots = angles.map((angle, index) => {
      const dot = point(angle, 104 * values[index] / 100);
      return `<circle cx="${dot[0]}" cy="${dot[1]}" r="4" fill="#f2c14e" stroke="#162b2c" stroke-width="2"/>`;
    }).join('');
    const text = angles.map((angle, index) => {
      const label = point(angle, 132);
      return `<text x="${label[0]}" y="${label[1]}" text-anchor="middle" fill="#162b2c" font-family="monospace" font-size="10" font-weight="bold">${labels[index]}</text>`;
    }).join('');
    return `<svg class="radar-chart" viewBox="0 0 320 290" role="img" aria-label="Показатели объекта ${escapeHtml(scp.title)}">${grid}${axes}<polygon points="${data}" fill="#f2c14e" fill-opacity=".35" stroke="#d98e32" stroke-width="3"/>${dots}${text}<circle cx="160" cy="145" r="4" fill="#162b2c"/></svg>`;
  }

  function renderStats() {
    const incidents = game.getActiveCalls().filter((call) => call.status === 'incident').length;
    const finished = game.gameOver || game.gameWon;
    setText(elements.integrity, `${game.integrity}%`);
    elements.integrity.classList.toggle('danger-text', game.integrity <= 30);
    setText(elements.budget, game.budget);
    setText(elements.rating, `${game.rating} / ${game.targetRating}`);
    setText(elements.incidentCount, `Инциденты: ${incidents}`);
    setText(elements.mapIncidents, `${incidents} инцидентов`);
    setText(elements.mapStatus, `SITE-31 // ${game.gameOver ? 'COMPROMISED' : game.gameWon ? 'SECURED' : incidents > 0 ? 'ALERT' : 'ONLINE'}`);
    elements.mapPanel.classList.toggle('alert', incidents > 0 || game.gameOver);
    elements.mapPanel.classList.toggle('secured', game.gameWon);
    const toggleLabel = game.gameWon ? 'Победа' : game.gameOver ? 'Завершена' : running ? 'Пауза' : 'Продолжить';
    setText(elements.toggle, toggleLabel);
    elements.toggle.disabled = finished;
    elements.newCall.disabled = finished;
    elements.repair.disabled = finished;
    elements.restart.hidden = !finished;
  }

  function renderCalls() {
    const calls = game.getActiveCalls();
    if (calls.length === 0) {
      setHtml(elements.calls, '<p class="empty">Активных вызов нет. Нажмите на объект на карте.</p>');
      return;
    }
    const html = calls.map((call) => {
      const callType = CALL_TYPES[call.type];
      const scp = SCP_REGISTRY[call.scpId];
      const selected = call.id === selectedCallId;
      const timer = call.status === 'queued'
        ? `<div class="timer" data-call-timer-container="${call.id}"><span data-call-timer-bar="${call.id}"></span></div><div class="meta"><span data-call-timer="${call.id}">—</span><span>до инцидента</span></div>`
        : call.status === 'incident' ? '<div class="meta danger-text"><span>Требуется срочная операция</span></div>' : '';
      const assignment = call.status === 'assigned' && call.assignedTeamId
        ? `<div class="meta"><span>Отряд: ${escapeHtml(game.teams.find((team) => team.id === call.assignedTeamId)?.name || '')}</span></div>`
        : '';
      const event = call.event ? `<p class="call-event">${escapeHtml(call.event)}</p>` : '';
      return `<article class="call-card${selected ? ' selected' : ''}" data-call-id="${call.id}" tabindex="0" role="button" aria-pressed="${selected}" aria-label="Открыть досье ${call.scpId}"><div class="card-title"><div><h3>${call.scpId} · ${escapeHtml(scp.name)}</h3><p class="call-location">${escapeHtml(LOCATIONS[scp.location].name)}</p></div><span class="badge ${call.type}">${callType.label}</span></div><p class="call-brief">${escapeHtml(call.brief)}</p>${event}<div class="meta"><span>${PROFILES[call.profile]}</span><span class="${call.status === 'incident' ? 'danger-text' : ''}">${statusLabel(call.status)}</span></div>${timer}${assignment}</article>`;
    }).join('');
    setHtml(elements.calls, html);
  }

  function renderTeams() {
    const html = game.teams.map((team) => {
      const task = team.task
        ? `<div class="team-task"><div class="meta"><span>${team.task.type === 'repair' ? 'Ремонт' : 'Миссия'}</span><span data-team-task-text="${team.id}"></span></div><div class="timer team-timer"><span data-team-task-bar="${team.id}"></span></div></div>`
        : '';
      const injury = team.status === 'injured'
        ? `<div class="team-task danger-text"><div class="meta"><span>Восстановление</span><span>в казарме</span></div><div class="timer team-timer"><span data-team-injury-bar="${team.id}"></span></div></div>`
        : '';
      const expertise = team.expertise.length > 0 ? team.expertise.join(', ') : 'Нет';
      return `<article class="team-card ${team.status}"><div class="team-portrait">${portrait(team)}<span class="badge">${statusLabel(team.status)}</span></div><div class="team-info"><h3>${escapeHtml(team.name)}</h3><p>${PROFILES[team.profile]}</p><div class="meta team-location"><span>Где: ${escapeHtml(LOCATIONS[team.location]?.name || LOCATIONS.barracks.name)}</span></div><div class="meta"><span>Надёжность: ${team.reliability}</span><span>Усталость: ${team.fatigue}</span></div><div class="meta"><span>Экспертиза: ${expertise}</span></div>${task}${injury}</div></article>`;
    }).join('');
    setHtml(elements.teams, html);
  }

  function mapQuery(selector) {
    if (elements.mapObjects && typeof elements.mapObjects.querySelector === 'function') {
      return elements.mapObjects.querySelector(selector);
    }
    return query(selector);
  }

  function setMapText(selector, value) {
    const node = mapQuery(selector);
    const text = String(value);
    if (node && node.textContent !== text) {
      node.textContent = text;
    }
  }

  function setExclusiveClass(node, classNames, nextClass) {
    if (!node?.classList) {
      return;
    }
    if (typeof node.classList.contains === 'function' && node.classList.contains(nextClass)) {
      return;
    }
    node.classList.remove(...classNames);
    node.classList.add(nextClass);
  }

  function teamMarkerPosition(team, index) {
    const location = LOCATIONS[team.location] || LOCATIONS.barracks;
    const offsets = [[-3, -4], [0, -5], [3, -4], [-2, 4], [2, 4]];
    const offset = offsets[index % offsets.length];
    return {
      x: Math.max(5, Math.min(95, location.x + offset[0])),
      y: Math.max(8, Math.min(90, location.y + offset[1]))
    };
  }

  function renderMap() {
    const structureKey = `${Object.keys(SCP_REGISTRY).join(',')}|${game.teams.map((team) => team.id).join(',')}`;
    if (structureKey !== mapStructureKey) {
      mapStructureKey = structureKey;
      const origin = LOCATIONS.barracks;
      const routes = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
        const location = LOCATIONS[scp.location];
        return `<line data-map-route="${scpId}" x1="${origin.x}" y1="${origin.y}" x2="${location.x}" y2="${location.y}" />`;
      }).join('');
      const locationLabels = Object.entries(LOCATIONS)
        .filter(([, location]) => location.kind !== 'scp')
        .map(([, location]) => `<div class="map-location-label ${location.kind}" style="left:${location.x}%;top:${location.y + 9}%">${escapeHtml(location.name)}</div>`)
        .join('');
      const nodes = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
        const location = LOCATIONS[scp.location];
        const alignLeft = location.x > 58 ? ' align-left' : '';
        const labelPosition = ['SCP-682', 'SCP-512'].includes(scpId) ? ' label-top' : '';
        return `<button type="button" class="map-scp-node status-contained${alignLeft}${labelPosition}" data-map-scp="${scpId}" style="left:${location.x}%;top:${location.y}%" aria-pressed="false" aria-label="${scpId}, ${escapeHtml(scp.name)}, ${escapeHtml(location.name)}"><span class="map-node-dot" aria-hidden="true"></span><span class="map-node-label"><strong>${scpId}</strong><small>${escapeHtml(location.name)}</small><em data-map-status-for="${scpId}">Содержится</em></span></button>`;
      }).join('');
      const teamMarkers = game.teams.map((team, index) => {
        const position = teamMarkerPosition(team, index);
        const number = team.id.split('-')[1] || index + 1;
        const locationName = LOCATIONS[team.location]?.name || LOCATIONS.barracks.name;
        return `<div class="map-team-marker ${team.status}" data-map-team="${team.id}" tabindex="0" role="img" aria-label="${escapeHtml(team.name)}, ${escapeHtml(locationName)}" style="left:${position.x}%;top:${position.y}%"><span class="map-team-badge">${number}</span><span class="map-team-label">${escapeHtml(team.name)}<small data-map-team-location="${team.id}">${escapeHtml(locationName)}</small></span></div>`;
      }).join('');
      setHtml(elements.mapObjects, `<svg class="map-dynamic-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${routes}</svg>${locationLabels}${nodes}${teamMarkers}`);
    }
    for (const [scpId, scp] of Object.entries(SCP_REGISTRY)) {
      const status = game.getScpStatus(scpId);
      const node = mapQuery(`[data-map-scp="${scpId}"]`);
      if (node) {
        setExclusiveClass(node, ['status-contained', 'status-queued', 'status-assigned', 'status-incident'], `status-${status}`);
        if (node.classList) {
          node.classList.toggle('selected', selectedScpId === scpId && dossierOpen);
        }
        if (typeof node.setAttribute === 'function') {
          node.setAttribute('aria-pressed', String(selectedScpId === scpId && dossierOpen));
          node.setAttribute('aria-label', `${scpId}, ${scp.name}, ${LOCATIONS[scp.location].name}, ${statusLabel(status)}`);
        }
      }
      setMapText(`[data-map-status-for="${scpId}"]`, statusLabel(status));
      setExclusiveClass(mapQuery(`[data-map-route="${scpId}"]`), ['status-contained', 'status-queued', 'status-assigned', 'status-incident'], `status-${status}`);
    }
    game.teams.forEach((team, index) => {
      const position = teamMarkerPosition(team, index);
      const marker = mapQuery(`[data-map-team="${team.id}"]`);
      const locationName = LOCATIONS[team.location]?.name || LOCATIONS.barracks.name;
      if (marker) {
        if (marker.style) {
          marker.style.left = `${position.x}%`;
          marker.style.top = `${position.y}%`;
        }
        setExclusiveClass(marker, ['free', 'busy', 'injured'], team.status);
        if (typeof marker.setAttribute === 'function') {
          marker.setAttribute('aria-label', `${team.name}, ${locationName}`);
        }
      }
      setMapText(`[data-map-team-location="${team.id}"]`, locationName);
    });
  }

  function renderDossier() {
    elements.modal.hidden = !dossierOpen;
    if (!dossierOpen) {
      return;
    }
    const scp = SCP_REGISTRY[selectedScpId];
    if (!scp) {
      return;
    }
    const call = game.getActiveCall(selectedScpId);
    const status = game.getScpStatus(selectedScpId);
    const finished = game.gameOver || game.gameWon;
    const canOperate = !finished && Boolean(call && ['queued', 'incident'].includes(call.status));
    const assignedTeam = call?.status === 'assigned' && call.assignedTeamId
      ? game.teams.find((team) => team.id === call.assignedTeamId)
      : null;
    const known = Boolean(game.knowledge[selectedScpId]);
    const reading = game.activeReading?.scpId === selectedScpId;
    const procedure = canOperate
      ? `<label class="dossier-procedure-label"><span>Регламент операции</span><select data-dossier-procedure="${call.id}" aria-label="Регламент для ${selectedScpId}"><option value="">Выберите регламент</option>${Object.entries(PROCEDURES).map(([id, label]) => `<option value="${id}" ${call.procedure === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`
      : '';
    const knownAction = known && canOperate && call.procedure !== scp.procedure
      ? `<button type="button" class="secondary-action" data-dossier-use-known="${call.id}" data-procedure="${scp.procedure}">Применить изученный регламент</button>`
      : '';
    const studyAction = !known && canOperate
      ? `<button type="button" class="secondary-action" data-dossier-study="${selectedScpId}" ${reading || game.activeReading ? 'disabled' : ''}>${reading ? 'Идёт изучение документации' : 'Изучить регламент'}</button>`
      : '';
    const readingProgress = reading
      ? `<div class="reading-progress"><div class="timer"><span data-reading-bar></span></div><span data-reading-text>Анализ документации</span></div>`
      : '';
    const urgency = canOperate
      ? call.status === 'queued'
        ? `<div class="dossier-urgency"><span>До инцидента</span><strong data-dossier-call-timer="${call.id}">—</strong><div class="timer"><span data-dossier-call-bar="${call.id}"></span></div></div>`
        : '<p class="danger-text">Инцидент активен — нужна срочная операция</p>'
      : '';
    let operation = '';
    if (finished) {
      operation = `<div class="dossier-empty"><div><p class="eyebrow">${game.gameWon ? 'SITE SECURED' : 'SITE COMPROMISED'}</p><h3>${game.gameWon ? 'Site-31 удержан' : 'Объект скомпрометирован'}</h3><p>${game.gameWon ? 'Цель выполнена. Можно начать новую попытку.' : 'Целостность объекта потеряна. Можно начать новую попытку.'}</p></div></div>`;
    } else if (canOperate) {
      const teams = game.teams.map((team) => {
        const chance = game.getSuccessChance(call.id, team.id);
        const disabled = team.status !== 'free' || !call.procedure;
        const buttonLabel = team.status !== 'free'
          ? statusLabel(team.status)
          : call.procedure ? `Направить · ${chance}%` : 'Выберите регламент';
        return `<article class="dossier-team-card ${team.status}">${portrait(team, 'dossier')}<div class="dossier-team-info"><h4>${escapeHtml(team.name)}</h4><p>${PROFILES[team.profile]}</p><span class="team-location">${escapeHtml(LOCATIONS[team.location]?.name || LOCATIONS.barracks.name)}</span><button type="button" data-dossier-assign="${team.id}" data-dossier-call="${call.id}" ${disabled ? 'disabled' : ''}>${buttonLabel}</button></div></article>`;
      }).join('');
      operation = `<div class="dossier-operation"><div class="operation-heading"><div><p class="eyebrow">${call.status === 'incident' ? 'EMERGENCY RESPONSE' : 'DEPLOYMENT'}</p><h3>${call.status === 'incident' ? 'Срочно направьте отряд' : 'Направить отряд'}</h3></div><span class="badge ${call.type}">${CALL_TYPES[call.type].label}</span></div><div class="operation-grid"><div class="procedure-panel">${procedure}${knownAction}${studyAction}${readingProgress}${urgency}<p class="operation-brief">${escapeHtml(call.brief)}</p>${call.event ? `<p class="call-event">${escapeHtml(call.event)}</p>` : ''}</div><div class="squad-picker"><div class="squad-picker-heading"><h4>Карты отрядов</h4><span>Выберите исполнителя</span></div><div class="dossier-team-grid">${teams}</div></div></div></div>`;
    } else if (assignedTeam) {
      operation = `<div class="assigned-banner">${portrait(assignedTeam, 'dossier-assigned')}<div><p class="eyebrow">MISSION IN PROGRESS</p><h3>${escapeHtml(assignedTeam.name)} на объекте</h3><p>${escapeHtml(LOCATIONS[assignedTeam.location]?.name || LOCATIONS[scp.location].name)}</p><div class="timer dossier-mission-timer"><span data-dossier-mission-bar></span></div><span data-dossier-mission-text></span>${call.event ? `<p class="call-event">${escapeHtml(call.event)}</p>` : ''}</div></div>`;
    } else {
      operation = `<div class="dossier-empty"><div><p class="eyebrow">OBJECT CONTAINED</p><h3>Отряд не назначен</h3><p>Добавьте вызов, чтобы открыть операцию и выбрать исполнителя.</p></div><button type="button" class="primary" data-dossier-create="${selectedScpId}">Добавить вызов</button></div>`;
    }
    const abilities = scp.abilities.map((ability) => `<span>${escapeHtml(ability)}</span>`).join('');
    setHtml(elements.dossier, `<div class="dossier-topline"><span>PHOENIX-PROGRAM &gt; OBJECT DATABASE</span><button type="button" class="modal-close" data-close-dossier aria-label="Закрыть досье">×</button></div><div class="dossier-hero"><div class="dossier-art">${scpArt(selectedScpId)}</div><div class="dossier-identity"><p class="eyebrow">OBJECT // ${selectedScpId}</p><h2 id="dossier-title">${escapeHtml(scp.name)}</h2><p class="dossier-quote">“${escapeHtml(scp.quote)}”</p><div class="dossier-tags"><span>${escapeHtml(scp.threat)}</span><span>${escapeHtml(scp.classification)}</span></div><dl class="dossier-stats"><div><dt>Локация</dt><dd>${escapeHtml(LOCATIONS[scp.location].name)}</dd></div><div><dt>Ответственный</dt><dd>${escapeHtml(scp.scientist)}</dd></div><div><dt>Происхождение</dt><dd>${escapeHtml(scp.origin)}</dd></div><div><dt>Требуемый профиль</dt><dd>${PROFILES[scp.profile]}</dd></div></dl></div></div><div class="dossier-content"><div class="dossier-lore"><p class="eyebrow">CASE FILE // BACKSTORY</p><h3>Предыстория объекта</h3><p>${escapeHtml(scp.backstory)}</p><p>${escapeHtml(scp.lore)}</p><div class="ability-list">${abilities}</div><div class="requirements"><strong>Условия содержания:</strong> ${escapeHtml(scp.conditions)}</div></div><aside class="radar-panel"><div class="radar-heading">OBJECT.GRAPH // ${selectedScpId}</div>${radarChart(scp)}<p class="radar-alert">${escapeHtml(scp.alert)}</p></aside></div>${operation}<div class="dossier-footer"><span>STATUS // ${statusLabel(status)}</span><button type="button" data-close-dossier>Вернуться на карту</button></div>`);
  }

  function renderLog() {
    const entries = game.log.slice(-14).reverse();
    const html = entries.length > 0
      ? entries.map((entry) => `<div>${escapeHtml(entry)}</div>`).join('')
      : '<p class="empty">Событий пока нет.</p>';
    setHtml(elements.log, html);
  }

  function renderMusic() {
    setText(elements.musicToggle, music.enabled ? 'Музыка: вкл' : 'Музыка: выкл');
    elements.musicToggle.classList.toggle('active', music.enabled);
    setText(elements.musicStatus, music.enabled ? '8-bit ambient // ON' : '8-bit ambient // OFF');
    const volume = String(Math.round(music.volume * 100));
    if (elements.musicVolume.value !== volume) {
      elements.musicVolume.value = volume;
    }
  }

  function updateTimerBar(selector, percent, danger = false) {
    const bar = query(selector);
    if (!bar) {
      return;
    }
    bar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    if (bar.parentElement) {
      bar.parentElement.classList.toggle('danger', danger);
    }
  }

  function updateLiveValues() {
    for (const call of game.getActiveCalls()) {
      if (call.status !== 'queued') {
        continue;
      }
      updateText(`[data-call-timer="${call.id}"]`, formatTime(call.timer));
      updateTimerBar(`[data-call-timer-bar="${call.id}"]`, (call.timer / call.maxTimer) * 100, call.timer <= 10);
    }
    for (const team of game.teams) {
      if (team.task) {
        const total = team.task.duration || 1;
        const elapsed = Math.max(0, total - team.task.remaining);
        updateTimerBar(`[data-team-task-bar="${team.id}"]`, (elapsed / total) * 100);
        updateText(`[data-team-task-text="${team.id}"]`, team.task.type === 'repair' ? 'в мастерской' : 'на объекте');
      }
      if (team.status === 'injured') {
        updateTimerBar(`[data-team-injury-bar="${team.id}"]`, (team.injuryTicks / 30) * 100, true);
      }
    }
    if (game.activeReading) {
      updateTimerBar('[data-reading-bar]', ((game.activeReading.duration - game.activeReading.remaining) / game.activeReading.duration) * 100);
      updateText('[data-reading-text]', `Анализ документации // ${formatTime(game.activeReading.remaining)}`);
    }
    const call = game.getActiveCall(selectedScpId);
    if (call?.status === 'queued') {
      updateText(`[data-dossier-call-timer="${call.id}"]`, formatTime(call.timer));
      updateTimerBar(`[data-dossier-call-bar="${call.id}"]`, (call.timer / call.maxTimer) * 100, call.timer <= 10);
    }
    if (call?.status === 'assigned' && call.assignedTeamId) {
      const team = game.teams.find((item) => item.id === call.assignedTeamId);
      if (team?.task) {
        const total = team.task.duration || 1;
        const elapsed = Math.max(0, total - team.task.remaining);
        updateTimerBar('[data-dossier-mission-bar]', (elapsed / total) * 100);
        updateText('[data-dossier-mission-text]', `${team.name} // ${LOCATIONS[team.location]?.name || LOCATIONS.barracks.name}`);
      }
    }
  }

  function render() {
    renderStats();
    renderCalls();
    renderTeams();
    renderMap();
    renderLog();
    renderMusic();
    renderDossier();
    updateLiveValues();
  }

  function openDossier(scpId, callId = null) {
    if (!SCP_REGISTRY[scpId]) {
      return;
    }
    selectedScpId = scpId;
    const activeCall = game.getActiveCall(scpId);
    selectedCallId = callId && activeCall?.id === callId ? callId : activeCall?.id || null;
    dossierOpen = true;
    render();
    if (typeof elements.modal.querySelector === 'function') {
      const closeButton = elements.modal.querySelector('button[data-close-dossier]');
      if (closeButton) {
        closeButton.focus();
      }
    }
  }

  function closeDossier() {
    dossierOpen = false;
    elements.modal.hidden = true;
    renderMap();
    const node = mapQuery(`[data-map-scp="${selectedScpId}"]`);
    if (node && typeof node.focus === 'function') {
      node.focus();
    }
  }

  function stop() {
    running = false;
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function start() {
    if (game.gameOver || game.gameWon || running) {
      return;
    }
    running = true;
    intervalId = setInterval(() => {
      const previousLogLength = game.log.length;
      game.tick();
      if (game.log.length > previousLogLength) {
        const latest = game.log[game.log.length - 1].replace(/^\[[^\]]+\]\s*/, '');
        showMessage(latest, /Провал|Просрочка|инцидент|скомпрометирован/i.test(latest));
      }
      if (game.gameOver || game.gameWon) {
        stop();
        showMessage(game.gameWon ? 'Цель выполнена: Site-31 удержан!' : 'Объект скомпрометирован. Игра завершена.', game.gameOver);
      }
      render();
    }, 1000);
  }

  elements.calls.addEventListener('click', (event) => {
    if (event.target.closest('select, button')) {
      return;
    }
    const card = event.target.closest('[data-call-id]');
    if (!card) {
      return;
    }
    const call = game.calls.find((item) => item.id === card.dataset.callId);
    if (call) {
      openDossier(call.scpId, call.id);
    }
  });

  elements.calls.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    const card = event.target.closest('[data-call-id]');
    if (!card) {
      return;
    }
    event.preventDefault();
    const call = game.calls.find((item) => item.id === card.dataset.callId);
    if (call) {
      openDossier(call.scpId, call.id);
    }
  });

  elements.mapObjects.addEventListener('click', (event) => {
    const node = event.target.closest('[data-map-scp]');
    if (node) {
      openDossier(node.dataset.mapScp);
    }
  });

  elements.modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-dossier]')) {
      closeDossier();
      return;
    }
    const createButton = event.target.closest('[data-dossier-create]');
    if (createButton) {
      const scpId = createButton.dataset.dossierCreate;
      const result = game.addCall(scpId, 'routine');
      if (result.ok) {
        selectedCallId = result.call.id;
        showMessage(`Поступил вызов: ${result.call.brief}`);
      } else {
        showMessage(result.error, true);
      }
      render();
      return;
    }
    const assignButton = event.target.closest('[data-dossier-assign]');
    if (assignButton) {
      const result = game.assign(assignButton.dataset.dossierCall, assignButton.dataset.dossierAssign);
      showMessage(result.ok ? `Отряд назначен. Шанс успеха: ${result.chance}%.` : result.error, !result.ok);
      render();
      return;
    }
    const knownButton = event.target.closest('[data-dossier-use-known]');
    if (knownButton) {
      const result = game.setProcedure(knownButton.dataset.dossierUseKnown, knownButton.dataset.procedure);
      showMessage(result.ok ? 'Изученный регламент применён.' : result.error, !result.ok);
      render();
      return;
    }
    const studyButton = event.target.closest('[data-dossier-study]');
    if (studyButton) {
      const result = game.startStudy(studyButton.dataset.dossierStudy);
      showMessage(result.ok ? 'Диспетчер начал анализ документации.' : result.error, !result.ok);
      render();
    }
  });

  elements.modal.addEventListener('change', (event) => {
    const select = event.target.closest('[data-dossier-procedure]');
    if (!select) {
      return;
    }
    const result = game.setProcedure(select.dataset.dossierProcedure, select.value);
    if (!result.ok) {
      showMessage(result.error, true);
    }
    render();
  });

  elements.modal.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeDossier();
    }
  });

  elements.toggle.addEventListener('click', () => {
    if (running) {
      stop();
    } else {
      start();
    }
    renderStats();
  });

  elements.newCall.addEventListener('click', () => {
    const result = game.spawnCall();
    if (result.ok) {
      openDossier(result.call.scpId, result.call.id);
      showMessage(`Поступил сигнал: ${result.call.brief}`);
    } else {
      showMessage(result.error, true);
      render();
    }
  });

  elements.repair.addEventListener('click', () => {
    const result = game.startRepair();
    showMessage(result.ok ? 'Инженеры выехали в мастерскую. Бюджет: 150.' : result.error, !result.ok);
    render();
  });

  elements.restart.addEventListener('click', () => {
    window.location.reload();
  });

  elements.musicToggle.addEventListener('click', async () => {
    try {
      const enabled = await music.toggle();
      showMessage(enabled ? '8-битный эмбиент включён.' : 'Музыка выключена.');
    } catch (error) {
      showMessage(`Музыка недоступна: ${error.message}`, true);
    }
    renderMusic();
  });

  elements.musicVolume.addEventListener('input', (event) => {
    music.setVolume(Number(event.target.value) / 100);
    renderMusic();
  });

  render();
  start();
  renderStats();
})();

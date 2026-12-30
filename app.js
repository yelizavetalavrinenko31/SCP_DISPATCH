(function () {
  const { DispatchGame, PROFILES, PROCEDURES, LOCATIONS, SCP_REGISTRY, CALL_TYPES } = window.SCPDispatch;
  const game = new DispatchGame({ autoSpawn: true });
  game.addCall('SCP-173', 'routine');
  game.addCall('SCP-096', 'urgent');
  game.addCall('SCP-682', 'critical');

  const elements = {
    integrity: document.getElementById('integrity'),
    budget: document.getElementById('budget'),
    rating: document.getElementById('rating'),
    tick: document.getElementById('tick'),
    incidentCount: document.getElementById('incident-count'),
    calls: document.getElementById('calls'),
    callDetail: document.getElementById('call-detail'),
    teams: document.getElementById('teams'),
    knowledge: document.getElementById('knowledge'),
    knowledgePanel: document.getElementById('knowledge-panel'),
    log: document.getElementById('log'),
    message: document.getElementById('message'),
    toggle: document.getElementById('toggle'),
    step: document.getElementById('step'),
    newCall: document.getElementById('new-call'),
    repair: document.getElementById('repair'),
    mapPanel: document.querySelector('.map-panel'),
    mapStatus: document.getElementById('map-status'),
    mapIncidents: document.getElementById('map-incidents'),
    mapObjects: document.getElementById('map-objects'),
    mapInfo: document.getElementById('map-info'),
    musicToggle: document.getElementById('music-toggle'),
    musicVolume: document.getElementById('music-volume'),
    musicStatus: document.getElementById('music-status'),
    guideTitle: document.getElementById('guide-title'),
    guideHint: document.getElementById('guide-hint'),
    guideStepCall: document.getElementById('guide-step-call'),
    guideStepProcedure: document.getElementById('guide-step-procedure'),
    guideStepTeam: document.getElementById('guide-step-team'),
    teamsNote: document.getElementById('teams-note')
  };

  const music = new window.SCPMusic.ChiptuneAmbient({ volume: 0.35 });
  const htmlCache = new WeakMap();
  let selectedCallId = null;
  let selectedScpId = 'SCP-173';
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

  function portrait(team) {
    const index = Number(team.id.split('-')[1]) || 1;
    const palettes = [
      { skin: '#e0ac84', shadow: '#b97958', hair: '#202b2c', hairLight: '#42504d', accent: '#f2c14e', uniform: '#234b4c', bg: '#174b4c' },
      { skin: '#c98e68', shadow: '#9b6248', hair: '#101c22', hairLight: '#31434a', accent: '#65c4d2', uniform: '#173f46', bg: '#123b3d' },
      { skin: '#a96f55', shadow: '#7c4b3e', hair: '#251b2d', hairLight: '#51354f', accent: '#e78bb5', uniform: '#3b2942', bg: '#243b46' },
      { skin: '#e0ac84', shadow: '#b97958', hair: '#3b2520', hairLight: '#6b4434', accent: '#d98e32', uniform: '#4b3b2c', bg: '#3b3430' },
      { skin: '#b97958', shadow: '#8c5b46', hair: '#172b2c', hairLight: '#36504d', accent: '#8de6d2', uniform: '#173f40', bg: '#173f40' }
    ];
    const palette = palettes[(index - 1) % palettes.length];
    const id = `portrait-${team.id}`;
    const accessories = [
      '<path d="M37 69 Q60 88 83 69 L79 88 Q60 101 41 88Z" fill="#172b2c" opacity=".8"/>',
      '<g fill="#102b2d" stroke="#8de6d2" stroke-width="3"><rect x="31" y="43" width="23" height="15" rx="6"/><rect x="66" y="43" width="23" height="15" rx="6"/><path d="M54 50h12"/></g>',
      '<g fill="none" stroke="#f2ead5" stroke-width="3"><rect x="31" y="42" width="23" height="17" rx="7"/><rect x="66" y="42" width="23" height="17" rx="7"/><path d="M54 50h12"/></g>',
      '<path d="M88 91h14v14H88z" fill="#f2ead5"/><path d="M92 95h6v6h-6z" fill="#d56a5d"/>',
      '<path d="M28 43 Q30 14 60 14 Q90 14 92 43 L82 31 Q60 21 38 31Z" fill="#172b2c"/><rect x="66" y="43" width="22" height="12" rx="5" fill="#102b2d"/>'
    ];
    return `<svg class="portrait-art" viewBox="0 0 120 120" role="img" aria-label="Портрет ${escapeHtml(team.name)}" shape-rendering="geometricPrecision"><defs><linearGradient id="${id}-bg" x1="0" y1="0" x2="100%" y2="100%"><stop offset="0" stop-color="${palette.bg}"/><stop offset="1" stop-color="#082729"/></linearGradient><linearGradient id="${id}-skin" x1="0" y1="0" x2="0" y2="100%"><stop offset="0" stop-color="${palette.skin}"/><stop offset="1" stop-color="${palette.shadow}"/></linearGradient></defs><rect width="120" height="120" rx="14" fill="url(#${id}-bg)"/><path d="M0 96 Q60 72 120 96 V120 H0Z" fill="${palette.accent}" opacity=".2"/><path d="M24 120 Q27 84 60 82 Q93 84 96 120Z" fill="${palette.uniform}"/><path d="M48 76h24v18H48z" fill="${palette.shadow}"/><ellipse cx="30" cy="57" rx="7" ry="11" fill="${palette.shadow}"/><ellipse cx="90" cy="57" rx="7" ry="11" fill="${palette.shadow}"/><ellipse cx="60" cy="53" rx="31" ry="37" fill="url(#${id}-skin)"/><path d="M29 47 Q27 14 60 13 Q93 14 91 47 L82 34 Q60 23 38 34Z" fill="${palette.hair}"/><path d="M38 35 Q60 22 82 35" fill="none" stroke="${palette.hairLight}" stroke-width="5" stroke-linecap="round" opacity=".65"/><g class="portrait-eyes" fill="#102b2d"><ellipse class="portrait-eye" cx="47" cy="53" rx="4" ry="5"/><ellipse class="portrait-eye" cx="73" cy="53" rx="4" ry="5"/></g><path d="M39 43 Q47 38 54 43 M66 43 Q73 38 81 43" fill="none" stroke="${palette.hair}" stroke-width="4" stroke-linecap="round"/><path d="M60 54 Q56 64 62 66" fill="none" stroke="${palette.shadow}" stroke-width="3" stroke-linecap="round"/><path d="M48 74 Q60 81 72 74" fill="none" stroke="#7b4c3c" stroke-width="3" stroke-linecap="round"/>${accessories[(index - 1) % accessories.length]}<rect x="14" y="14" width="8" height="8" fill="${palette.accent}" opacity=".8"/></svg>`;
  }

  function renderStats() {
    const incidents = game.calls.filter((call) => call.status === 'incident').length;
    setText(elements.integrity, `${game.integrity}%`);
    elements.integrity.classList.toggle('danger-text', game.integrity <= 30);
    setText(elements.budget, game.budget);
    setText(elements.rating, game.rating);
    setText(elements.tick, game.tickCount);
    setText(elements.incidentCount, `Инциденты: ${incidents}`);
    setText(elements.mapIncidents, `${incidents} инцидентов`);
    setText(elements.mapStatus, `SITE-31 // ${game.gameOver ? 'COMPROMISED' : incidents > 0 ? 'ALERT' : 'ONLINE'}`);
    elements.mapPanel.classList.toggle('alert', incidents > 0 || game.gameOver);
    setText(elements.toggle, game.gameOver ? 'Завершена' : running ? 'Пауза' : 'Запустить время');
    elements.toggle.disabled = game.gameOver;
    elements.step.disabled = game.gameOver;
  }

  function renderGuide() {
    const call = game.calls.find((item) => item.id === selectedCallId);
    let title = 'Выберите вызов';
    let hint = 'Нажмите на карточку SCP слева или объект на карте. Можно использовать Enter или пробел.';
    let teamsNote = 'Сначала выберите вызов';
    let callState = 'active';
    let procedureState = '';
    let teamState = '';

    if (game.gameOver) {
      title = 'Объект скомпрометирован';
      hint = 'Прототип завершён. Обновите страницу для новой попытки.';
      teamsNote = 'Игра завершена';
      callState = 'done';
      procedureState = 'done';
      teamState = 'done';
    } else if (!call) {
      title = 'Выберите вызов';
    } else if (call.status === 'queued' && !call.procedure) {
      title = `Вызов ${call.scpId} выбран`;
      hint = 'Шаг 2: выберите регламент в центральной панели. Если не знаете правильный, откройте справочник SCP.';
      teamsNote = 'Сначала выберите регламент';
      callState = 'done';
      procedureState = 'active';
    } else if (call.status === 'queued') {
      title = 'Теперь выберите отряд';
      hint = 'Шаг 3: нажмите «Назначить» на свободной карточке отряда. Шанс успеха виден на кнопке.';
      teamsNote = 'Нажмите «Назначить» на свободном отряде';
      callState = 'done';
      procedureState = 'done';
      teamState = 'active';
    } else if (call.status === 'assigned') {
      title = 'Миссия выполняется';
      hint = 'Отряд уже назначен. Можно выбрать другой вызов или включить время.';
      teamsNote = 'Отряд выполняет миссию';
      callState = 'done';
      procedureState = 'done';
      teamState = 'done';
    } else if (call.status === 'incident') {
      title = 'Инцидент эскалировал';
      hint = 'Этот вызов уже перешёл в инцидент. Выберите другой вызов из очереди.';
      teamsNote = 'Выберите другой вызов';
      callState = 'active';
    } else {
      title = 'Вызов закрыт';
      hint = 'Хорошо сработано. Выберите следующий вызов из очереди.';
      teamsNote = 'Выберите следующий вызов';
      callState = 'done';
      procedureState = 'done';
      teamState = 'done';
    }

    setText(elements.guideTitle, title);
    setText(elements.guideHint, hint);
    setText(elements.teamsNote, teamsNote);
    elements.guideStepCall.classList.toggle('active', callState === 'active');
    elements.guideStepCall.classList.toggle('done', callState === 'done');
    elements.guideStepProcedure.classList.toggle('active', procedureState === 'active');
    elements.guideStepProcedure.classList.toggle('done', procedureState === 'done');
    elements.guideStepTeam.classList.toggle('active', teamState === 'active');
    elements.guideStepTeam.classList.toggle('done', teamState === 'done');
  }

  function renderCalls() {
    const calls = game.getActiveCalls();
    if (calls.length === 0) {
      setHtml(elements.calls, '<p class="empty">Активных вызов нет. Добавьте вызов или выберите объект на карте.</p>');
      return;
    }
    const html = calls.map((call) => {
      const callType = CALL_TYPES[call.type];
      const scp = SCP_REGISTRY[call.scpId];
      const selected = call.id === selectedCallId;
      const timer = call.status === 'queued'
        ? `<div class="timer" data-call-timer-container="${call.id}"><span data-call-timer-bar="${call.id}"></span></div><div class="meta"><span data-call-timer="${call.id}">—</span></div>`
        : '';
      const assignment = call.status === 'assigned' && call.assignedTeamId
        ? `<div class="meta"><span>Отряд: ${escapeHtml(game.teams.find((team) => team.id === call.assignedTeamId)?.name || '')}</span></div>`
        : '';
      const resultClass = call.status === 'incident' ? 'danger-text' : '';
      return `<article class="call-card${selected ? ' selected' : ''}" data-call-id="${call.id}" tabindex="0" role="button" aria-pressed="${selected}" aria-label="Выбрать вызов ${call.scpId}"><div class="card-title"><h3>${call.scpId}</h3><span class="badge ${call.type}">${callType.label}</span></div><div class="meta"><span>${PROFILES[call.profile]}</span><span>${escapeHtml(LOCATIONS[scp.location].name)}</span><span class="${resultClass}">${statusLabel(call.status)}</span></div>${timer}${assignment}</article>`;
    }).join('');
    setHtml(elements.calls, html);
  }

  function renderCallDetail() {
    const call = game.calls.find((item) => item.id === selectedCallId);
    if (!call) {
      setHtml(elements.callDetail, '<p class="empty">Выберите вызов в очереди, чтобы увидеть требования.</p>');
      return;
    }
    const scp = SCP_REGISTRY[call.scpId];
    const callType = CALL_TYPES[call.type];
    const assignedTeam = call.status === 'assigned' && call.assignedTeamId
      ? game.teams.find((team) => team.id === call.assignedTeamId)
      : null;
    const procedure = call.status === 'queued'
      ? `<label class="procedure-label"><span>2 · Регламент</span><select data-procedure-call="${call.id}" aria-label="Регламент для ${call.scpId}"><option value="">Выберите регламент</option>${Object.entries(PROCEDURES).map(([id, label]) => `<option value="${id}" ${call.procedure === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`
      : '';
    const assignmentTime = assignedTeam?.task
      ? `<br><strong>Осталось:</strong> <span data-assignment-time="${assignedTeam.id}">—</span> тиков`
      : '';
    const assignment = assignedTeam
      ? `<div class="requirements"><strong>Отряд:</strong> ${escapeHtml(assignedTeam.name)}${assignmentTime}</div>`
      : '';
    const knownHint = game.knowledge[call.scpId]
      ? `<div class="meta"><span>Известный подход: ${PROCEDURES[scp.procedure]}</span></div>`
      : '';
    const knowledgeButton = call.status === 'queued'
      ? '<button type="button" class="text-button" data-open-knowledge aria-controls="knowledge-panel">Открыть справочник SCP</button>'
      : '';
    const timerLabel = call.status === 'queued'
      ? `До эскалации: <span data-detail-call-timer="${call.id}">—</span> тиков`
      : call.status === 'assigned' ? 'Миссия в процессе' : 'Время ответа завершено';
    const footerHint = call.status === 'queued'
      ? call.procedure ? 'Теперь выберите отряд ниже' : 'Сначала выберите регламент'
      : call.status === 'assigned' ? 'Отряд назначен' : 'Выберите другой вызов';
    setHtml(elements.callDetail, `<div class="detail-header"><div><p class="eyebrow">${call.status === 'queued' ? 'Шаг 2 · Регламент и требования' : 'Статус вызова'}</p><h3>${call.scpId}</h3></div><span class="badge ${call.type}">${callType.label}</span></div><p class="detail-conditions">${escapeHtml(scp.conditions)}</p><div class="requirements"><strong>Требования:</strong> ${PROFILES[call.profile]}<br><strong>Статус:</strong> ${statusLabel(call.status)}</div>${procedure}${assignment}${knownHint}${knowledgeButton}<div class="detail-footer"><span>${timerLabel}</span><span>${footerHint}</span></div>`);
  }

  function renderTeams() {
    const selectedCall = game.calls.find((call) => call.id === selectedCallId && call.status === 'queued');
    let bestTeam = null;
    if (selectedCall?.procedure) {
      for (const team of game.teams) {
        if (team.status !== 'free') {
          continue;
        }
        const chance = game.getSuccessChance(selectedCall.id, team.id);
        if (!bestTeam || chance > bestTeam.chance) {
          bestTeam = { id: team.id, chance };
        }
      }
    }
    const html = game.teams.map((team) => {
      const chance = selectedCall ? game.getSuccessChance(selectedCall.id, team.id) : null;
      const task = team.task
        ? `<div class="meta" data-team-task="${team.id}"><span>${team.task.type === 'repair' ? 'Ремонт' : 'Миссия'}: <span data-team-task-time="${team.id}">—</span> тиков</span></div>`
        : '';
      const injury = team.status === 'injured'
        ? `<div class="meta danger-text" data-team-injury="${team.id}"><span>Восстановление: <span data-team-injury-time="${team.id}">—</span> тиков</span></div>`
        : '';
      const expertise = team.expertise.length > 0 ? team.expertise.join(', ') : 'Нет';
      const recommended = bestTeam?.id === team.id;
      const assignButton = selectedCall
        ? `<button data-assign-team="${team.id}" ${team.status !== 'free' ? 'disabled' : ''}>${team.status !== 'free' ? statusLabel(team.status) : selectedCall.procedure ? `Назначить · ${chance}%` : 'Назначить'}</button>`
        : '';
      return `<article class="team-card ${team.status}${recommended ? ' recommended' : ''}"><div class="team-portrait">${portrait(team)}<span class="badge">${statusLabel(team.status)}</span></div><div class="team-info"><h3>${escapeHtml(team.name)}</h3><p>${PROFILES[team.profile]}</p><div class="meta team-location"><span>Где: ${escapeHtml(LOCATIONS[team.location]?.name || LOCATIONS.base.name)}</span></div><div class="meta"><span>Надёжность: ${team.reliability}</span><span>Усталость: ${team.fatigue}</span></div><div class="meta"><span>Экспертиза: ${expertise}</span></div>${task}${injury}${recommended ? '<span class="recommendation">Лучший шанс</span>' : ''}${assignButton}</div></article>`;
    }).join('');
    setHtml(elements.teams, html);
  }

  function renderKnowledge() {
    const html = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
      const known = Boolean(game.knowledge[scpId]);
      const reading = game.activeReading?.scpId === scpId
        ? `<div class="meta">Чтение: <span data-reading-time="${scpId}">—</span> тиков</div>`
        : '';
      const procedure = known ? PROCEDURES[scp.procedure] : 'Регламент неизвестен';
      return `<article class="knowledge-card"><div class="card-title"><h3>${scpId} · ${escapeHtml(scp.name)}</h3><span class="badge">${known ? 'Изучена' : 'Черновик'}</span></div><p class="knowledge-lore">${escapeHtml(scp.lore)}</p><p>${escapeHtml(scp.conditions)}</p><div class="meta"><span>${escapeHtml(LOCATIONS[scp.location].name)}</span><span>${escapeHtml(scp.scientist)}</span></div><div class="meta"><span>Подход: ${procedure}</span></div>${reading}<div class="knowledge-actions"><button data-study-scp="${scpId}" ${known || game.activeReading ? 'disabled' : ''}>Изучить · 5 тиков</button><button data-hint-scp="${scpId}" ${known ? 'disabled' : ''}>Запросить эксперта</button></div></article>`;
    }).join('');
    setHtml(elements.knowledge, html);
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
    const location = LOCATIONS[team.location] || LOCATIONS.base;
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
      const base = LOCATIONS.base;
      const routes = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
        const location = LOCATIONS[scp.location];
        return `<line data-map-route="${scpId}" x1="${base.x}" y1="${base.y}" x2="${location.x}" y2="${location.y}" />`;
      }).join('');
      const locationLabels = Object.entries(LOCATIONS)
        .filter(([, location]) => location.kind !== 'scp')
        .map(([, location]) => `<div class="map-location-label ${location.kind}" style="left:${location.x}%;top:${location.y + 8}%">${escapeHtml(location.name)}</div>`)
        .join('');
      const nodes = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
        const location = LOCATIONS[scp.location];
        const alignLeft = location.x > 58 ? ' align-left' : '';
        return `<button type="button" class="map-scp-node status-contained${alignLeft}" data-map-scp="${scpId}" style="left:${location.x}%;top:${location.y}%" aria-pressed="false" aria-label="${scpId}, ${escapeHtml(scp.name)}, ${escapeHtml(location.name)}"><span class="map-node-dot" aria-hidden="true"></span><span class="map-node-label"><strong>${scpId}</strong><small>${escapeHtml(location.name)}</small><small class="map-node-scientist">${escapeHtml(scp.scientist)}</small><em data-map-status-for="${scpId}">Содержится</em></span></button>`;
      }).join('');
      const teamMarkers = game.teams.map((team, index) => {
        const position = teamMarkerPosition(team, index);
        const number = team.id.split('-')[1] || index + 1;
        const locationName = LOCATIONS[team.location]?.name || LOCATIONS.base.name;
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
          node.classList.toggle('selected', selectedScpId === scpId);
        }
        if (typeof node.setAttribute === 'function') {
          node.setAttribute('aria-pressed', String(selectedScpId === scpId));
          node.setAttribute('aria-label', `${scpId}, ${scp.name}, ${LOCATIONS[scp.location].name}, ${statusLabel(status)}`);
        }
      }
      setMapText(`[data-map-status-for="${scpId}"]`, statusLabel(status));
      const route = mapQuery(`[data-map-route="${scpId}"]`);
      setExclusiveClass(route, ['status-contained', 'status-queued', 'status-assigned', 'status-incident'], `status-${status}`);
    }
    game.teams.forEach((team, index) => {
      const position = teamMarkerPosition(team, index);
      const marker = mapQuery(`[data-map-team="${team.id}"]`);
      const locationName = LOCATIONS[team.location]?.name || LOCATIONS.base.name;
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

  function renderMapInfo() {
    const scp = SCP_REGISTRY[selectedScpId];
    if (!scp) {
      setHtml(elements.mapInfo, '<p class="empty">Нажмите на объект на карте, чтобы открыть его досье.</p>');
      return;
    }
    const location = LOCATIONS[scp.location];
    const status = game.getScpStatus(selectedScpId);
    const activeCall = game.getActiveCall(selectedScpId);
    const assignedTeam = activeCall?.status === 'assigned' && activeCall.assignedTeamId
      ? game.teams.find((team) => team.id === activeCall.assignedTeamId)
      : null;
    const action = activeCall
      ? `<button type="button" class="text-button" data-map-open-call="${activeCall.id}">Открыть вызов ${activeCall.id}</button>`
      : `<button type="button" class="text-button" data-map-add-call="${selectedScpId}" ${game.gameOver ? 'disabled' : ''}>Добавить рутинный вызов</button>`;
    const assignment = assignedTeam
      ? `<div class="requirements"><strong>На объекте:</strong> ${escapeHtml(assignedTeam.name)} · ${escapeHtml(LOCATIONS[assignedTeam.location]?.name || location.name)}</div>`
      : '';
    setHtml(elements.mapInfo, `<div class="detail-header"><div><p class="eyebrow">ОБЪЕКТ // ${statusLabel(status)}</p><h3>${selectedScpId} · ${escapeHtml(scp.name)}</h3></div><span class="badge ${status}">${statusLabel(status)}</span></div><div class="map-info-grid"><div><strong>Локация:</strong> ${escapeHtml(location.name)}</div><div><strong>Ответственный:</strong> ${escapeHtml(scp.scientist)}</div></div><p class="map-info-lore">${escapeHtml(scp.lore)}</p><p class="detail-conditions">${escapeHtml(scp.conditions)}</p>${assignment}<div class="map-info-actions">${action}<span>Выберите другой узел на схеме</span></div>`);
  }

  function selectScp(scpId) {
    if (!SCP_REGISTRY[scpId]) {
      return;
    }
    selectedScpId = scpId;
    const activeCall = game.getActiveCall(scpId);
    selectedCallId = activeCall ? activeCall.id : null;
    render();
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

  function updateLiveValues() {
    for (const call of game.calls) {
      if (call.status !== 'queued') {
        continue;
      }
      updateText(`[data-call-timer="${call.id}"]`, `До эскалации: ${call.timer} тиков`);
      const bar = query(`[data-call-timer-bar="${call.id}"]`);
      if (bar) {
        const percent = Math.max(0, Math.round((call.timer / call.maxTimer) * 100));
        bar.style.width = `${percent}%`;
        if (bar.parentElement) {
          bar.parentElement.classList.toggle('danger', call.timer <= 10);
        }
      }
    }
    const selectedCall = game.calls.find((call) => call.id === selectedCallId);
    if (selectedCall?.status === 'queued') {
      updateText(`[data-detail-call-timer="${selectedCall.id}"]`, selectedCall.timer);
    }
    const assignedTeam = selectedCall?.assignedTeamId
      ? game.teams.find((team) => team.id === selectedCall.assignedTeamId)
      : null;
    if (assignedTeam) {
      updateText('[data-assignment-time]', assignedTeam.task?.remaining ?? 0);
    }
    for (const team of game.teams) {
      updateText(`[data-team-task-time="${team.id}"]`, team.task?.remaining ?? 0);
      updateText(`[data-team-injury-time="${team.id}"]`, team.injuryTicks);
    }
    updateText('[data-reading-time]', game.activeReading?.remaining ?? 0);
  }

  function render() {
    renderStats();
    renderGuide();
    renderMap();
    renderMapInfo();
    renderCalls();
    renderCallDetail();
    renderTeams();
    renderKnowledge();
    renderLog();
    renderMusic();
    updateLiveValues();
  }

  function selectCall(callId, focus = false) {
    selectedCallId = callId;
    const call = game.calls.find((item) => item.id === callId);
    if (call) {
      selectedScpId = call.scpId;
    }
    render();
    if (focus && typeof elements.calls.querySelector === 'function') {
      const card = elements.calls.querySelector(`[data-call-id="${callId}"]`);
      if (card) {
        card.focus();
      }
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
    if (game.gameOver || running) {
      return;
    }
    running = true;
    intervalId = setInterval(() => {
      game.tick();
      if (game.gameOver) {
        stop();
        showMessage('Объект скомпрометирован. Прототип завершён.', true);
      }
      render();
    }, 1000);
  }

  elements.calls.addEventListener('click', (event) => {
    if (event.target.closest('select, button')) {
      return;
    }
    const card = event.target.closest('[data-call-id]');
    if (card) {
      selectCall(card.dataset.callId);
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
    selectCall(card.dataset.callId, true);
  });

  elements.mapObjects.addEventListener('click', (event) => {
    const node = event.target.closest('[data-map-scp]');
    if (node) {
      selectScp(node.dataset.mapScp);
    }
  });

  elements.mapInfo.addEventListener('click', (event) => {
    const addButton = event.target.closest('[data-map-add-call]');
    if (addButton) {
      const scpId = addButton.dataset.mapAddCall;
      const result = game.addCall(scpId, 'routine');
      if (result.ok) {
        selectCall(result.call.id);
        showMessage(`Добавлен рутинный вызов ${scpId}.`);
      } else {
        showMessage(result.error, true);
        render();
      }
      return;
    }
    const openButton = event.target.closest('[data-map-open-call]');
    if (openButton) {
      selectCall(openButton.dataset.mapOpenCall);
    }
  });

  elements.callDetail.addEventListener('change', (event) => {
    const select = event.target.closest('[data-procedure-call]');
    if (!select) {
      return;
    }
    const result = game.setProcedure(select.dataset.procedureCall, select.value);
    if (!result.ok) {
      showMessage(result.error, true);
      const call = game.calls.find((item) => item.id === select.dataset.procedureCall);
      select.value = call?.procedure || '';
      return;
    }
    render();
  });

  elements.callDetail.addEventListener('click', (event) => {
    const button = event.target.closest('[data-open-knowledge]');
    if (!button) {
      return;
    }
    elements.knowledgePanel.open = true;
    if (typeof elements.knowledgePanel.scrollIntoView === 'function') {
      elements.knowledgePanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  elements.teams.addEventListener('click', (event) => {
    const button = event.target.closest('[data-assign-team]');
    if (!button) {
      return;
    }
    const call = game.calls.find((item) => item.id === selectedCallId);
    if (!call || call.status !== 'queued') {
      showMessage('Сначала выберите вызов из очереди.', true);
      return;
    }
    if (!call.procedure) {
      showMessage('Сначала выберите регламент в центральной панели.', true);
      return;
    }
    const result = game.assign(selectedCallId, button.dataset.assignTeam);
    showMessage(result.ok ? `Отряд назначен. Шанс успеха: ${result.chance}%.` : result.error, !result.ok);
    render();
  });

  elements.knowledge.addEventListener('click', (event) => {
    const studyButton = event.target.closest('[data-study-scp]');
    const hintButton = event.target.closest('[data-hint-scp]');
    if (studyButton) {
      const result = game.startStudy(studyButton.dataset.studyScp);
      showMessage(result.ok ? 'Документация открыта. Чтение займёт 5 тиков.' : result.error, !result.ok);
    }
    if (hintButton) {
      const result = game.requestHint(hintButton.dataset.hintScp);
      showMessage(result.ok ? `Эксперт подтвердил регламент: ${PROCEDURES[result.procedure]}.` : result.error, !result.ok);
    }
    render();
  });

  elements.toggle.addEventListener('click', () => {
    if (running) {
      stop();
    } else {
      start();
    }
    render();
  });

  elements.step.addEventListener('click', () => {
    game.tick();
    if (game.gameOver) {
      stop();
      showMessage('Объект скомпрометирован. Прототип завершён.', true);
    }
    render();
  });

  elements.newCall.addEventListener('click', () => {
    const result = game.spawnCall();
    if (result.ok) {
      selectCall(result.call.id);
      showMessage(`Добавлен вызов ${result.call.scpId}.`);
    } else {
      showMessage(result.error, true);
      render();
    }
  });

  elements.repair.addEventListener('click', () => {
    const result = game.startRepair();
    showMessage(result.ok ? 'Инженеры начали ремонт. Бюджет: 150.' : result.error, !result.ok);
    render();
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
})();

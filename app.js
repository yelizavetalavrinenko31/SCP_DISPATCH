(function () {
  const { DispatchGame, PROFILES, PROCEDURES, SCP_REGISTRY, CALL_TYPES } = window.SCPDispatch;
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
    log: document.getElementById('log'),
    message: document.getElementById('message'),
    toggle: document.getElementById('toggle'),
    step: document.getElementById('step'),
    newCall: document.getElementById('new-call'),
    repair: document.getElementById('repair'),
    mapPanel: document.querySelector('.map-panel'),
    mapStatus: document.getElementById('map-status'),
    mapIncidents: document.getElementById('map-incidents'),
    musicToggle: document.getElementById('music-toggle'),
    musicVolume: document.getElementById('music-volume'),
    musicStatus: document.getElementById('music-status')
  };

  const music = new window.SCPMusic.ChiptuneAmbient({ volume: 0.35 });
  let selectedCallId = game.calls[0]?.id || null;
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

  function showMessage(text, isError = false) {
    elements.message.textContent = text;
    elements.message.classList.toggle('danger-text', isError);
  }

  function statusLabel(status) {
    const labels = {
      queued: 'В очереди',
      assigned: 'Выполняется',
      closed: 'Локализована',
      incident: 'Инцидент',
      free: 'Свободен',
      busy: 'Занят',
      injured: 'Ранен'
    };
    return labels[status] || status;
  }

  function portrait(team) {
    const palettes = [
      { skin: '#d6a077', hair: '#172b2c', accent: '#f2c14e', bg: '#174b4c' },
      { skin: '#b97958', hair: '#101c22', accent: '#65c4d2', bg: '#123b3d' },
      { skin: '#8c5b46', hair: '#251b2d', accent: '#e78bb5', bg: '#243b46' },
      { skin: '#d6a077', hair: '#3b2520', accent: '#d98e32', bg: '#3b3430' },
      { skin: '#9b6a4f', hair: '#172b2c', accent: '#8de6d2', bg: '#173f40' }
    ];
    const index = Number(team.id.split('-')[1]) || 1;
    const palette = palettes[(index - 1) % palettes.length];
    const accessory = index % 2 === 0
      ? '<rect x="50" y="24" width="14" height="8" fill="#8de6d2"/>'
      : '<rect x="16" y="24" width="8" height="22" fill="#8de6d2"/>';
    return `<svg class="portrait-art" viewBox="0 0 80 80" role="img" aria-label="Портрет ${escapeHtml(team.name)}" shape-rendering="crispEdges"><rect width="80" height="80" fill="#082729"/><rect x="8" y="8" width="64" height="64" fill="${palette.bg}"/><rect x="22" y="16" width="36" height="36" fill="${palette.skin}"/><rect x="18" y="10" width="44" height="14" fill="${palette.hair}"/><rect x="26" y="29" width="6" height="6" fill="#102b2d"/><rect x="48" y="29" width="6" height="6" fill="#102b2d"/><rect x="32" y="43" width="16" height="4" fill="#7b4c3c"/><rect x="14" y="54" width="52" height="18" fill="${palette.accent}"/>${accessory}</svg>`;
  }

  function renderCalls() {
    if (game.calls.length === 0) {
      elements.calls.innerHTML = '<p class="empty">Очередь пуста.</p>';
      return;
    }
    elements.calls.innerHTML = game.calls.map((call) => {
      const callType = CALL_TYPES[call.type];
      const selected = call.id === selectedCallId ? ' selected' : '';
      const timerPercent = Math.max(0, Math.round((call.timer / call.maxTimer) * 100));
      const timer = call.status === 'queued'
        ? `<div class="timer ${call.timer <= 10 ? 'danger' : ''}"><span style="width:${timerPercent}%"></span></div><div class="meta"><span>До эскалации: ${call.timer} тиков</span></div>`
        : '';
      const assignment = call.assignedTeamId
        ? `<div class="meta"><span>Отряд: ${escapeHtml(game.teams.find((team) => team.id === call.assignedTeamId)?.name || '')}</span></div>`
        : '';
      const resultClass = call.status === 'closed' ? 'success-text' : call.status === 'incident' ? 'danger-text' : '';
      return `<article class="call-card${selected}" data-call-id="${call.id}"><div class="card-title"><h3>${call.scpId}</h3><span class="badge ${call.type}">${callType.label}</span></div><div class="meta"><span>${PROFILES[call.profile]}</span><span class="${resultClass}">${statusLabel(call.status)}</span></div>${timer}${assignment}</article>`;
    }).join('');
  }

  function renderCallDetail() {
    const call = game.calls.find((item) => item.id === selectedCallId);
    if (!call) {
      elements.callDetail.innerHTML = '<p class="empty">Выберите вызов в очереди, чтобы увидеть требования.</p>';
      return;
    }
    const scp = SCP_REGISTRY[call.scpId];
    const callType = CALL_TYPES[call.type];
    const assignedTeam = call.assignedTeamId
      ? game.teams.find((team) => team.id === call.assignedTeamId)
      : null;
    const procedure = call.status === 'queued'
      ? `<label class="procedure-label">Регламент<select data-procedure-call="${call.id}"><option value="">Выберите регламент</option>${Object.entries(PROCEDURES).map(([id, label]) => `<option value="${id}" ${call.procedure === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`
      : '';
    const assignment = assignedTeam
      ? `<div class="requirements"><strong>Отряд:</strong> ${escapeHtml(assignedTeam.name)}<br><strong>Осталось:</strong> ${assignedTeam.task?.remaining ?? 0} тиков</div>`
      : '';
    const knownHint = game.knowledge[call.scpId]
      ? `<div class="meta"><span>Известный подход: ${PROCEDURES[scp.procedure]}</span></div>`
      : '';
    elements.callDetail.innerHTML = `<div class="detail-header"><div><p class="eyebrow">ВЫБРАННЫЙ ВЫЗОВ</p><h3>${call.scpId}</h3></div><span class="badge ${call.type}">${callType.label}</span></div><p class="detail-conditions">${escapeHtml(scp.conditions)}</p><div class="requirements"><strong>Требования:</strong> ${PROFILES[call.profile]}<br><strong>Статус:</strong> ${statusLabel(call.status)}</div>${procedure}${assignment}${knownHint}<div class="detail-footer"><span>До эскалации: ${call.status === 'queued' ? call.timer : '—'} тиков</span><span>Выберите регламент и отряд</span></div>`;
  }

  function renderTeams() {
    const selectedCall = game.calls.find((call) => call.id === selectedCallId && call.status === 'queued');
    elements.teams.innerHTML = game.teams.map((team) => {
      const chance = selectedCall ? game.getSuccessChance(selectedCall.id, team.id) : null;
      const task = team.task ? `<div class="meta"><span>${team.task.type === 'repair' ? 'Ремонт' : 'Миссия'}: ${team.task.remaining} тиков</span></div>` : '';
      const injury = team.status === 'injured' ? `<div class="meta danger-text"><span>Восстановление: ${team.injuryTicks} тиков</span></div>` : '';
      const expertise = team.expertise.length > 0 ? team.expertise.join(', ') : 'Нет';
      const assignButton = selectedCall
        ? `<button data-assign-team="${team.id}" ${team.status !== 'free' || !selectedCall.procedure ? 'disabled' : ''}>${selectedCall.procedure ? `Назначить · ${chance}%` : 'Выберите регламент'}</button>`
        : '';
      return `<article class="team-card ${team.status}"><div class="team-portrait">${portrait(team)}<span class="badge">${statusLabel(team.status)}</span></div><div class="team-info"><h3>${escapeHtml(team.name)}</h3><p>${PROFILES[team.profile]}</p><div class="meta"><span>Надёжность: ${team.reliability}</span><span>Усталость: ${team.fatigue}</span></div><div class="meta"><span>Экспертиза: ${expertise}</span></div>${task}${injury}${assignButton}</div></article>`;
    }).join('');
  }

  function renderKnowledge() {
    elements.knowledge.innerHTML = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
      const known = Boolean(game.knowledge[scpId]);
      const reading = game.activeReading?.scpId === scpId;
      const procedure = known ? PROCEDURES[scp.procedure] : 'Регламент неизвестен';
      return `<article class="knowledge-card"><div class="card-title"><h3>${scpId}</h3><span class="badge">${known ? 'Изучена' : 'Черновик'}</span></div><p>${escapeHtml(scp.conditions)}</p><div class="meta"><span>Подход: ${procedure}</span></div>${reading ? `<div class="meta">Чтение: ${game.activeReading.remaining} тиков</div>` : ''}<div class="knowledge-actions"><button data-study-scp="${scpId}" ${known || game.activeReading ? 'disabled' : ''}>Изучить · 5 тиков</button><button data-hint-scp="${scpId}" ${known ? 'disabled' : ''}>Запросить эксперта</button></div></article>`;
    }).join('');
  }

  function renderLog() {
    const entries = game.log.slice(-14).reverse();
    elements.log.innerHTML = entries.length > 0
      ? entries.map((entry) => `<div>${escapeHtml(entry)}</div>`).join('')
      : '<p class="empty">Событий пока нет.</p>';
  }

  function renderMusic() {
    elements.musicToggle.textContent = music.enabled ? 'Музыка: вкл' : 'Музыка: выкл';
    elements.musicToggle.classList.toggle('active', music.enabled);
    elements.musicStatus.textContent = music.enabled ? '8-bit ambient // ON' : 'нажмите для запуска';
    elements.musicVolume.value = String(Math.round(music.volume * 100));
  }

  function render() {
    const incidents = game.calls.filter((call) => call.status === 'incident').length;
    elements.integrity.textContent = `${game.integrity}%`;
    elements.integrity.classList.toggle('danger-text', game.integrity <= 30);
    elements.budget.textContent = String(game.budget);
    elements.rating.textContent = String(game.rating);
    elements.tick.textContent = String(game.tickCount);
    elements.incidentCount.textContent = `Инциденты: ${incidents}`;
    elements.mapIncidents.textContent = `${incidents} инцидентов`;
    elements.mapStatus.textContent = `SITE-31 // ${game.gameOver ? 'COMPROMISED' : incidents > 0 ? 'ALERT' : 'ONLINE'}`;
    elements.mapPanel.classList.toggle('alert', incidents > 0 || game.gameOver);
    elements.toggle.textContent = game.gameOver ? 'Игра окончена' : running ? 'Пауза' : 'Пуск';
    elements.toggle.disabled = game.gameOver;
    elements.step.disabled = game.gameOver;
    renderCalls();
    renderCallDetail();
    renderTeams();
    renderKnowledge();
    renderLog();
    renderMusic();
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
    if (!card) {
      return;
    }
    selectedCallId = card.dataset.callId;
    render();
  });

  elements.callDetail.addEventListener('change', (event) => {
    const select = event.target.closest('[data-procedure-call]');
    if (!select) {
      return;
    }
    const result = game.setProcedure(select.dataset.procedureCall, select.value);
    if (!result.ok) {
      showMessage(result.error, true);
    }
    render();
  });

  elements.teams.addEventListener('click', (event) => {
    const button = event.target.closest('[data-assign-team]');
    if (!button || !selectedCallId) {
      showMessage('Сначала выберите вызов в очереди.', true);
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
    const scpIds = Object.keys(SCP_REGISTRY);
    const types = Object.keys(CALL_TYPES);
    const scpId = scpIds[Math.floor(Math.random() * scpIds.length)];
    const type = types[Math.floor(Math.random() * types.length)];
    const result = game.addCall(scpId, type);
    if (result.ok) {
      selectedCallId = result.call.id;
    }
    showMessage(`Добавлен вызов ${scpId}.`);
    render();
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

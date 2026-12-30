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
    teams: document.getElementById('teams'),
    knowledge: document.getElementById('knowledge'),
    log: document.getElementById('log'),
    message: document.getElementById('message'),
    toggle: document.getElementById('toggle'),
    step: document.getElementById('step'),
    newCall: document.getElementById('new-call'),
    repair: document.getElementById('repair')
  };

  let selectedCallId = null;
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

  function renderCalls() {
    if (game.calls.length === 0) {
      elements.calls.innerHTML = '<p class="empty">Очередь пуста.</p>';
      return;
    }
    elements.calls.innerHTML = game.calls.map((call) => {
      const scp = SCP_REGISTRY[call.scpId];
      const callType = CALL_TYPES[call.type];
      const selected = call.id === selectedCallId ? ' selected' : '';
      const timerPercent = Math.max(0, Math.round((call.timer / call.maxTimer) * 100));
      const timer = call.status === 'queued'
        ? `<div class="timer ${call.timer <= 10 ? 'danger' : ''}"><span style="width:${timerPercent}%"></span></div><div class="meta"><span>До эскалации: ${call.timer} тиков</span></div>`
        : '';
      const procedure = call.status === 'queued'
        ? `<select data-procedure-call="${call.id}" aria-label="Регламент для ${call.scpId}"><option value="">Выберите регламент</option>${Object.entries(PROCEDURES).map(([id, label]) => `<option value="${id}" ${call.procedure === id ? 'selected' : ''}>${label}</option>`).join('')}</select>`
        : '';
      const assignment = call.assignedTeamId
        ? `<div class="meta"><span>Отряд: ${escapeHtml(game.teams.find((team) => team.id === call.assignedTeamId)?.name || '')}</span></div>`
        : '';
      const resultClass = call.status === 'closed' ? 'success-text' : call.status === 'incident' ? 'danger-text' : '';
      return `<article class="card call-card${selected}" data-call-id="${call.id}"><div class="card-title"><h3>${call.scpId}</h3><span class="badge ${call.type}">${callType.label}</span></div><div class="meta"><span>${PROFILES[call.profile]}</span><span class="${resultClass}">${statusLabel(call.status)}</span></div>${timer}${procedure}${assignment}<div class="meta"><span>Условия: ${escapeHtml(scp.conditions)}</span></div></article>`;
    }).join('');
  }

  function renderTeams() {
    const selectedCall = game.calls.find((call) => call.id === selectedCallId && call.status === 'queued');
    elements.teams.innerHTML = game.teams.map((team) => {
      const chance = selectedCall ? game.getSuccessChance(selectedCall.id, team.id) : null;
      const task = team.task ? `<div class="meta"><span>${team.task.type === 'repair' ? 'Ремонт' : 'Миссия'}: ${team.task.remaining} тиков</span></div>` : '';
      const injury = team.status === 'injured' ? `<div class="meta danger-text"><span>Восстановление: ${team.injuryTicks} тиков</span></div>` : '';
      const expertise = team.expertise.length > 0 ? team.expertise.join(', ') : 'Нет';
      const assignButton = selectedCall
        ? `<button data-assign-team="${team.id}" ${team.status !== 'free' ? 'disabled' : ''}>Назначить${chance !== null ? ` · ${chance}%` : ''}</button>`
        : '';
      return `<article class="card"><div class="card-title"><h3>${escapeHtml(team.name)}</h3><span class="badge">${statusLabel(team.status)}</span></div><div class="meta"><span>${PROFILES[team.profile]}</span><span>Надёжность: ${team.reliability}</span><span>Усталость: ${team.fatigue}</span></div><div class="meta"><span>Экспертиза: ${expertise}</span></div>${task}${injury}${assignButton}</article>`;
    }).join('');
  }

  function renderKnowledge() {
    elements.knowledge.innerHTML = Object.entries(SCP_REGISTRY).map(([scpId, scp]) => {
      const known = Boolean(game.knowledge[scpId]);
      const reading = game.activeReading?.scpId === scpId;
      const procedure = known ? PROCEDURES[scp.procedure] : 'Регламент неизвестен';
      return `<article class="card knowledge-card"><div class="card-title"><h3>${scpId}</h3><span class="badge">${known ? 'Изучена' : 'Черновик'}</span></div><p>${escapeHtml(scp.conditions)}</p><p><strong>Подход:</strong> ${procedure}</p>${reading ? `<div class="meta">Чтение: ${game.activeReading.remaining} тиков</div>` : ''}<div class="knowledge-actions"><button data-study-scp="${scpId}" ${known || game.activeReading ? 'disabled' : ''}>Изучить · 5 тиков</button><button data-hint-scp="${scpId}" ${known ? 'disabled' : ''}>Запросить эксперта</button></div></article>`;
    }).join('');
  }

  function renderLog() {
    const entries = game.log.slice(-14).reverse();
    elements.log.innerHTML = entries.length > 0
      ? entries.map((entry) => `<div>${escapeHtml(entry)}</div>`).join('')
      : '<p class="empty">Событий пока нет.</p>';
  }

  function render() {
    const incidents = game.calls.filter((call) => call.status === 'incident').length;
    elements.integrity.textContent = `${game.integrity}%`;
    elements.integrity.classList.toggle('danger-text', game.integrity <= 30);
    elements.budget.textContent = String(game.budget);
    elements.rating.textContent = String(game.rating);
    elements.tick.textContent = String(game.tickCount);
    elements.incidentCount.textContent = `Инциденты: ${incidents}`;
    elements.toggle.textContent = game.gameOver ? 'Игра окончена' : running ? 'Пауза' : 'Пуск';
    elements.toggle.disabled = game.gameOver;
    elements.step.disabled = game.gameOver;
    renderCalls();
    renderTeams();
    renderKnowledge();
    renderLog();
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

  elements.calls.addEventListener('change', (event) => {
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
    if (result.ok) {
      selectedCallId = null;
    }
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
    game.addCall(scpId, type);
    showMessage(`Добавлен вызов ${scpId}.`);
    render();
  });

  elements.repair.addEventListener('click', () => {
    const result = game.startRepair();
    showMessage(result.ok ? 'Инженеры начали ремонт. Бюджет: 150.' : result.error, !result.ok);
    render();
  });

  render();
})();

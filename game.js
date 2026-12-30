(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SCPDispatch = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const PROFILES = {
    containment: 'Отряд захвата',
    engineering: 'Инженеры',
    science: 'Учёные',
    medical: 'Медики',
    field: 'Полевая группа'
  };

  const PROCEDURES = {
    mirror: 'Зеркальный барьер',
    quiet: 'Тихий протокол',
    isolation: 'Изоляционная клетка',
    standard: 'Стандартный обход'
  };

  const LOCATIONS = {
    base: { name: 'Диспетчерская Site-31', x: 12, y: 78, kind: 'base' },
    workshop: { name: 'Мастерская', x: 27, y: 78, kind: 'workshop' },
    'containment-a': { name: 'Зал A-01', x: 47, y: 53, kind: 'scp' },
    'lab-b': { name: 'Лаборатория Б-04', x: 67.5, y: 78, kind: 'scp' },
    'hangar-c': { name: 'Ангар C-07', x: 82, y: 20, kind: 'scp' },
    'archive-d': { name: 'Архив D-02', x: 26, y: 30, kind: 'scp' },
    'reactor-e': { name: 'Реактор E-03', x: 72, y: 48, kind: 'scp' }
  };

  const SCP_REGISTRY = {
    'SCP-173': {
      title: 'SCP-173',
      name: 'Зеркальный страж',
      location: 'containment-a',
      scientist: 'Др. А. Ветров',
      lore: 'Статуя повторяет движения наблюдателя. Зеркальный барьер удерживает не только отражение, но и память комнаты.',
      conditions: 'Держать за стеклом, не смотреть в лицо, исключить доступ к зеркалам.',
      procedure: 'mirror',
      profile: 'containment'
    },
    'SCP-096': {
      title: 'SCP-096',
      name: 'Тихий гость',
      location: 'lab-b',
      scientist: 'Др. М. Соколова',
      lore: 'Реагирует на взгляд. Наблюдение ведётся через звукоизолированное стекло, а приближение возможно только с сопровождением.',
      conditions: 'Не встречаться взглядом, не приближаться без сопровождения учёных.',
      procedure: 'quiet',
      profile: 'science'
    },
    'SCP-682': {
      title: 'SCP-682',
      name: 'Ржавый титан',
      location: 'hangar-c',
      scientist: 'Инж. Р. Орлов',
      lore: 'Огромный организм в усиленном ангаре. Температурный контур и изолированная клетка держат его на расстоянии.',
      conditions: 'Изолировать в усиленной клетке, контролировать температурный режим.',
      procedure: 'isolation',
      profile: 'engineering'
    },
    'SCP-391': {
      title: 'SCP-391',
      name: 'Эхо архива',
      location: 'archive-d',
      scientist: 'Др. Л. Миронова',
      lore: 'Записывает голоса пустых коридоров и воспроизводит их через динамики. После каждого сеанса архив закрывают на повторное прослушивание.',
      conditions: 'Отключить динамики, проверить записи и не отвечать на голоса из архива.',
      procedure: 'standard',
      profile: 'science'
    },
    'SCP-512': {
      title: 'SCP-512',
      name: 'Холодный контур',
      location: 'reactor-e',
      scientist: 'Инж. Н. Волкова',
      lore: 'Аномалия живёт в температурном контуре реактора. Каждое включение обогрева вызывает новый отклик в системе охлаждения.',
      conditions: 'Поддерживать холодный контур, проверять клапаны и не включать обогрев без разрешения.',
      procedure: 'isolation',
      profile: 'engineering'
    }
  };

  const CALL_TYPES = {
    routine: { label: 'Рутина', timer: 60, rating: 10 },
    urgent: { label: 'Срочно', timer: 35, rating: 20 },
    critical: { label: 'Критично', timer: 18, rating: 35 }
  };

  const TEAM_TEMPLATES = [
    { id: 'team-1', name: 'Захват-1', profile: 'containment', reliability: 90, expertise: ['SCP-173'] },
    { id: 'team-2', name: 'Инженеры-1', profile: 'engineering', reliability: 85, expertise: ['SCP-682'] },
    { id: 'team-3', name: 'Учёные-1', profile: 'science', reliability: 80, expertise: ['SCP-096'] },
    { id: 'team-4', name: 'Медик-1', profile: 'medical', reliability: 75, expertise: [] },
    { id: 'team-5', name: 'Рейнджеры-1', profile: 'field', reliability: 70, expertise: ['SCP-173', 'SCP-096'] }
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  class DispatchGame {
    constructor(options = {}) {
      this.random = options.random || Math.random;
      this.autoSpawn = options.autoSpawn === true;
      this.tickCount = 0;
      this.integrity = 100;
      this.budget = 1000;
      this.rating = 0;
      this.gameOver = false;
      this.calls = [];
      this.nextCallId = 1;
      this.knowledge = {};
      this.activeReading = null;
      this.log = [];
      this.teams = TEAM_TEMPLATES.map((team) => ({
        ...team,
        expertise: [...team.expertise],
        status: 'free',
        fatigue: 0,
        task: null,
        injuryTicks: 0,
        location: 'base'
      }));
    }

    getActiveCalls(scpId) {
      return this.calls.filter((call) => (
        ['queued', 'assigned', 'incident'].includes(call.status)
        && (!scpId || call.scpId === scpId)
      ));
    }

    getActiveCall(scpId) {
      const calls = this.getActiveCalls(scpId);
      return calls.length > 0 ? calls[calls.length - 1] : null;
    }

    getScpStatus(scpId) {
      const calls = this.getActiveCalls(scpId);
      if (calls.some((call) => call.status === 'incident')) {
        return 'incident';
      }
      if (calls.some((call) => call.status === 'assigned')) {
        return 'assigned';
      }
      if (calls.some((call) => call.status === 'queued')) {
        return 'queued';
      }
      return 'contained';
    }

    addCall(scpId, type = 'routine') {
      if (!SCP_REGISTRY[scpId] || !CALL_TYPES[type]) {
        return { ok: false, error: 'Неизвестная SCP или тип вызова' };
      }
      if (this.getActiveCall(scpId)) {
        return { ok: false, error: `${scpId} уже имеет активный вызов` };
      }
      const scp = SCP_REGISTRY[scpId];
      const callType = CALL_TYPES[type];
      const call = {
        id: `call-${this.nextCallId++}`,
        scpId,
        type,
        profile: scp.profile,
        timer: callType.timer,
        maxTimer: callType.timer,
        status: 'queued',
        procedure: null,
        assignedTeamId: null
      };
      this.calls.push(call);
      this.log.push(`[${this.tickCount}] Новый вызов: ${scpId}, ${callType.label}`);
      return { ok: true, call };
    }

    setProcedure(callId, procedure) {
      const call = this.calls.find((item) => item.id === callId);
      if (!call || call.status !== 'queued' || !PROCEDURES[procedure]) {
        return { ok: false, error: 'Нельзя изменить регламент этого вызова' };
      }
      call.procedure = procedure;
      return { ok: true };
    }

    getSuccessChance(callId, teamId) {
      const call = this.calls.find((item) => item.id === callId);
      const team = this.teams.find((item) => item.id === teamId);
      if (!call || !team) {
        return null;
      }
      const scp = SCP_REGISTRY[call.scpId];
      let chance = 95;
      if (call.procedure !== scp.procedure) {
        chance -= 30;
      }
      if (team.profile !== call.profile) {
        chance -= 25;
      }
      if (team.expertise.includes(call.scpId)) {
        chance += 10;
      }
      if (team.fatigue >= 3) {
        chance -= 10;
      }
      return clamp(chance, 25, 98);
    }

    assign(callId, teamId) {
      const call = this.calls.find((item) => item.id === callId);
      const team = this.teams.find((item) => item.id === teamId);
      if (!call || call.status !== 'queued') {
        return { ok: false, error: 'Вызов недоступен для назначения' };
      }
      if (!team || team.status !== 'free') {
        return { ok: false, error: 'Отряд недоступен' };
      }
      if (!call.procedure) {
        return { ok: false, error: 'Сначала выберите регламент' };
      }
      const chance = this.getSuccessChance(call.id, team.id);
      const duration = 5 + Math.floor(this.random() * 11);
      const location = SCP_REGISTRY[call.scpId].location;
      call.status = 'assigned';
      call.assignedTeamId = team.id;
      team.status = 'busy';
      team.location = location;
      team.task = { type: 'mission', callId: call.id, remaining: duration, chance, location };
      this.log.push(`[${this.tickCount}] ${team.name} выехал в ${LOCATIONS[location].name}: ${call.scpId}, шанс ${chance}%`);
      return { ok: true, chance, duration };
    }

    requestHint(scpId) {
      if (!SCP_REGISTRY[scpId]) {
        return { ok: false, error: 'Неизвестная SCP' };
      }
      const expert = this.teams.find((team) => team.status === 'free' && team.expertise.includes(scpId));
      if (!expert) {
        return { ok: false, error: 'Свободного эксперта по этой SCP нет' };
      }
      this.knowledge[scpId] = true;
      this.log.push(`[${this.tickCount}] ${expert.name} подсказал регламент ${scpId}`);
      return { ok: true, procedure: SCP_REGISTRY[scpId].procedure };
    }

    startStudy(scpId) {
      if (!SCP_REGISTRY[scpId]) {
        return { ok: false, error: 'Неизвестная SCP' };
      }
      if (this.knowledge[scpId]) {
        return { ok: false, error: 'Регламент уже изучен' };
      }
      if (this.activeReading) {
        return { ok: false, error: 'Диспетчер уже читает документацию' };
      }
      this.activeReading = { scpId, remaining: 5 };
      this.log.push(`[${this.tickCount}] Диспетчер начал изучать документацию ${scpId}`);
      return { ok: true };
    }

    startRepair() {
      const engineer = this.teams.find((team) => team.profile === 'engineering' && team.status === 'free');
      if (!engineer) {
        return { ok: false, error: 'Свободных инженеров нет' };
      }
      if (this.budget < 150) {
        return { ok: false, error: 'Недостаточно бюджета' };
      }
      if (this.integrity >= 100) {
        return { ok: false, error: 'Целостность уже максимальна' };
      }
      this.budget -= 150;
      engineer.status = 'busy';
      engineer.location = 'workshop';
      engineer.task = { type: 'repair', remaining: 10, location: 'workshop' };
      this.log.push(`[${this.tickCount}] Инженеры выехали в мастерскую для ремонта объекта`);
      return { ok: true };
    }

    completeTask(team) {
      const task = team.task;
      team.task = null;
      team.status = 'free';
      team.location = 'base';
      if (task.type === 'repair') {
        this.integrity = clamp(this.integrity + 20, 0, 100);
        this.log.push(`[${this.tickCount}] Ремонт завершён, integrity ${this.integrity}%`);
        return;
      }
      const call = this.calls.find((item) => item.id === task.callId);
      team.fatigue += 1;
      if (!call) {
        return;
      }
      const roll = this.random() * 100;
      if (roll < task.chance) {
        call.status = 'closed';
        this.rating += CALL_TYPES[call.type].rating;
        this.log.push(`[${this.tickCount}] Успех: ${call.scpId} локализована`);
        return;
      }
      call.status = 'incident';
      this.integrity -= 5;
      if (this.random() < 0.3) {
        team.status = 'injured';
        team.injuryTicks = 30;
        this.log.push(`[${this.tickCount}] Провал: ${team.name} ранен`);
      } else {
        this.log.push(`[${this.tickCount}] Провал: ${call.scpId} перешла в инцидент`);
      }
    }

    spawnCall() {
      const scpIds = Object.keys(SCP_REGISTRY).filter((scpId) => !this.getActiveCall(scpId));
      if (scpIds.length === 0) {
        return { ok: false, error: 'Все объекты уже имеют активные вызовы' };
      }
      const types = Object.keys(CALL_TYPES);
      const scpIndex = Math.min(scpIds.length - 1, Math.floor(this.random() * scpIds.length));
      const typeIndex = Math.min(types.length - 1, Math.floor(this.random() * types.length));
      return this.addCall(scpIds[scpIndex], types[typeIndex]);
    }

    tick() {
      if (this.gameOver) {
        return;
      }
      this.tickCount += 1;
      if (this.activeReading) {
        this.activeReading.remaining -= 1;
        if (this.activeReading.remaining <= 0) {
          this.knowledge[this.activeReading.scpId] = true;
          this.log.push(`[${this.tickCount}] Документация ${this.activeReading.scpId} изучена`);
          this.activeReading = null;
        }
      }
      for (const team of this.teams) {
        if (team.status === 'injured') {
          team.injuryTicks -= 1;
          if (team.injuryTicks <= 0) {
            team.status = 'free';
            team.location = 'base';
            team.reliability = Math.max(50, team.reliability - 5);
            this.log.push(`[${this.tickCount}] ${team.name} вернулся в строй`);
          }
        } else if (team.status === 'busy' && team.task) {
          team.task.remaining -= 1;
          if (team.task.remaining <= 0) {
            this.completeTask(team);
          }
        }
      }
      for (const call of this.calls) {
        if (call.status !== 'queued') {
          continue;
        }
        call.timer -= 1;
        if (call.timer <= 0) {
          call.status = 'incident';
          if (call.type === 'critical') {
            this.integrity -= 10;
          }
          this.log.push(`[${this.tickCount}] Просрочка: ${call.scpId} перешла в инцидент`);
        }
      }
      if (this.autoSpawn && this.tickCount % 15 === 0) {
        this.spawnCall();
      }
      const incidents = this.calls.filter((call) => call.status === 'incident').length;
      if (incidents > 0) {
        this.integrity -= incidents;
      }
      if (this.integrity <= 0) {
        this.integrity = 0;
        this.gameOver = true;
        this.log.push(`[${this.tickCount}] Объект скомпрометирован`);
      }
    }
  }

  return { DispatchGame, PROFILES, PROCEDURES, LOCATIONS, SCP_REGISTRY, CALL_TYPES };
});

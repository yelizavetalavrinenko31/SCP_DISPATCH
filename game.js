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

  const SCP_REGISTRY = {
    'SCP-173': {
      title: 'SCP-173',
      conditions: 'Держать за стеклом, не смотреть в лицо, исключить доступ к зеркалам.',
      procedure: 'mirror',
      profile: 'containment'
    },
    'SCP-096': {
      title: 'SCP-096',
      conditions: 'Не встречаться взглядом, не приближаться без сопровождения учёных.',
      procedure: 'quiet',
      profile: 'science'
    },
    'SCP-682': {
      title: 'SCP-682',
      conditions: 'Изолировать в усиленной клетке, контролировать температурный режим.',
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
        injuryTicks: 0
      }));
    }

    addCall(scpId, type = 'routine') {
      if (!SCP_REGISTRY[scpId] || !CALL_TYPES[type]) {
        return { ok: false, error: 'Неизвестная SCP или тип вызова' };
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
      call.status = 'assigned';
      call.assignedTeamId = team.id;
      team.status = 'busy';
      team.task = { type: 'mission', callId: call.id, remaining: duration, chance };
      this.log.push(`[${this.tickCount}] ${team.name} назначен на ${call.scpId}, шанс ${chance}%`);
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
      engineer.task = { type: 'repair', remaining: 10 };
      this.log.push(`[${this.tickCount}] Инженеры начали ремонт объекта`);
      return { ok: true };
    }

    completeTask(team) {
      const task = team.task;
      team.task = null;
      team.status = 'free';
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
      const scpIds = Object.keys(SCP_REGISTRY);
      const types = Object.keys(CALL_TYPES);
      const scpId = scpIds[Math.floor(this.random() * scpIds.length)];
      const type = types[Math.floor(this.random() * types.length)];
      this.addCall(scpId, type);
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

  return { DispatchGame, PROFILES, PROCEDURES, SCP_REGISTRY, CALL_TYPES };
});

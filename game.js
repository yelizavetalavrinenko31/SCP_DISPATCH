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
    base: { name: 'Диспетчерская Site-31', x: 14.4, y: 69.4, kind: 'base' },
    barracks: { name: 'Казарма оперативников', x: 13.8, y: 30.8, kind: 'barracks' },
    workshop: { name: 'Мастерская', x: 36.9, y: 65.3, kind: 'workshop' },
    'containment-a': { name: 'Вольер A-01', x: 54.4, y: 27.8, kind: 'scp' },
    'lab-b': { name: 'Вольер Б-04', x: 60, y: 66.7, kind: 'scp' },
    'hangar-c': { name: 'Ангар C-07', x: 78.8, y: 22.9, kind: 'scp' },
    'archive-d': { name: 'Архив D-02', x: 34.7, y: 26.4, kind: 'scp' },
    'reactor-e': { name: 'Реактор E-03', x: 83.1, y: 66, kind: 'scp' }
  };

  const SCP_REGISTRY = {
    'SCP-173': {
      title: 'SCP-173',
      name: 'Зеркальный страж',
      location: 'containment-a',
      scientist: 'Др. А. Ветров',
      threat: 'EUCLID',
      classification: 'Кинетическая аномалия',
      origin: 'Заброшенный завод зеркал, сектор A',
      quote: 'Я помню каждое ваше движение.',
      lore: 'Статуя повторяет движения наблюдателя. Зеркальный барьер удерживает не только отражение, но и память комнаты.',
      backstory: 'Объект найден в заброшенном цехе, где рабочие видели, как статуя повторяет их движения через несколько секунд. Др. Ветров установил, что аномалия запоминает не только жесты, но и интонацию голоса. После первого контакта в цехе остались только отражения отсутствующих людей.',
      abilities: ['Копирование движений', 'Эхо голоса', 'Неподвижность'],
      conditions: 'Держать за стеклом, не смотреть в лицо, исключить доступ к зеркалам.',
      procedure: 'mirror',
      profile: 'containment',
      alert: 'В вольере A-01 отражение снова повернуло голову.',
      failure: 'Зеркальный барьер треснул, и в коридоре появилось чужое отражение.',
      outcome: 'Зеркальный барьер восстановлен.',
      stats: { danger: 82, control: 68, anomaly: 94, risk: 76, stability: 62 },
      events: [
        { text: 'Отражение повторило команду отряда с опозданием.', chance: 5 },
        { text: 'В стекле проявился коридор, которого нет на схеме.', chance: -5 }
      ]
    },
    'SCP-096': {
      title: 'SCP-096',
      name: 'Тихий гость',
      location: 'lab-b',
      scientist: 'Др. М. Соколова',
      threat: 'EUCLID',
      classification: 'Акустическая аномалия',
      origin: 'Звукоизолированная лаборатория Б-04',
      quote: 'Не смотрите на меня. Слушайте.',
      lore: 'Реагирует на взгляд. Наблюдение ведётся через звукоизолированное стекло, а приближение возможно только с сопровождением.',
      backstory: 'В лабораторию Б-04 объект попал вместе с записью голоса пропавшего техника. С тех пор сотрудники слышат свои мысли вслух, а дежурные находят на стекле отпечатки, которых не оставляли. Др. Соколова ведёт наблюдение только через акустический барьер.',
      abilities: ['Захват взгляда', 'Копирование голоса', 'Акустическая тишина'],
      conditions: 'Не встречаться взглядом, не приближаться без сопровождения учёных.',
      procedure: 'quiet',
      profile: 'science',
      alert: 'В вольере Б-04 пропал голос дежурного.',
      failure: 'Тихий протокол нарушен: объект повторил голос диспетчера.',
      outcome: 'Акустический барьер восстановлен.',
      stats: { danger: 74, control: 82, anomaly: 88, risk: 64, stability: 74 },
      events: [
        { text: 'Объект повторил голос ведущего отряда.', chance: 5 },
        { text: 'Звукоизоляция на секунду исчезла.', chance: -5 }
      ]
    },
    'SCP-682': {
      title: 'SCP-682',
      name: 'Ржавый титан',
      location: 'hangar-c',
      scientist: 'Инж. Р. Орлов',
      threat: 'EUCLID',
      classification: 'Биомеханическая аномалия',
      origin: 'Покинутый ангар C-07',
      quote: 'Железо помнит каждый удар.',
      lore: 'Огромный организм в усиленном ангаре. Температурный контур и изолированная клетка держат его на расстоянии.',
      backstory: 'Титан поднялся из разобранного ангара после серии коротких замыканий. Инженер Орлов заметил, что металл на его теле ржавеет не от времени, а от прикосновения. Первая попытка захвата закончилась деформацией ворот и эвакуацией смены.',
      abilities: ['Коррозия металла', 'Магнитное поле', 'Сверхсила'],
      conditions: 'Изолировать в усиленной клетке, контролировать температурный режим.',
      procedure: 'isolation',
      profile: 'engineering',
      alert: 'В ангаре C-07 температурный контур вышел из нормы.',
      failure: 'Изоляционная клетка деформирована, ангар переведён в аварийный режим.',
      outcome: 'Температурный контур стабилизирован.',
      stats: { danger: 96, control: 72, anomaly: 86, risk: 92, stability: 45 },
      events: [
        { text: 'Металлические ворота ответили на команду отряда.', chance: 5 },
        { text: 'Контур перегрева привёл к короткому замыканию.', chance: -5 }
      ]
    },
    'SCP-391': {
      title: 'SCP-391',
      name: 'Эхо архива',
      location: 'archive-d',
      scientist: 'Др. Л. Миронова',
      threat: 'SAFE',
      classification: 'Акустическая аномалия',
      origin: 'Подземный архив D-02',
      quote: 'Ваш голос уже записан.',
      lore: 'Записывает голоса пустых коридоров и воспроизводит их через динамики. После каждого сеанса архив закрывают на повторное прослушивание.',
      backstory: 'Архив начал воспроизводить голоса сотрудников, которые числились пропавшими ещё до постройки Site-31. Др. Миронова обнаружила, что объект не искажает речь, а запоминает последний страх человека. Теперь каждая запись помечена датой и именем.',
      abilities: ['Запись голоса', 'Эхо коридоров', 'Петля памяти'],
      conditions: 'Отключить динамики, проверить записи и не отвечать на голоса из архива.',
      procedure: 'standard',
      profile: 'science',
      alert: 'Архив D-02 воспроизводит голос, которого нет в списке персонала.',
      failure: 'Архив включил запись с голосом диспетчера и заблокировал выход.',
      outcome: 'Записи архивированы, динамики отключены.',
      stats: { danger: 48, control: 90, anomaly: 72, risk: 42, stability: 88 },
      events: [
        { text: 'В динамиках прозвучало имя нового сотрудника.', chance: 5 },
        { text: 'Коридор на записи стал длиннее реального.', chance: -5 }
      ]
    },
    'SCP-512': {
      title: 'SCP-512',
      name: 'Холодный контур',
      location: 'reactor-e',
      scientist: 'Инж. Н. Волкова',
      threat: 'EUCLID',
      classification: 'Термодинамическая аномалия',
      origin: 'Аварийный контур реактора E-03',
      quote: 'Огонь ответит на ваше тепло.',
      lore: 'Аномалия живёт в температурном контуре реактора. Каждое включение обогрева вызывает новый отклик в системе охлаждения.',
      backstory: 'Объект проявился после аварии на реакторе, когда охлаждение остановилось, а температура продолжала расти. Инженер Волкова заметила, что аномалия поглощает тепло не равномерно: она отвечает на каждый импульс обогрева собственным холодным импульсом.',
      abilities: ['Холодный импульс', 'Поглощение тепла', 'Скачки давления'],
      conditions: 'Поддерживать холодный контур, проверять клапаны и не включать обогрев без разрешения.',
      procedure: 'isolation',
      profile: 'engineering',
      alert: 'В реакторе E-03 температура контура упала ниже нормы.',
      failure: 'Холодный контур вышел из строя, давление в реакторе растёт.',
      outcome: 'Холодный контур стабилизирован.',
      stats: { danger: 90, control: 76, anomaly: 91, risk: 84, stability: 55 },
      events: [
        { text: 'Клапан закрылся без команды оператора.', chance: 5 },
        { text: 'Температурный датчик показал пламя в холодной зоне.', chance: -5 }
      ]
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

  function formatTime(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  class DispatchGame {
    constructor(options = {}) {
      this.random = options.random || Math.random;
      this.autoSpawn = options.autoSpawn === true;
      this.events = options.events === true;
      this.defaultProcedure = options.defaultProcedure || null;
      this.targetRating = options.targetRating || 200;
      this.tickCount = 0;
      this.integrity = 100;
      this.budget = 1000;
      this.rating = 0;
      this.gameOver = false;
      this.gameWon = false;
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
        location: 'barracks'
      }));
    }

    logEvent(message) {
      this.log.push(`[${formatTime(this.tickCount)}] ${message}`);
    }

    checkVictory() {
      if (!this.gameWon && !this.gameOver && this.rating >= this.targetRating) {
        this.gameWon = true;
        this.logEvent(`Цель выполнена: рейтинг ${this.rating}/${this.targetRating}. Site-31 удержан.`);
      }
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
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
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
        procedure: this.defaultProcedure,
        assignedTeamId: null,
        brief: scp.alert,
        event: null
      };
      this.calls.push(call);
      this.logEvent(`Новый вызов: ${scpId}. ${scp.alert}`);
      return { ok: true, call };
    }

    setProcedure(callId, procedure) {
      const call = this.calls.find((item) => item.id === callId);
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
      }
      if (!call || !['queued', 'incident'].includes(call.status) || !PROCEDURES[procedure]) {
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
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
      }
      if (!call || !['queued', 'incident'].includes(call.status)) {
        return { ok: false, error: 'Вызов недоступен для назначения' };
      }
      if (!team || team.status !== 'free') {
        return { ok: false, error: 'Отряд недоступен' };
      }
      if (!call.procedure) {
        return { ok: false, error: 'Сначала выберите регламент' };
      }
      const wasIncident = call.status === 'incident';
      const chance = this.getSuccessChance(call.id, team.id);
      const duration = 5 + Math.floor(this.random() * 11);
      const location = SCP_REGISTRY[call.scpId].location;
      call.status = 'assigned';
      call.assignedTeamId = team.id;
      call.event = null;
      team.status = 'busy';
      team.location = location;
      team.task = {
        type: 'mission',
        callId: call.id,
        remaining: duration,
        duration,
        chance,
        location,
        eventAt: this.events ? Math.max(1, Math.floor(duration / 2)) : null,
        event: null
      };
      this.logEvent(`${wasIncident ? 'Срочная операция' : 'Выезд'}: ${call.scpId} → ${LOCATIONS[location].name}; отряд ${team.name}, шанс ${chance}%`);
      return { ok: true, chance, duration };
    }

    requestHint(scpId) {
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
      }
      if (!SCP_REGISTRY[scpId]) {
        return { ok: false, error: 'Неизвестная SCP' };
      }
      const expert = this.teams.find((team) => team.status === 'free' && team.expertise.includes(scpId));
      if (!expert) {
        return { ok: false, error: 'Свободного эксперта по этой SCP нет' };
      }
      this.knowledge[scpId] = true;
      this.logEvent(`${expert.name} подсказал регламент ${scpId}`);
      return { ok: true, procedure: SCP_REGISTRY[scpId].procedure };
    }

    startStudy(scpId) {
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
      }
      if (!SCP_REGISTRY[scpId]) {
        return { ok: false, error: 'Неизвестная SCP' };
      }
      if (this.knowledge[scpId]) {
        return { ok: false, error: 'Регламент уже изучен' };
      }
      if (this.activeReading) {
        return { ok: false, error: 'Диспетчер уже читает документацию' };
      }
      this.activeReading = { scpId, remaining: 5, duration: 5 };
      this.logEvent(`Диспетчер начал изучать документацию ${scpId}`);
      return { ok: true };
    }

    startRepair() {
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
      }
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
      engineer.task = { type: 'repair', remaining: 10, duration: 10, location: 'workshop', event: null };
      this.logEvent('Инженеры выехали в мастерскую для ремонта объекта');
      return { ok: true };
    }

    completeTask(team) {
      const task = team.task;
      team.task = null;
      team.status = 'free';
      team.location = 'barracks';
      if (task.type === 'repair') {
        this.integrity = clamp(this.integrity + 20, 0, 100);
        this.logEvent(`Ремонт завершён, integrity ${this.integrity}%`);
        return;
      }
      const call = this.calls.find((item) => item.id === task.callId);
      team.fatigue += 1;
      if (!call) {
        return;
      }
      const scp = SCP_REGISTRY[call.scpId];
      const roll = this.random() * 100;
      if (roll < task.chance) {
        call.status = 'closed';
        this.rating += CALL_TYPES[call.type].rating;
        this.logEvent(`Успех: объект ${call.scpId} локализован. ${scp.outcome}`);
        return;
      }
      call.status = 'incident';
      this.integrity -= 5;
      if (this.random() < 0.3) {
        team.status = 'injured';
        team.injuryTicks = 30;
        this.logEvent(`Провал: ${team.name} ранен. ${scp.failure}`);
      } else {
        this.logEvent(`Провал: объект ${call.scpId} перешёл в инцидент. ${scp.failure}`);
      }
    }

    spawnCall() {
      if (this.gameOver || this.gameWon) {
        return { ok: false, error: 'Игра завершена' };
      }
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
      if (this.gameOver || this.gameWon) {
        return;
      }
      this.tickCount += 1;
      if (this.activeReading) {
        this.activeReading.remaining -= 1;
        if (this.activeReading.remaining <= 0) {
          this.knowledge[this.activeReading.scpId] = true;
          this.logEvent(`Документация ${this.activeReading.scpId} изучена`);
          this.activeReading = null;
        }
      }
      for (const team of this.teams) {
        if (team.status === 'injured') {
          team.injuryTicks -= 1;
          if (team.injuryTicks <= 0) {
            team.status = 'free';
            team.location = 'barracks';
            team.reliability = Math.max(50, team.reliability - 5);
            this.logEvent(`${team.name}: возвращение в казарму, отряд снова в строю`);
          }
        } else if (team.status === 'busy' && team.task) {
          const task = team.task;
          const call = task.type === 'mission'
            ? this.calls.find((item) => item.id === task.callId)
            : null;
          if (this.events && call && !task.event && task.eventAt && task.remaining <= task.eventAt) {
            const events = SCP_REGISTRY[call.scpId].events;
            if (events.length > 0) {
              const event = events[Math.min(events.length - 1, Math.floor(this.random() * events.length))];
              task.event = event;
              task.chance = clamp(task.chance + event.chance, 25, 98);
              call.event = event.text;
              this.logEvent(`${team.name}: ${event.text}`);
            }
          }
          task.remaining -= 1;
          if (task.remaining <= 0) {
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
          this.logEvent(`Просрочка: объект ${call.scpId} перешёл в инцидент. ${SCP_REGISTRY[call.scpId].failure}`);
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
        this.logEvent('Объект скомпрометирован');
        return;
      }
      this.checkVictory();
    }
  }

  return { DispatchGame, PROFILES, PROCEDURES, LOCATIONS, SCP_REGISTRY, CALL_TYPES, formatTime };
});

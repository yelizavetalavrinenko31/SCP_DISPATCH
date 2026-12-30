const test = require('node:test');
const assert = require('node:assert/strict');
const { DispatchGame, LOCATIONS, SCP_REGISTRY } = require('../game.js');

function sequence(values) {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

test('correct procedure and expertise give the highest chance', () => {
  const game = new DispatchGame({ random: () => 0 });
  const { call } = game.addCall('SCP-173');
  game.setProcedure(call.id, 'mirror');
  assert.equal(game.getSuccessChance(call.id, 'team-1'), 98);
});

test('wrong procedure and wrong profile reduce chance', () => {
  const game = new DispatchGame({ random: () => 0 });
  const { call } = game.addCall('SCP-173');
  game.setProcedure(call.id, 'quiet');
  assert.equal(game.getSuccessChance(call.id, 'team-1'), 75);
  game.setProcedure(call.id, 'mirror');
  assert.equal(game.getSuccessChance(call.id, 'team-2'), 70);
});

test('assignment requires a procedure and a free team', () => {
  const game = new DispatchGame({ random: () => 0 });
  const { call } = game.addCall('SCP-173');
  assert.equal(game.assign(call.id, 'team-1').ok, false);
  game.setProcedure(call.id, 'mirror');
  assert.equal(game.assign(call.id, 'team-1').ok, true);
  assert.equal(game.assign(call.id, 'team-1').ok, false);
});

test('default procedure allows immediate assignment when enabled', () => {
  const game = new DispatchGame({ random: () => 0, defaultProcedure: 'standard' });
  const { call } = game.addCall('SCP-173');
  assert.equal(call.procedure, 'standard');
  assert.equal(game.assign(call.id, 'team-1').ok, true);
});

test('successful mission closes call and adds rating', () => {
  const game = new DispatchGame({ random: () => 0 });
  const { call } = game.addCall('SCP-173', 'routine');
  game.setProcedure(call.id, 'mirror');
  game.assign(call.id, 'team-1');
  for (let index = 0; index < 5; index += 1) {
    game.tick();
  }
  assert.equal(call.status, 'closed');
  assert.equal(game.rating, 10);
  assert.equal(game.integrity, 100);
  assert.equal(game.teams.find((team) => team.id === 'team-1').fatigue, 1);
});

test('failed mission creates incident and damage', () => {
  const game = new DispatchGame({ random: sequence([0, 0.99, 0.99]) });
  const { call } = game.addCall('SCP-173', 'routine');
  game.setProcedure(call.id, 'mirror');
  game.assign(call.id, 'team-1');
  for (let index = 0; index < 5; index += 1) {
    game.tick();
  }
  assert.equal(call.status, 'incident');
  assert.equal(game.integrity, 94);
});

test('expired critical call causes breach and integrity drain', () => {
  const game = new DispatchGame({ random: () => 0.5 });
  const { call } = game.addCall('SCP-682', 'critical');
  call.timer = 1;
  game.tick();
  assert.equal(call.status, 'incident');
  assert.equal(game.getScpStatus('SCP-682'), 'incident');
  assert.equal(game.integrity, 89);
});

test('expert hint requires a free specialist', () => {
  const game = new DispatchGame();
  const hint = game.requestHint('SCP-682');
  assert.equal(hint.ok, true);
  assert.equal(hint.procedure, SCP_REGISTRY['SCP-682'].procedure);
  game.teams.find((team) => team.id === 'team-2').status = 'busy';
  game.knowledge = {};
  assert.equal(game.requestHint('SCP-682').ok, false);
});

test('reading documentation takes five seconds', () => {
  const game = new DispatchGame();
  assert.equal(game.startStudy('SCP-096').ok, true);
  for (let index = 0; index < 4; index += 1) {
    game.tick();
  }
  assert.equal(game.knowledge['SCP-096'], undefined);
  game.tick();
  assert.equal(game.knowledge['SCP-096'], true);
});

test('repair costs budget and restores integrity', () => {
  const game = new DispatchGame();
  game.integrity = 50;
  assert.equal(game.startRepair().ok, true);
  assert.equal(game.budget, 850);
  for (let index = 0; index < 10; index += 1) {
    game.tick();
  }
  assert.equal(game.integrity, 70);
  assert.equal(game.teams.find((team) => team.id === 'team-2').status, 'free');
});

test('zero integrity ends the game', () => {
  const game = new DispatchGame();
  const { call } = game.addCall('SCP-173');
  call.status = 'incident';
  game.integrity = 1;
  game.tick();
  assert.equal(game.integrity, 0);
  assert.equal(game.gameOver, true);
});

test('fatigue reduces success chance', () => {
  const game = new DispatchGame();
  const { call } = game.addCall('SCP-173');
  game.setProcedure(call.id, 'mirror');
  assert.equal(game.getSuccessChance(call.id, 'team-1'), 98);
  game.teams.find((team) => team.id === 'team-1').fatigue = 3;
  assert.equal(game.getSuccessChance(call.id, 'team-1'), 95);
});

test('injured team recovers after the recovery period', () => {
  const game = new DispatchGame({ random: sequence([0, 0.99, 0]) });
  const { call } = game.addCall('SCP-173');
  game.setProcedure(call.id, 'mirror');
  game.assign(call.id, 'team-1');
  for (let index = 0; index < 5; index += 1) {
    game.tick();
  }
  const team = game.teams.find((item) => item.id === 'team-1');
  assert.equal(team.status, 'injured');
  for (let index = 0; index < 30; index += 1) {
    game.tick();
  }
  assert.equal(team.status, 'free');
  assert.equal(team.reliability, 85);
});

test('registry gives every SCP a unique location and scientist', () => {
  const entries = Object.entries(SCP_REGISTRY);
  assert.equal(new Set(entries.map(([, scp]) => scp.location)).size, entries.length);
  assert.equal(new Set(entries.map(([, scp]) => scp.scientist)).size, entries.length);
  for (const [, scp] of entries) {
    assert.ok(LOCATIONS[scp.location]);
    assert.ok(scp.lore.length > 0);
  }
});

test('an SCP cannot have two active calls', () => {
  const game = new DispatchGame();
  const { call } = game.addCall('SCP-173');
  assert.equal(game.addCall('SCP-173', 'critical').ok, false);
  assert.equal(game.getActiveCalls('SCP-173').length, 1);
  call.status = 'closed';
  assert.equal(game.addCall('SCP-173').ok, true);
});

test('spawnCall skips occupied SCPs and reports an empty registry', () => {
  const game = new DispatchGame({ random: () => 0 });
  const first = game.spawnCall();
  assert.equal(first.ok, true);
  assert.equal(first.call.scpId, 'SCP-173');
  for (const scpId of Object.keys(SCP_REGISTRY).slice(1)) {
    assert.equal(game.addCall(scpId).ok, true);
  }
  assert.equal(game.spawnCall().ok, false);
  game.calls.find((call) => call.scpId === 'SCP-391').status = 'closed';
  const next = game.spawnCall();
  assert.equal(next.ok, true);
  assert.equal(next.call.scpId, 'SCP-391');
});

test('assignment moves a team to the SCP and completion returns it to barracks', () => {
  const game = new DispatchGame({ random: () => 0 });
  const { call } = game.addCall('SCP-173');
  assert.equal(game.getScpStatus(call.scpId), 'queued');
  game.setProcedure(call.id, 'mirror');
  assert.equal(game.assign(call.id, 'team-1').ok, true);
  const team = game.teams.find((item) => item.id === 'team-1');
  assert.equal(team.location, 'containment-a');
  assert.equal(game.getScpStatus(call.scpId), 'assigned');
  for (let index = 0; index < 5; index += 1) {
    game.tick();
  }
  assert.equal(call.status, 'closed');
  assert.equal(game.getScpStatus(call.scpId), 'contained');
  assert.equal(team.location, 'barracks');
});

test('repair sends engineers to the workshop and back', () => {
  const game = new DispatchGame();
  game.integrity = 50;
  assert.equal(game.startRepair().ok, true);
  const engineer = game.teams.find((team) => team.profile === 'engineering');
  assert.equal(engineer.location, 'workshop');
  for (let index = 0; index < 10; index += 1) {
    game.tick();
  }
  assert.equal(engineer.location, 'barracks');
});

test('free teams start in the barracks and dossiers contain a backstory', () => {
  const game = new DispatchGame();
  assert.ok(game.teams.every((team) => team.location === 'barracks'));
  for (const scp of Object.values(SCP_REGISTRY)) {
    assert.ok(scp.quote.length > 0);
    assert.ok(scp.backstory.length > 0);
    assert.ok(scp.abilities.length > 0);
    assert.ok(scp.alert.length > 0);
  }
});

test('an incident can be answered with a procedure and a squad', () => {
  const game = new DispatchGame({ random: () => 0 });
  const { call } = game.addCall('SCP-173', 'critical');
  call.timer = 1;
  game.tick();
  assert.equal(call.status, 'incident');
  assert.equal(game.setProcedure(call.id, 'mirror').ok, true);
  assert.equal(game.assign(call.id, 'team-1').ok, true);
  assert.equal(call.status, 'assigned');
  for (let index = 0; index < 5; index += 1) {
    game.tick();
  }
  assert.equal(call.status, 'closed');
});

test('mission events add a story beat and modify the success chance', () => {
  const game = new DispatchGame({ random: () => 0, events: true });
  const { call } = game.addCall('SCP-173');
  game.setProcedure(call.id, 'quiet');
  assert.equal(game.assign(call.id, 'team-1').ok, true);
  const team = game.teams.find((item) => item.id === 'team-1');
  assert.equal(team.task.chance, 75);
  for (let index = 0; index < 4; index += 1) {
    game.tick();
  }
  assert.ok(team.task.event);
  assert.match(call.event, /Отражение/);
  assert.equal(team.task.chance, 80);
});

test('reaching the target rating wins and stops the simulation', () => {
  const game = new DispatchGame({ random: () => 0, targetRating: 10 });
  const { call } = game.addCall('SCP-173', 'routine');
  game.setProcedure(call.id, 'mirror');
  assert.equal(game.assign(call.id, 'team-1').ok, true);
  for (let index = 0; index < 5; index += 1) {
    game.tick();
  }
  assert.equal(game.rating, 10);
  assert.equal(game.gameWon, true);
  assert.equal(game.gameOver, false);
  const finishedTick = game.tickCount;
  game.tick();
  assert.equal(game.tickCount, finishedTick);
  assert.equal(game.addCall('SCP-096').ok, false);
  assert.equal(game.assign(call.id, 'team-1').ok, false);
});

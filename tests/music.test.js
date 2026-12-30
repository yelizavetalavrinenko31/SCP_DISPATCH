const test = require('node:test');
const assert = require('node:assert/strict');
const { ChiptuneAmbient } = require('../music.js');

test('music starts disabled', () => {
  const music = new ChiptuneAmbient();
  assert.equal(music.enabled, false);
  assert.equal(music.step, 0);
});

test('volume is clamped to the supported range', () => {
  const music = new ChiptuneAmbient({ volume: 0.35 });
  music.setVolume(2);
  assert.equal(music.volume, 1);
  music.setVolume(-1);
  assert.equal(music.volume, 0);
  music.setVolume(0.35);
  assert.equal(music.volume, 0.35);
});

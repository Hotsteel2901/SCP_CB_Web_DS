'use strict';
// Graph-level regression. This never simulates player input or claims an ending.
const assert = require('node:assert/strict');
global.window = global;
for (const name of ['util','layout','items','content','progression','r6-side-rooms','r6-hall-rooms']) {
  require('../js/' + name);
}
const S = window.SCP;
const random = S.makeRng('R6 route audit v1');
const seeds = new Set();
while (seeds.size < 1000) seeds.add('QA/' + random.next().toString(36).slice(2));

function snapshot(layout) {
  return JSON.stringify([layout.seed, [...layout.cells], layout.doors]);
}
function specialRooms(layout) {
  return Object.fromEntries([...layout.cells.values()].filter(c => c.special).map(c => [c.special.type, c]));
}

let min = Infinity, max = 0, traversals = 0, retries = 0;
for (const seed of seeds) {
  const layout = S.genLayout(seed);
  if (layout.seed !== seed) retries++;
  assert.equal(snapshot(layout), snapshot(S.genLayout(seed)), seed);
  min = Math.min(min, layout.cells.size);
  max = Math.max(max, layout.cells.size);
  const rooms = specialRooms(layout);
  const state = {
    inv: S.Inventory(), power: false, gateUnlocked: false, remoteDoors: true,
    lockdownLifted: false, sealed008: false, npcs: {p096: {state: 'idle'}}
  };
  let pos = rooms.chamber173;
  const pass = d => !d.broken && (!d.locked || d === rooms.chamber173.doors.n)
    && d.level <= state.inv.maxKeyLevel()
    && (!d.checkpoint || ((d.r !== 7 || state.lockdownLifted) && (d.r !== 15 || state.sealed008)));
  function visit(type) {
    const path = S.findPath(layout, pos, rooms[type], pass);
    assert.ok(path, seed + ': ' + type);
    pos = path.at(-1);
    assert.equal(pos.special.type, type);
    traversals += path.length - 1;
  }
  function deny(type) {
    assert.equal(S.findPath(layout, pos, rooms[type], pass), null, seed + ': bypassed ' + type);
  }
  deny('testroom');
  visit('storage');
  assert.ok(state.inv.add('keycard1'));
  deny('room914');
  visit('testroom');
  assert.ok(state.inv.add('keycard2'));
  deny('surveillance');
  visit('room914');
  const upgraded = S.RECIPES('keycard2', 3, () => assert.fail('unexpected random upgrade'));
  assert.equal(upgraded, 'keycard3');
  assert.ok(state.inv.add(upgraded));
  visit('surveillance');
  deny('room049');
  state.lockdownLifted = true;
  visit('room049');
  deny('room008');
  assert.ok(state.inv.add('keycard4'));
  visit('room008');
  deny('eleccenter');
  state.sealed008 = true;
  visit('eleccenter');
  state.power = true;
  state.remoteDoors = false;
  visit('room079');
  state.gateUnlocked = true;
  visit('eleccenter');
  state.remoteDoors = true;
  deny('gateaentrance');
  deny('gateB');
  deny('nuke');
  assert.ok(S.progress.exitReason(state));
  visit('sroom');
  assert.ok(state.inv.add('keycard5'));
  assert.equal(S.progress.exitReason(state), '');
  for (const target of ['chamber106','nuke','tunnelgate','lobby','gateaentrance','gateB']) visit(target);
}

// Mutation tests exercise failure cases absent from healthy generation.
function invalid(change) {
  const layout = S.genLayout('adversarial route');
  change(specialRooms(layout), layout);
  assert.equal(S.checkSolvable(layout), false, change.toString());
}
const entrance = c => Object.values(c.doors).find(Boolean);
invalid(r => entrance(r.room914).level = 3);
invalid(r => entrance(r.surveillance).locked = true);
invalid(r => entrance(r.room049).level = 4);
invalid(r => entrance(r.nuke).broken = true);
invalid(r => r.gateB.open.s = false);
invalid((r,L) => L.get(4,7).doors.s.checkpoint = false);
invalid((r,L) => L.get(4,15).doors.s.checkpoint = false);
console.log({seeds: seeds.size, min, max, retries, traversals, rejectedMutations: 7});

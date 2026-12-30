/* achv.js — 成就系统（本地存档 + 提示条 + 成就列表） */
window.SCP = window.SCP || {};
(function (S) {
  const $ = function (id) { return document.getElementById(id); };
  const G = S.game;
  const KEY = 'scpcb_web_achv_v1';
  let unlocked = {};
  try { unlocked = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { unlocked = {}; }
  if (typeof unlocked !== 'object' || Array.isArray(unlocked)) unlocked = {};
  const catalog = new Map(S.ACHIEVEMENTS.map(a => [a.id,a]));
  const queue = [];
  let timer, showing = null;
  G.achievementRun = new Set();
  G.consoleUsed = false;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(unlocked)); } catch (e) { }
  }
  G.achvUnlocked = unlocked;
  G.achvCount = function () {
    let n = 0;
    for (const a of S.ACHIEVEMENTS) if (unlocked[a.id]) n++;
    return n;
  };

  const descriptions = {
    a008:'Encounter the zombie plague.', a012:'Encounter the unfinished score.',
    a035:'Encounter the possessive mask.', a049:'Find the cure.',
    a055:'Recontain SCP-055.', a079:'Encounter the old AI.',
    a096:'Encounter the shy man.', a106:'Encounter the old man.', aRecall106:'Recontain SCP-106 with the recall platform.',
    a148:'Obtain the alloy.', a205:'Encounter the shadow lamps.',
    a294:'Order a drink from the coffee machine.', a372:'Encounter the peripheral jumper.',
    a420:'Take a smoke break.', a427:'Find and equip the locket.',
    a500:'Swallow a panacea pill.', a513:'Encounter the old cowbell.',
    a714:'Find the jade ring.', a789:'Encounter the toilet ghost.',
    a860:'Find the blue key.', a895:'Encounter the old coffin.',
    a914:'Encounter the clockwork machine.', a939:'Encounter the many-voiced creatures.',
    a966:'Encounter the sleep killers.', a970:'Encounter the looping corridor.',
    a1025:'Read the encyclopedia of common diseases.', a1048:'Encounter the builder bear.',
    a1123:'Encounter the atrocity skull.', aMaynard:"Enter Dr. Maynard’s office.",
    aHarp:"Enter Dr. Harp’s office.", aSNAV:'Obtain the S-NAV Ultimate.',
    aOmni:'Obtain the Omni keycard.', aConsole:'Finish without console commands.',
    aTesla:'Repel the old man with a Tesla gate.', aPD:'Escape the pocket dimension.',
    a1162:'Encounter the hole in the wall.', a1499:'Wear the GP-5 gas mask.',
    aGateA:'Leave through Gate A.', aGateB:'Leave through Gate B.',
    aKeter:'Finish on Keter difficulty.'
  };
  const t = S.i18n.t;
  // The lifetime collection survives every run. Toasts are earned once
  // per playthrough, including those completed in an earlier playthrough.
  G.beginAchievements = function (saved) {
    clearTimeout(timer);
    showing = null;
    queue.length = 0;
    $('achvToast').classList.add('hidden');
    G.achievementRun.clear();
    if (Array.isArray(saved)) {
      for (const id of saved) if (catalog.has(id)) G.achievementRun.add(id);
    }
  };
  function renderToast() {
    if (!showing) return;
    const {a,first} = showing;
    $('achvToastLabel').textContent = first ? t('成就解锁','Achievement unlocked') : t('本局达成','Achieved this run');
    $('achvToastName').textContent = t(a.zh, a.en);
    $('achvToastDesc').textContent = t(a.desc, descriptions[a.id]);
    $('achvToastCount').textContent = G.achvCount() + ' / ' + catalog.size;
  }
  S.i18n.onChange(renderToast);

  function next() {
    if (document.hidden || !queue.length) return;
    showing = queue.shift();
    const el = $('achvToast');
    renderToast();
    el.classList.remove('hidden','leaving');
    S.audio.sample?.('swipe',.12);
    timer = setTimeout(() => {
      el.classList.add('leaving');
      timer = setTimeout(() => {
        el.classList.add('hidden');
        showing = null;
        next();
      },200);
    },4000);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && showing) {
      clearTimeout(timer);
      queue.unshift(showing);
      showing = null;
      $('achvToast').classList.add('hidden');
    } else if (!showing) next();
  });
  G.achv = function (id) {
    const a = catalog.get(id);
    if (!a || G.consoleUsed || G.achievementRun.has(id)) return false;
    const first = !unlocked[id];
    G.achievementRun.add(id);
    if (first) {
      unlocked[id] = Date.now();
      save();
    }
    queue.push({a,first});
    if (!showing) next();
    return first;
  };

  const pickups = new Map([
    ['scp714','a714'], ['key860','a860'], ['scp148','a148'],
    ['snav_ult','aSNAV'], ['keycard_omni','aOmni']
  ]);
  G.awardPickup = function (id) {
    if (pickups.has(id)) G.achv(pickups.get(id));
  };

  G.renderAchv = function () {
    const grid = $('achvGrid');
    grid.innerHTML = '';
    let n = 0;
    for (const a of S.ACHIEVEMENTS) {
      const on = !!unlocked[a.id];
      if (on) n++;
      const d = document.createElement('div');
      d.className = 'achv' + (on ? ' on' : '');
      d.innerHTML = '<div class="ai">' + (on ? '✦' : '✧') + '</div>' +
        '<div class="an">' + (on ? a.en : '???') + '</div>' +
        '<div class="ad">' + (on ? t(a.zh + ' · ' + a.desc, descriptions[a.id]) : t('尚未解锁', 'Locked')) + '</div>';
      grid.appendChild(d);
    }
    $('achvCount').textContent = n + ' / ' + S.ACHIEVEMENTS.length + ' 已解锁';
  };
  G.openAchv = function () {
    G.renderAchv();
    $('achv').classList.remove('hidden');
    G.uiOpen++;
    document.exitPointerLock && document.exitPointerLock();
  };
  G.closeAchv = function () {
    $('achv').classList.add('hidden');
    G.uiOpen = Math.max(0, G.uiOpen - 1);
    if (G.state === 'play' && G.uiOpen === 0) {
      const c = $('c');
      if (c.requestPointerLock) c.requestPointerLock();
    }
  };
  addEventListener('DOMContentLoaded', function () {
    const b1 = $('achvBtn'), b2 = $('achvCloseBtn');
    if (b1) b1.onclick = function () { G.openAchv(); };
    if (b2) b2.onclick = function () { G.closeAchv(); };
  });
})(window.SCP);

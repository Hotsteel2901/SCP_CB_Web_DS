/* achv.js — 成就系统（本地存档 + 提示条 + 成就列表） */
window.SCP = window.SCP || {};
(function (S) {
  const $ = function (id) { return document.getElementById(id); };
  const G = S.game;
  const KEY = 'scpcb_web_achv_v1';
  let unlocked = {};
  try { unlocked = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { unlocked = {}; }
  let queue = [], showing = false;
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
  function toast(a) {
    queue.push(a);
    if (showing) return;
    next();
  }
  function next() {
    if (!queue.length) { showing = false; return; }
    showing = true;
    const a = queue.shift();
    const el = $('achvToast');
    $('achvToastIcon').textContent = '✦';
    $('achvToastName').textContent = t(a.en + ' · ' + a.zh, a.en);
    $('achvToastDesc').textContent = t(a.desc, descriptions[a.id]);
    el.classList.remove('hidden');
    el.style.opacity = '1';
    setTimeout(function () {
      el.style.opacity = '0';
      setTimeout(function () { el.classList.add('hidden'); next(); }, 600);
    }, 3200);
  }

  G.achv = function (id) {
    if(G.consoleUsed)return;
    if (!id || unlocked[id]) return false;
    const a = S.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (!a) return false;
    unlocked[id] = Date.now();
    save();
    toast(a);
    if (S.audio.achievement) S.audio.achievement();
    return true;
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

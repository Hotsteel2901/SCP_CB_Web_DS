window.SCP = window.SCP || {};
(function (S) {
  'use strict';
  S.progress = Object.freeze({
    difficulty: value => ['safe', 'euclid', 'keter'].includes(value) ? value : 'safe',
    blinkWindow(seed,diff,count){
      // Main.bb 3059: 70 engine ticks/s; normal open-eye depletion is 0.6 ticks per tick.
      const lo=diff==='keter'?420:diff==='euclid'?455:490;
      return S.makeRng(String(seed)+':eyelids:'+count).range(lo,lo+210)/42;
    },
    exitReason(g) {
      if (g.inv.maxKeyLevel()<5) return '出口需要五级钥匙卡：SCP-106 控制室、入口区安保室或 SCP-914';
      if (!g.power) return '辅助供电未恢复：前往电子中心';
      if (!g.remoteDoors || !g.gateUnlocked) return '出口锁定：先关闭远程门控、与 SCP-079 达成协议，再恢复远程门控';
      if (!['idle', 'calm', 'off'].includes(g.npcs.p096.state)) return '电梯封锁：SCP-096 正在追击';
      return '';
    },
    branch(g, gate) { return gate === 'A' ? (g.contained106 ? 'A2' : 'A1') : (g.warheadsOn && g.remoteDet ? 'B2' : 'B3'); },
    canSave(g, quitting) {
      return g.state === 'play' && !g.dead && g.area === 'facility' && g.breach && !g.transition && !g.consoleUsed &&
        (g.difficulty === 'safe' || (g.difficulty === 'keter' ? quitting : g.saveStationNear()));
    }
  });
})(window.SCP);

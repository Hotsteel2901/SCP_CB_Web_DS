/* Menu language affects display text only. Saves, commands and item IDs stay stable. */
(function (S) {
  const $ = id => document.getElementById(id);
  const picker = $('languageInput');
  let english = S.fx.prefs('language') === 'en';
  const t = (zh, en) => english ? en : zh;
  const callbacks = [];
  S.i18n = {
    t,
    onChange(callback) { callbacks.push(callback); },
    label(node, zh, en) {
      node.textContent = t(zh, en);
      callbacks.push(() => { node.textContent = t(zh, en); });
    }
  };
  for (const node of document.querySelectorAll('[data-en]')) {
    S.i18n.label(node, node.textContent, node.dataset.en);
  }

  const items = {
    gasmask:'Gas mask', snav:'S-NAV', radio:'Radio', battery:'9V battery', firstaid:'First aid kit',
    eyedrops:'Eye drops', superdrops:'Strong eye drops', scrap:'Scrap metal',
    doc_brief:'D-Class briefing', doc_pd:'Scrawled note', doc_ez:'Evacuation notice',
    hazmat:'Hazmat suit', vest:'Ballistic vest', heavyvest:'Heavy vest', nvg:'Night vision',
    finenvg:'Improved NVG', snav_ult:'S-NAV Ultimate', scp500:'SCP-500 pill', scp714:'SCP-714 ring',
    scp427:'SCP-427 locket', key860:'SCP-860 key', mask1499:'SCP-1499 mask', scp148:'SCP-148 alloy',
    scp513:'SCP-513 bell', scp1123:'SCP-1123 skull', scp1025:'SCP-1025 book', syringe:'Syringe',
    cigarette:'Cigarette', joint:'Joint', cup:'Empty cup', card:'Playing card', mastercard:'Mastercard',
    hand:'Severed hand', meat:'Packed bait', electronics:'Electronics', battery18:'18V battery',
    keycard_omni:'Omni keycard', d035a:'035 appendix', d1048a:'1048-A report', d093:'093 materials',
    drp106:'RP-106-N', d106_2:'Dr. Allok’s notes', d106ir:'106-0204 report',
    dl1:'Dr. L’s notes', dl2:'Dr. L’s memo', dmtf:'Task forces', dsc:'Clearance levels',
    dobj:'Object classes', dndp:'Warhead file', dori:'D-Class guide', ddan:'Daniel’s note',
    dbn:'Burnt note', dsn:'Mystery note', dstrange:'Strange note', draw3:'Document',
    drand2:'5/14 test log', drand1:'Notice'
  };
  const names = Object.entries(S.ITEMS).map(([id, item]) => {
    const file = id.match(/^d(?:oc)?(\d+(?:_\d+)?)$/);
    const name = items[id] || (file ? 'File ' + file[1].replace('_', '-') :
      /^keycard\d$/.test(id) ? 'Level ' + item.level + ' keycard' : item.name);
    return [item, item.name, name];
  });

  // Existing save and pause panels render text asynchronously. Keep seed input as text.
  const feedback = new Map([
    ['存档损坏或版本不兼容。下次保存时将先备份原始数据。', 'Damaged or incompatible save. The next save will back up the original data first.'],
    ['本地存储不可用，进度可能无法保存。', 'Local storage is unavailable. Your progress may be lost.'],
    ['无法读取存档。请重新加载页面检查存档状态。', 'Unable to read the save. Reload to check its status.'],
    ['收容失效开始后才能存档。', 'You can save once containment fails.'],
    ['本存档只记录设施内部。', 'Return to the facility to save.'],
    ['使用调试控制台后不能保存正常进度。', 'Saving is disabled for debug games.'],
    ['Keter 只允许保存并退出。', 'On Keter, choose Save and quit.'],
    ['Euclid：靠近亮起的保存终端再试。', 'On Euclid, stand near a lit save terminal.'],
    ['无法保存：浏览器存储不可用，或者当前正在转换区域。', 'Cannot save. Check browser storage or wait for the area transition to finish.']
  ]);
  function translateNote(text) {
    return feedback.get(text) || text.replace(/^无法进入设施：/, 'Unable to start: ')
      .replace(/^存档成功：/, 'Saved · ').replace(/^种子：(.*) · 已存活 /s, 'Seed · $1 · Time survived ')
      .replace(/^(\d+ \/ \d+) 已解锁$/, '$1 unlocked');
  }
  for (const id of ['launchNote', 'saveNote', 'pauseSeed', 'achvCount']) {
    const node = $(id);
    let source = node.textContent;
    function update() {
      const next = t(source, translateNote(source));
      if (node.textContent !== next) node.textContent = next;
    }
    new MutationObserver(() => {
      if (node.textContent !== t(source, translateNote(source))) source = node.textContent;
      update();
    }).observe(node, {childList:true});
    callbacks.push(update);
  }

  function apply() {
    picker.value = t('zh', 'en');
    document.documentElement.lang = picker.value;
    document.title = t('SCP：收容失效 — Web 同人重制 R11.1', 'SCP: Containment Breach — Dead Circuit R11.1');
    $('seedInput').placeholder = t('留空 = 随机', 'Blank for random');
    $('conInput').setAttribute('aria-label', t('控制台命令', 'Console command'));
    for (const node of document.querySelectorAll('#menu .help, #menu .credit')) {
      node.hidden = node.lang !== picker.value;
    }
    for (const [item, zh, en] of names) item.name = t(zh, en);
    for (const callback of callbacks) callback();
    if (S.fx.isTouch) $('invTip').textContent = t('轻触物品使用 · 轻触丢弃按钮放下物品', 'Tap an item to use it or tap Drop to put it down.');
  }
  picker.onchange = () => {
    english = picker.value === 'en';
    S.fx.prefs('language', picker.value);
    apply();
  };
  apply();
})(window.SCP);

// Translate at presentation boundaries so interaction tests and IDs remain language neutral.
(function(S){
  const words=new Map([
    ['警卫：“退后！别看它的脸！”','Guard: “Get back! Don’t look at its face!”'],
    ['机房闸门已打开。避开它的正脸。','Server bay open. Avoid looking at its face.'],
    ['机房断电。关主电源，开启燃油泵和发电机。','Power failure. Main off, fuel pump and generator on.'],
    ['备用电源已接通。两侧闸门解锁。','Backup power online. Both shutters unlocked.'],
    ['你看到了它的脸。','You saw its face.'],['SCP-096 已被触发','SCP-096 triggered'],
    ['关闭','Close'],['开启闸门','Open door'],['关闭闸门','Close door'],['门已损坏','Broken door'],['门已损坏 · 通道开放','Broken door · Passage open'],
    ['刷卡开启闸门','Swipe keycard to open'],['请离开门洞后再关门','Clear the doorway before closing'],
    ['控制失效 · 无法开启','Door controls offline'],['放行许可已验证','Clearance verified'],
    ['接收押送许可','Accept escort clearance'],['阅读人员通知','Read personnel notice'],
    ['进入 SCP-173 收容间','Enter the SCP-173 chamber'],
    ['记录 00 · D-9341 / 到走廊门旁接受押送许可。','Log 00 · D-9341 / Approach the corridor door for escort clearance.'],
    ['押送员：“走到尽头。别碰任何东西。”','Escort: “Go to the end of the hall. Don’t touch anything.”'],
    ['收容间 173 · 等候指令。','Chamber 173 · Wait for instructions.'],
    ['放入物品','Insert item'],['拉动拉杆','Pull lever'],['SCP-914 运转中……','SCP-914 is running…'],
    ['解除轻收容区封锁 · 拉下检查点开关','Lift the Light Containment lockdown: pull the checkpoint switch'],
    ['查看检查点监视屏','View checkpoint status monitors'],['触摸 SCP-1123','Touch SCP-1123'],
    ['监控室 · 检查点状态','Surveillance: checkpoint status'],
    ['本控制室管辖轻收容区检查点，不负责全站供电。','This room controls the LCZ checkpoint, not facility power.'],
    ['轻区 → 重区：封锁解除，仍需持卡通行。','LCZ to HCZ: lockdown lifted. A keycard is still required.'],
    ['轻区 → 重区：封锁中。拉下背墙的检查点开关。','LCZ to HCZ: locked. Pull the checkpoint switch on the back wall.'],
    ['重区 → 入口区：008 容器已关闭。','HCZ to Entrance: the 008 container is closed.'],
    ['重区 → 入口区：须在 008 收容间关闭容器。','HCZ to Entrance: close the container in SCP-008 containment.'],
    ['维护通道本班接入码：4471。','Maintenance access code for this shift: 4471.'],
    ['解除轻收容区封锁','Lift the Light Containment lockdown'],['区域封锁已解除','Lockdown lifted'],
    ['轻收容区封锁：在监控室解除封锁（三级卡）','Lockdown. Use a level 3 card in surveillance.'],
    ['入口区封锁：返回重收容区封闭 SCP-008 容器（四级卡）','Lockdown. Seal SCP-008 in Heavy Containment with a level 4 card.'],
    ['启动病区发电机','Start clinic generator'],['接通病区升降机电源','Power the clinic lift'],
    ['控制开关已接通','Switch on'],['备用发电机离线。','Backup generator offline.'],
    ['储物柜断电：先开启病区发电机','Locker offline. Start the clinic generator.'],
    ['关闭 SCP-008 容器，解除入口区封锁','Seal SCP-008 to unlock the Entrance Zone'],
    ['SCP-008 已隔离','SCP-008 sealed'],['远程门控：在线 → 离线','Disable remote door control'],
    ['远程门控：离线 → 在线','Enable remote door control'],['操作终端 — 与 SCP-079 对话','Access the SCP-079 terminal'],
    ['SCP-079 — 离线控制台','SCP-079 — Offline console'],['CRT 上的字符像在等待你。','A prompt waits on the CRT.'],
    ['接受交易：恢复远程门控','Accept the deal and restore remote control'],
    ['终端电力不足。先恢复电子中心的辅助供电。','Restore auxiliary power in the electrical center first.'],
    ['“先把电子中心的远程门控切到离线。然后再来见我。”','“Disable remote door control in the electrical center. Then come back.”'],
    ['“你需要一扇门。我也需要。”','“You need a door. So do I.”'],
    ['“重新接通远程门控。两座大门都会响应。”','“Turn remote control back on. Both gates will respond.”'],
    ['返回电子中心，恢复远程门控','Return to the electrical center and restore remote control.'],
    ['RP-106-N 收容控制台','RP-106-N containment controls'],['降下磁悬浮','Lower magnets'],
    ['升起磁悬浮','Raise magnets'],['启动诱导','Start lure'],['开启声音传输','Enable audio transmission'],
    ['关闭声音传输','Disable audio transmission'],['本面板暂停游戏。关闭后时间继续。','Time resumes when you close this panel.'],
    ['收容平台检测到实体。现在锁定。','Entity detected on platform. Lock it now.'],
    ['启动电梯 — A 大门地表','Start the Gate A surface lift'],
    ['启动电梯 — 顶层平台','Start the platform lift'],['启动电梯并开启撤离倒计时','Start the lift and evacuation countdown'],
    ['取消远程引爆','Disable remote detonation'],['启动远程引爆','Enable remote detonation'],
    ['拉下闸门：关闭阿尔法核弹头','Disarm Alpha warheads'],['推上闸门：武装阿尔法核弹头','Arm Alpha warheads'],
    ['用蓝钥匙打开木门','Unlock the wooden door with the blue key'],['木门锁住了 · 需要 SCP-860','Locked wooden door · SCP-860 required'],['在入口区寻找 SCP-860-1 标记的木门。','Look for the wooden door marked SCP-860-1 in the Entrance Zone.'],['进入维护层电梯','Enter maintenance lift'],
    ['输入维护通道密码','Enter maintenance code'],['维护层电梯 → 重收容区','Maintenance lift → Heavy Containment'],
    ['维护电梯 → 入口区','Maintenance lift → Entrance Zone'],['查看监控画面','View monitor'],
    ['捡起一块诱饵','Pick up bait'],['释放隔离间里的宿主','Release the host'],
    ['把手伸进洞里','Reach into the hole'],['使用 SCP-294（输入饮料名称）','Use SCP-294 and enter a drink name']
  ]);
  const zones={LCZ:'Light Containment',CPA:'Checkpoint A',HCZ:'Heavy Containment',CPB:'Checkpoint B',EZ:'Entrance Zone',GATE:'Gate B'};
  const originalZones={...S.zoneLabel}, settings=S.SETTING_NAMES.slice();
  function update(){
    for(const key of Object.keys(zones)) S.zoneLabel[key]=S.i18n.t(originalZones[key],zones[key]);
    S.SETTING_NAMES=S.i18n.t(settings,['Rough','Coarse','1:1','Fine','Very Fine']);
  }
  S.i18n.onChange(update);
  update();
  S.i18n.display=text=>{
    if(!text||document.documentElement.lang!=='en'||typeof text!=='string')return text;
    const prefix=text.startsWith('[E] ')?'[E] ':'';
    const raw=text.slice(prefix.length);
    if(words.has(raw))return prefix+words.get(raw);
    return prefix+raw.replace(/^主电源 · /,'Main · ').replace(/^燃油泵 · /,'Fuel pump · ').replace(/^发电机 · /,'Generator · ').replace(/^刷卡 · 需要 (\d+) 级钥匙卡$/,'Swipe · requires level $1 keycard')
      .replace(/^需要 (\d+) 级钥匙卡$/,'Requires level $1 keycard')
      .replace(/^拾取 /,'Pick up ').replace(/^推上闸门 /,'Raise breaker ')
      .replace(/^闸门已推上 /,'Breaker raised ').replace(/^旋钮：/,'Setting ')
      .replace(/^SCP-914 旋钮：/,'SCP-914 setting · ');
  };
})(window.SCP);

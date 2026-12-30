# SCP：收容失效 · Dead Circuit

这是独立的浏览器同人重制版，以 Regalis 的 PC 原作 **1.3.11** 为对照。游戏本体不联网，不下载外部素材。

## R11.1 · 机房、门禁和成就提示

进入重收容区机房的观察通道后，等待警卫事件结束再进入。避免直视面部。恢复供电时，关闭主电源、打开燃油泵和发电机。侧室门增加双面编号牌与门禁灯。每一局重新达成成就都会显示提示，存档保留本局记录。

Wait for the server bay shutters to open. Avoid looking directly at the face. Turn the main supply off and the pump and generator on. The first award in a new playthrough shows a notification even when the achievement was previously unlocked.

[事件依据、实现差异与测试](docs/R11.1.md)

## R11 · 设施改线与地下巡逻

新游戏采用错位联络道。860 蓝钥匙只在轻收容区的小型收容间生成，配对木门位于入口区。地下冷库三只 939 各走自己的固定路线。新局取消装饰升降机。[官方依据、兼容性与玩法](docs/R11.md)

Start a new game for R11. Find the blue key in Light Containment and the wooden door in the Entrance Zone. Each of the three B1 guards follows an independent patrol loop.

## R10 · 长廊与机械更新

[在线游戏](https://hotsteel2901.github.io/SCP_CB_Web_DS/) · [中英文操作与测试说明](docs/R10-release.md) · [23 项模型与 LOD 统计](docs/R10-models.md)

开始新游戏可进入三区长廊。旧档保留原地图。触屏改为扇形动作键，支持摇杆前推冲刺。键鼠可用滚轮或数字键预选、F 确认。914 的旋钮和闸板、门禁面板、B1 电梯与手电光影均已更新。

Start a new game for the longer R10 halls. Earlier saves retain their layouts. Use the wheel or number keys to select an item and F to confirm.

## R9 · 设施地图与耳熊

新游戏使用分区环路地图，重建了三区的交通空间和 13 个特殊房间。旧存档保留原图。1048-A 尖叫时请原路后退，冲过它身边会触发致命增生。[地图、操作与验证记录](docs/R9-wings.md)

Start a new game to explore the new wings. Older saves retain their routes. Retreat when 1048-A screams. Running past it is fatal.

## 房间通路和追击更新

餐厅、办公室和核弹井已调整通道。核弹井的 ALPHA 和 REMOTE 开关位于入口对面。Euclid 可以对准保存终端互动。病区追击增加室内绕行，门框和房间事件补充视线检查。详见[变更和测试范围](docs/R8-access.md)。

## R8 · 门洞和遭遇修复

[在线游戏](https://hotsteel2901.github.io/SCP_CB_Web_DS/) · [玩家变化、原版差异与验收](docs/R8-verification.md)

可从两侧读卡开门；走进门洞时不能把自己夹住。939 在双向电梯连接的负一层，不再串到地面。012 拉拽、205 灯下攻击、1048 检查点和耳熊走廊、173 观察与破窗、106 泥坑/追逐/召回等均已调整。监控室的检查点开关与入口区电子中心分开。

## 主菜单与场景更新

首屏直接开始游戏。通过「难度与存档」设置种子、选择难度或切换四个本地存档槽。「游戏设置」集中管理画面、声音、辅助操作和触屏布局。「生存指南」提供路线和键位说明。点击左上角返回，或按 Esc。

接待区的编号闸门、滑轨、送风管和押送通道使用三维部件。设施按区域区分墙面与地坪，门头显示相邻房间标识。触屏 HUD 左上显示眨眼、体力和生命，默认右下为冲刺、静步、互动和眨眼。左右手设置可交换操作区。

## 工程更新

[在线游戏](https://hotsteel2901.github.io/SCP_CB_Web_DS/) · [四条路线、性能与测试方法](docs/R6-verification.md)

主菜单可切换简体中文和英文。菜单、物品名和成就支持英文，部分剧情和文件仍为中文。

[中英文操作与流程 / Player guide](docs/R6-controls.md) · [更新记录、实测与限制](docs/R6-engine.md) · [模型三角面数](docs/R6-models.md)

新增固定逻辑步长、五档画质、角色三级 LOD、左右手触控布局、按键重映射和切换式冲刺。标题界面可开启高对比 HUD、加大提示与字幕、减少镜头晃动，或显示帧率统计。提供四个本地存档槽，旧单槽映射到第一槽；遇到坏档或不兼容数据时先尝试保留原文。

## R6 修正
新局采用稀疏的三区地图。三级卡可以在 914 精加工，再去监控室解封；重收容区关闭 008 容器，入口区的电子中心控制远程供电，079 在重区。普通查询控制台不会禁存，只有主动输入 `debug on` 才进入调试局。旧存档沿用 R5 的地图和检查点。

可走的新增支线包括双端维护层、三级道具侧舱、人物办公室密码和深坑栈桥。参考[房型判定口径](docs/R6-room-method.md)、[维修层说明](docs/R6-maintenance.md)、[可选侧室与原作](docs/R6-side-rooms.md)。

详见[原版差异逐项表](docs/R6-parity.md)与[原版房型对应清单](docs/R6-original-rooms.tsv)。脚本场景、输入通关与真机不是同一种验证。

## 运行
    python3 -m http.server 8000 --bind 127.0.0.1

打开 http://127.0.0.1:8000，按「开始游戏」。发行包可从 dist/ 或 ZIP 根目录按同样方式运行。推荐本地 HTTP 而非 file://，避免各浏览器本地持久存储策略不同。需要 WebGL 与现代浏览器。声效与配乐需一次真实点击/触摸才能播放。

| 按键 | 操作 |
|---|---|
| W/A/S/D、鼠标 | 移动、视角 |
| Shift / C / L | 冲刺 / 静步 / 手电辅助 |
| Space / E / Tab | 眨眼 / 互动 / 背包 |
| Esc / F5 | 暂停 / 保存（按难度） |
| F3 | 调试用，使用控制台修改状态后不能保存正常进度 |

移动端用左右手势区、触屏按钮，还可在背包用「丢弃」按钮。画质、曝光、减少强闪和静音在标题菜单设置；游戏中可从暂停菜单调整总音量。即使开启减少强闪，恐怖场景仍然包含骤暗、眨眼遮挡和警报声。

## 主流程（轻微剧透）
1. 在 D-9341 接待区接受押送许可，进入 173 收容间。收容失效后从解锁的门撤离。
2. 轻收容区：储藏间一级卡 → 测试室二级卡 → 914 调到“精加工”并取得三级卡 → 去监控室解除封锁，穿过检查站。
3. 重收容区：049 病区启动发电机、打开柜子取四级卡并恢复升降机电源；用四级卡进入 106 控制室取五级卡并启动可选召回。去 008 准备区穿上防化服，进内侧封闭容器；不封盖，高级卡也不能打开入口区检查站。
4. 入口区：办公室有四级卡，安保办公室可补取五级卡。电子中心推上四个辅助断路器，关闭远程门控 → 返回重收容区与 079 交易 → 再回电子中心恢复远程门控。
5. 五级卡和远程门控就绪才能前往 A 或 B。A 的分支取决于 106；R6 的 B 分支由核弹井内的武装状态与远程引爆开关共同决定。两者都开启进入 B2，否则进入 B3。此规则未按 PC 版重新核验。096 追击时出口电梯锁定，踏上 B 平台不能跳过结局倒计时。

### 存档
浏览器本地有四个可命名存档槽，旧存档保留在第一个槽。主菜单和暂停菜单共享当前选择，保存会覆盖选中的槽。**Safe** 在收容失效后的设施内可保存；**Euclid** 要靠近带“保存终端”标识的房间终端；**Keter** 只能保存并退出，成功载入后消耗存档。维度转换、地面出口演出和调试进度不保存。标题界面「读取存档」会重建同一种子地图并恢复门、道具、探索、关卡和部分运行状态。它不是页面任意时刻的完整转储。

### 验证 / 复现
- node tests/layout.test.cjs：布局、门禁、随机数、结局条件、坏档和合成音效。
- CHROME=/path/to/chromium sh tests/run-browser.sh：浏览器回归；需要 Python Playwright。带自动化夹具的步骤不能视为完整实玩通关。
- python3 tools/build.py /path/to/output：生成无开发依赖的静态目录。
- node tools/render-sfx.cjs audio/sfx：导出音效 WAV；本地启动服务器后，运行 SCP_URL=http://127.0.0.1:8000 CHROME=/path/to/chromium python3 tools/render-score.py audio/score 导出配乐预览。

R5 更新：全套 23 项角色与可视异常资产重建，含角色材质、三视图与场景实摄的复现脚本。细节和完整出场矩阵见 [R5 角色验收](docs/R5-CHARACTERS.md)。

署名、上游参考与适用许可见 [ATTRIBUTION.md](ATTRIBUTION.md)。细节、对照差异和验证范围见 [R4 验证报告](docs/R4-REPORT.md)。

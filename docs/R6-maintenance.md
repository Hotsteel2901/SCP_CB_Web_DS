# R6 维护层（room2tunnel）
- 原作 [rooms.ini](https://github.com/Regalis11/scpcb/blob/edb8fe0840b78f14d1aef3a0bf6174630e7be296/Data/rooms.ini#L452-L480) 的 `room2tunnel` 才是含升降机与可解锁栅栏的维护层入口；`room2Ctunnel` 与 `room3tunnel` 是普通隧道形走廊，不应重复计作维护层。
- [MapSystem.bb](https://github.com/Regalis11/scpcb/blob/edb8fe0840b78f14d1aef3a0bf6174630e7be296/MapSystem.bb#L3004-L3069) 布置主层栅栏与电梯；[UpdateEvents.bb](https://github.com/Regalis11/scpcb/blob/edb8fe0840b78f14d1aef3a0bf6174630e7be296/UpdateEvents.bb#L3135-L3810) 按种子生成独立网格，并布置发电机和两部电梯。
- R5 使用一次不可步行的直达传送，不查 008。R6 由原维护通道密码打开 HCZ 一侧入口，经 20 格实体迷宫寻找发电机；通往 EZ 的轨道必须已恢复备用供电、开启维护层发电机、持四级卡、关闭 008 容器。重区返回电梯不会因欠缺这些条件而锁死人。开启后，从入口区也可使用维护层返回重区。
- 新层独立于主设施门 ID 和 RNG；发电机状态随设施内正常存档写入；维护层内不能存档。旧版地图和维护传送行为不变。
- 这是独立重做和功能近似，不是原网格算法、原房间资产、路径长度、任意地图编辑器布局、上游维护层 NPC 遭遇或全部电梯演出。密码线索沿用 Web 已有的收容区监控终端，EZ 目的地沿用 Web 入口区大厅，而非原版两端电梯的实际落点。
- 纯逻辑复现：`node tests/r6_maintenance.test.cjs`。浏览器检查应区分开关/存档夹具和从新档正常探索。

# R6 可选侧室对照

参考原作 1.3.11 [MapSystem.bb](https://github.com/Regalis11/scpcb/blob/edb8fe0840b78f14d1aef3a0bf6174630e7be296/MapSystem.bb) 与 [UpdateEvents.bb](https://github.com/Regalis11/scpcb/blob/edb8fe0840b78f14d1aef3a0bf6174630e7be296/UpdateEvents.bb)。三项为机制对应、非 1:1 资产或完整原房。侧室不修改房间连通、普通门 ID 或必需路线；R5 旧布局不部署这些内容。

| 原版房型和来源 | 精确对应到的规则 | Web 近似和缺项 |
|---|---|---|
| LCZ `room2scps`，MapSystem.bb 4023–4079 | 两侧为独立三级权限收容舱；SCP-714 戒指、SCP-1025 书、SCP-860 蓝钥匙、SCP-427 文档（不是放置挂件），都有专舱 | 压成设施标准地块，无原版外侧连锁门、实时监控镜头，摄像头为场景装置。既有蓝门与库存物品效果不改；钥匙也仍可能来自旧 Web 收藏室。 |
| EZ `room2poffices`，MapSystem.bb 2843–2871、Main.bb 4945–4950 | Maynard 独立种子码，Harp 固定 7816，Gears 永锁；输入正确开门并分别触发成就；Maynard 有防护背心／便条，Harp 有 106 事件报告、日志、医疗用品 | 网页键盘和触屏；文件以 Web 原创文字呈现。种子码生成器不同，不复刻原版精炼收音机的报码支线。 |
| EZ `room2poffices2`，MapSystem.bb 2872–2904、UpdateEvents.bb 4142–4166 | 会议室三级卡并有《模块化站点计划》；Dr. L 房间在远程门控开启且靠近时自行解锁；烧焦便笺旁出现 106 的听觉线索、推进下次出现 | 一次性缩短自然出场计时，不照抄原版持续逐帧调整；烧焦便笺合并为一个环境阅读点，提供 Web 新写的 Harp 线索。 |
| 口袋维度线索，MapSystem.bb 4877、Main.bb 5943–5947 | 在口袋维度读烧焦便笺可得 Maynard 代码；代码随种子，和维护通道密码互不相关 | 放置在 Web 简化口袋维度进入点附近，未移植王座、移动柱或全部原版支路。 |

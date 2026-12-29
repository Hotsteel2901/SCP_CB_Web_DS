# R10 · 长廊、机械与操作

## 开始游戏

在「难度与存档」选择空槽位并开始新游戏，即可进入 R10 地图。直接读取旧档会继续使用旧布局。R5、R6、R9、R10 的存档分别按原生成器还原门号。R8 使用 R6 的布局格式。

- 触屏右侧用扇形动作键，互动键最大。可在触控设置中开启摇杆前推到底冲刺。静步时抑制自动冲刺。背包、地图、夜视、手电和暂停在上方。支持镜像布局和安全区。
- 键鼠可以用方向键转动视角。右键眨眼、中键手电可在设置里关闭。滚轮或 1 到 0 预选物品，按 F 确认。M 与 V 切换已有的导航仪和夜视设备。原有改键会迁移到新版。
- 914 的五档选择器按真实档位转动，拉杆、闸板、指示灯和传动轮随加工联动。B1 两台货梯加入轿厢和井道过渡。新门两面都有读卡或开门面板。
- 三个区域均有连续 16 或 24 米的直廊。改建仓库、检查点、两处医务室、服务器机房、106 收容室、914 加工室和 B 门电梯厅。旧房型仍有保留。
- 高、极高画质分别使用 512 和 1024 像素手电阴影贴图。R10 在实际碰撞体周围生成地面接触阴影。照明根据门的开合与视线筛选。远处及封闭通路另一端的门板和指示灯可被剔除。
- [角色统计和制作说明](R10-models.md)列出 23 项模型的三档三角面数。继续使用分段关节，未引入外部游戏美术。

## 测试口径

- 1,000 个种子的门禁推进检查涵盖 155 至 179 格的布局，模拟走过 189,900 条图边。另一组 1,000 个种子共 8,895 段长廊，总长 213,280 米。测试检查门归属、两端连接、视线和三条行走线路。物理行走线路使用独立的样本地图。
- 在 Chromium 上以 Safe 难度和种子 R9-557 运行 R10。种子名称中的 R9 只是输入字符串。导航脚本读取已生成的地图和位置，按固定步长发送键鼠事件。A1 从开局走到地面，其余分支从正常取得的 F5 存档继续。A1、B2、B3、A2 的模拟时间分别为 266.2、335.9、365.1、406.4 秒。定点摆放测试与模型截图不计作通关。
- 914 五档及升降机通行检查覆盖模拟更新频率 30、60、120 Hz。浏览器夹具检查两侧闸板、加工产物、冷库追逐、双梯返回和存档加载。触屏测试覆盖五个视口、多指输入、取消触控及冲刺复位。浏览器使用软件 WebGL，未据此推算实体手机帧率或温度。
- 本次对网页版进行了独立的视觉和操作重建。未验证所有种子、全平台真机、PC 版逐房一致性或所有实体行为。

## Controls and compatibility

Start a new game to use the extended R10 halls. Existing saves retain their layout. On touchscreens, use the large hand button to interact. Forward sprint is optional. On desktop, the arrow keys turn the camera. Right click blinks and the middle button toggles the flashlight. Use the wheel or number keys to select an inventory item, then press F to use it. M and V toggle a navigator or night vision when available. Reduce quality on devices with limited graphics memory. The two highest presets enable flashlight shadows.

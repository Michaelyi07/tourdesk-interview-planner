# 巡招 TourDesk
**招聘求职 · Visual Coding 网站开发 · 专家**　｜　一道题，三站线上巡展

[打开单文件预览](preview.html) · [读题](brief/任务.md) · [输入与流程](inputs/说明.md) · [逐条验收](rubric/验收.md) · [来源授权](来源授权.md)

![三站日历与候选人匹配](evidence/verified/01-desk.png)

## 快速启动与构建
解压后在本目录运行 `node serve.mjs`，在 Chromium 打开打印的本机地址。仅用 Node.js 22 自带模块，无安装或编译步骤。如端口被占用，可用 `node serve.mjs 0` 让系统选空闲端口。终端输入 stop 回车结束。数据保存在同一浏览器的同一来源，换端口或由文件切到服务会建立独立样本。专员可在页底恢复初始样本，损坏存储由顶部提示恢复。

服务从 inputs 读五份 JSON，在内存提供 data.js，仅开放网页和所需资源。要生成新的离线快照，运行 `node reference/build.mjs --preview copy.html`，需用新文件名。直接打开的是根目录 preview.html。reference/index.html 由服务组装，单独打开缺数据脚本。关闭本地存储时仅当前页面有效。请使用单标签。角色切换属于界面演示，检查源码仍可见合成样本，无服务器身份鉴别或多用户并发承诺。

## 对照客户五条验收
1. 一道完整的「招聘求职·Visual Coding 网站开发·专家」题：原始需求、输入素材、参考成品、rubric 四部分齐全，放一个目录/仓库。
2. 参考成品能在干净环境启动运行，与原始需求逐条对应，达可交付水准。
3. rubric 对视觉、功能、定量结果各有可判定（是/否）的达标条件。
4. 附素材来源与授权说明（覆盖训练并允许改写）。
5. 属指定场景与题型，不与其他单重复。

交付与复核
1. 题面在 brief/任务.md，单发 brief 与 inputs 即可。inputs/说明.md 含流程图和字典，talent、jobs、matrix、zones、transitions 五份 JSON 分别给出合成人才卡、岗位权重、面试官冲突矩阵、时区表与状态转移。reference 为完整网站，rubric/验收.md 逐行判是或否。
2. 解压后在根目录用 Node.js 22 运行 node serve.mjs，在 Chromium 打开终端地址，或双击 preview.html。无需安装依赖。清单新目录实测 Node.js 22.23.1、Chrome 159，服务版及单文件版各 59 项通过，外网请求 0、控制台错误 0，服务、浏览器与测试均退出 0。见 evidence/verified/browser.log 与 evidence/verified/preview.log。
3. 选巡展运营。按 6∶4 计算，甲 90/60 得 78，乙 70/80 得 74。对甲点加入回避，仅乙可约。乙第 1 档先占位，切洛杉矶应由上海 1 月 12 日 09:00 换成 1 月 11 日 17:00。切面试官并刷新，姓名与联系地址在界面和可访问树命中 0。切回招聘专员，Tab 到确认预约并按 Enter，再按一次应拒绝。换到已占第 6 档被拒，原档保留。清空后提交被拒，自动推荐第 3 档再提交成功。实测一致。独立核对 108 个日历状态、48 个时区显示与 9 个推荐，全匹配。故意将甲预期改成 79，实际 78，测试退出 1。见 evidence/verified/negative.log 与 evidence/verified 下 01 至 05 的截图。
4. 来源授权.md 逐项列明工具与参与方式。按真实项目流程独立设计与制作。全部业务数据为合成数据，自制题材、输入、代码、图形、成品和判据允许客户用于 AI 模型训练、评测及改写加工。
5. 本题把同一候选人跨岗投递、组间共享面试官、固定与追加回避、跨日时钟和可逆占位放在同一排程。重叠资源禁止抢占，独立资源可以并行。区别于岗位发布、简历筛选或单一日历题。单标签本地演示，角色切换演示界面权限，不接入生产系统。

## 复跑测试
在题包根目录，使用新的输出目录及全新浏览器配置目录。示例为 PowerShell，替换 Chrome 路径即可使用本机的 Chromium。运行器仅以调试管道控制新进程，拦截网页的非本机请求并禁止域名解析，不改变系统网络。测试输出和浏览器目录由运行者保留管理。

```powershell
node reference/probe.mjs
node checks/no-space.mjs
$browser = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node checks/browser.mjs ../run $browser ../profile-a run
node checks/browser.mjs ../single $browser ../profile-b preview
node checks/browser.mjs ../fault $browser ../profile-c wrong
```

最后一条是负对照，唯独该条应退出 1，且失败须指向 Q1 的 78 与 79。其他测试必须退出 0。浏览器测试使用 DOM 操作、真实按键与可访问树，故障恢复用例单独写入破损样本并自动确认恢复。无空档用例在数据副本上封满一位面试官，仅作规则测试。正式截图和日志在 evidence/verified，evidence 根层保留首轮 55 项历史记录，版本及设计取舍在 [设计记录](设计记录.md)。

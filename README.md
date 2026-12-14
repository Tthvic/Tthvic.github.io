# [Jiasen Li · 李佳森](https://tthvic.github.io/)

使用 Node.js 20 或更新版本。在当前目录运行 `node scripts/serve.mjs` ，访问 [本地预览](http://127.0.0.1:4173/)。服务仅监听本机。先运行 `node scripts/offline.mjs`，再双击 `offline/index.html`，照片、论文插图和字体已嵌入文件，外部论文与代码链接需要网络。

## 内容更新

- 身份、学校、简介、联系方式和最近编辑日期放在 `content/profile.json`。中英文姓名各自维护，浏览器标签使用英文姓名。
- 论文记录放在 `content/publications.json`，配图放在 `assets/papers/`。复制已有条目，设置唯一的 id。共同贡献用 equal，通讯作者用 corresponding。将图片像素尺寸录入 `content/asset-sources.json` 可以预留位置，减少加载时的跳动。
- 动态放在 `content/news.json`。主页按日期倒序展示最多五条动态，有第六条时再显示 All news。年份已知、月份未确定的经历只写年份。可用 `**会议名**` 标出链接，按出现顺序在 papers 中填论文 id，不填 papers 时只加粗。清空为 `[]` 会同时隐藏栏目和导航入口。会议动态以官方录用通知月份为准。期刊使用出版记录中的 Accepted 日期。
- 扩展经历、项目等栏目可参考 [EXTRAS.md](EXTRAS.md)。
- 修改资料后更新条目的 updatedAt（YYYY-MM-DD），资料、论文和动态的最新编辑日期会显示在页尾。
- 本地服务自动刷新页面。更新离线版需执行 `node scripts/offline.mjs`，该命令会严格检查配图。

## 交互

- 桌面可拖动顶栏跳转章节。鼠标停在论文缩略图上时，一只小伙伴会带来放大镜以查看局部，点击进入全屏。全屏支持方向键、Esc、双指缩放、拖动与下滑收起。
- 橙子与晚霞云住在头像上沿。单击橙子或横向拖动它，可以在头像和名字之间跳转。悬停英文名或引用统计时橙子会戴眼镜，点云朵可让它们传接太阳。论文分类旁的浪尖回应筛选，页尾的弯月把光点抛进湖里。键盘可通过 Tab 选中角色并用回车触发。
- 角色会对指针位置和速度、同伴的动作和阅读停顿作出反应。长时间静置时减少大动作。坐标跟随页面内容，弹窗、滚动、切到后台和系统减少动态效果都会暂停动画。左上角的粒子标记可回到页首。
- 页尾每次打开都从另外两幅湖景中随机选一幅。触摸水面或移动指针会产生涟漪。
- 导航与切换主题在 `src/view.js`，光学效果和新闻弹层在 `src/optics.js`，新闻标题和日期的礼花互动在 `src/celebrate.js` 与 `src/celebrate.css`，交互样式在 `src/controls.css`。角色在 `src/scenery.js`，页尾水波在 `src/lake-effect.js`，左上角粒子标记在 `src/identity.js`。非 Chromium 浏览器使用原生模糊效果。减少动态效果时关闭持续运动和放大镜。

## 论文与统计

- 论文的 topic 字段决定研究方向。多个方向用竖线分隔，如 `AI Security|Multimedia`。一个条目在 All 中只算一次。图片浏览会跟随选中的方向。
- 运行 `node scripts/refresh-stats.mjs` 更新本地 Scholar 与 GitHub 快照。服务运行期间每日检查 Scholar。Scholar 按英文题目匹配，标题有出入时可在对应论文中填 scholarId，值为 citation_for_view 参数中个人编号后面的那段。暂未收录的新论文可设 `"scholarPending": true`，被收录后自动参与统计。
- 总引用数取自整个 Scholar 个人主页。GitHub 总星数按账号的公开非 fork 仓库相加，联网浏览器每十分钟查询一次。两个来源独立更新，抓取失败时继续沿用已有快照。离线版显示生成时的数据。
- `node scripts/offline.mjs` 会构建网页和离线版。用 `node scripts/check-site.mjs` 、`node scripts/check-field.mjs` 和 `node scripts/check-life.mjs` 检查内容、分类、资源和动画。

## GitHub Pages

向 `main` 推送后，[发布工作流](https://github.com/Tthvic/Tthvic.github.io/actions/workflows/deploy-pages.yml)会运行 `node scripts/build.mjs --require-images`，并将生成的 `dist/` 部署到 [tthvic.github.io](https://tthvic.github.io/)。原有 `publications/` 链接和论文锚点继续有效。旧版样式及其字体保留供缓存中的页面加载。

线上页面使用提交时的 Scholar 快照。更新引用数据时，运行 `npm run refresh`，检查并提交 `content/scholar.json` 和 `content/stars.json`。部署过程无需访问 Scholar。GitHub 星数也会在访客浏览器中自动刷新。

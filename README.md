# Jiasen Li 的个人学术主页

英文个人主页。顶部显示头像、身份、学校、简介和联系方式，下面直接列出全部论文。点击论文配图可以查看大图。

网站通过 GitHub Actions 发布到 [tthvic.github.io](https://tthvic.github.io/)。[源代码仓库](https://github.com/Tthvic/Tthvic.github.io)保留资料、原图和模板，也可以先用本地预览检查修改效果。

## 本地浏览

在项目目录中运行以下命令。

```sh
npm run dev
```

然后打开 http://127.0.0.1:4173/ 。修改内容、样式或图片后，预览会自动更新。运行环境为 Node.js 20 或更高版本，无需安装第三方依赖。

Windows 也可以右键 `preview.ps1`，选择“使用 PowerShell 运行”。关闭预览进程会停止本地服务，下次重新运行即可。

## 后期如何维护

| 要更新的内容 | 修改位置 |
| --- | --- |
| 姓名、单位、简介、邮箱、Scholar、GitHub | `content/profile.json` |
| 首页头像、分享预览图 | 替换方形图片 `assets/jiasen-li.jpg`。更改文件名时同步修改 `profile.json` 的 `avatar` |
| 学校标识 | `profile.json` 的 `affiliationLogo` 使用相对 `assets/` 的路径，移除此字段即可隐藏 |
| 英文简历 | 在 `profile.json` 中添加 `cv` 字段，填入公开简历的网址后显示 CV 链接 |
| 新增或更新论文、作者、年份、会议和链接 | `content/publications.json` |
| 论文配图 | `assets/papers/` |
| 字体、颜色、间距和手机排版 | `src/styles.css` |

新增论文时，复制一条论文记录，设置唯一的 `id`，填写标题、作者、会议、年份、链接和配图路径。所有记录都会出现在首页，按年份倒序排列，同年按 `order` 从小到大排列。

标签页标题使用 `name`。Email 按钮使用 `email` 生成发信链接。邮箱地址可以从链接和公开仓库中读取。

论文作者按资料中的顺序展示。姓名与 `profile.json` 中的 `authorNames` 匹配时自动加粗。共同贡献作者设置 `equal: true`，通讯作者设置 `corresponding: true`。请根据论文原文填写这些字段。

所有论文入口统一显示为 **Paper**。有代码时填写 `code`，页面会增加 **Code** 链接。

配图按原始比例完整显示，边框贴合图片，鼠标悬停时会轻微放大。建议选择论文的整体框架或主要效果图，并提供简短的英文 `imageAlt`。可在 `content/asset-sources.json` 的对应论文 ID 下记录相同的 `image` 路径和 `dimensions`（像素宽、高），让浏览器提前留出空间。

更换域名时，请同步更新 `profile.json` 中以斜杠结尾的 `siteUrl`，用于生成规范网址和分享预览图链接。

每次修改某条资料时，同步填写该条的 `updatedAt`，格式为 `YYYY-MM-DD`。页脚使用全部资料中最新的日期，不会随访问日期变化。

## GitHub Pages

```sh
npm run build
```

生成的 `dist/` 可以直接作为 GitHub Pages 发布内容。旧网址 `publications/` 会跳到首页论文列表，带论文 ID 的旧链接也能定位到对应论文。

已经准备好 `.github/workflows/deploy-pages.yml`，提交到 `main` 后会自动构建并发布 `dist/`，无需手动复制生成文件，也不需要额外填写 Token。

### 发布配置

- 仓库 **Tthvic/Tthvic.github.io** 的源文件保存在 `main` 分支。
- **Settings → Pages → Build and deployment → Source** 使用 **GitHub Actions**。
- 在 **Actions → Deploy GitHub Pages** 中查看每次发布进度，也可选择 **Run workflow** 手动重新发布。
- 查看[主页](https://tthvic.github.io/)或直接跳转到[论文列表](https://tthvic.github.io/#publications)。

后续只需更新资料或配图，再提交到 `main`。工作流会校验论文配图、重新生成页面并发布。页尾日期仍由资料中的 `updatedAt` 控制。`dist/` 是自动生成的文件夹，已从 Git 提交中排除。

发布流程使用 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

直接修改 `content/`、`src/` 和 `assets/`，构建时会重新生成 `dist/` 中的 HTML。首页内嵌 `src/styles.css` 和 `src/view.js`。`assets/styles.css` 仅供缓存中的旧版页面使用。

## 项目结构

```text
content/          个人资料和论文记录
assets/papers/    论文原图
assets/fonts/     本地字体及对应的 OFL 授权文件
src/              共用样式和页面模板
scripts/          本地预览与静态页面生成
dist/             可直接部署的静态网站
.sites-runtime/   本地预览运行信息，不提交到 Git
```

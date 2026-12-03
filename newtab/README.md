# Persona 4 风格新标签页（黄黒 新しいタブ）

黄黑风格的 Chrome 新标签页：时钟、搜索、可自己改的常用网站，以及 live 倒计时。当前版本 1.3.2。

![新标签页 / New tab](../docs/screenshots/newtab.webp)

*Live 倒计时显示的是自带的示例数据。 / The countdown shows bundled sample data.*

[中文](#中文) · [English](#english)

## 中文

### 安装

1. Chrome 地址栏打开 `chrome://extensions`
2. 打开右上角的「开发者模式」
3. 点「加载已解压的扩展程序」，选这个文件夹（不要选仓库根目录）
4. 打开一个新标签页即可

### 功能

- 时钟和搜索
- 常用网站：可以改名、换网址、删除、拖动排序、自己添加（最多 30 个，每行 5 个）。第一次点「编辑」会用 Chrome 常访问列表做底稿，也可以恢复自动常用。存在 `chrome.storage.sync`，同步不了就存本地
- Live 倒计时：P4 电视样式，标题会换行并自动缩小，避免被裁切。不填 Notion 也能用，用的是自带的示例 `lives.json`；在设置页填自己的 Notion token 和数据库 ID 后，每 30 分钟同步一次

### 版权说明（发布前请先决定）

`img/background.jpg` 是 SEGA / ATLUS 的官方《Persona 4 Revival》（ペルソナ４ リバイバル）主视觉，来源见 `SOURCE.txt`。公开放到 GitHub 可能有版权问题。

可选做法：

- **先不要公开这张图**：从仓库里去掉 `img/background.jpg`，在 README 里说明自行从[官方新闻稿](https://prtimes.jp/main/html/rd/p/000007778.000005397.html)下载，放到 `img/background.jpg`。
- **仍然公开**：自行承担版权风险。本仓库不会替你做这个决定。

扩展图标 `icons/icon128.png` 是黄黑条纹方块，不是官方标志。字体 `fonts/BebasNeue-Regular.ttf` 是 Dharma Type 的 Bebas Neue，SIL Open Font License 1.1（许可证全文在 `fonts/OFL.txt`），可以随项目分发。

### 许可证

MIT License。全文见仓库根目录的 `LICENSE`。

## English

A Persona 4–style yellow-and-black Chrome new tab: clock, search, editable shortcuts, and a live countdown. Current version 1.3.2.

### Install

1. Open `chrome://extensions`
2. Turn on Developer mode at the top right
3. Click "Load unpacked" and pick this folder (not the repo root)
4. Open a new tab

### Features

- Clock and search
- Shortcuts you can rename, change, delete, drag to reorder, or add yourself (up to 30, five per row). The first time you click Edit, Chrome's most-visited list is used as a starting point; you can also switch back to automatic shortcuts. Saved in `chrome.storage.sync`, or locally if sync is not available.
- Live countdown in a Persona 4 TV style. Long titles wrap and shrink so they are not clipped. Works without Notion, using the bundled sample `lives.json`. If you enter your own Notion token and database ID on the options page, it syncs every 30 minutes.

### Copyright

`img/background.jpg` is the official SEGA / ATLUS key art for Persona 4 Revival (ペルソナ４ リバイバル). Source: `SOURCE.txt`. Putting it on a public GitHub repo may be a copyright issue.

You can:

- Remove `img/background.jpg` from the repo and tell people to download it themselves from the [official press release](https://prtimes.jp/main/html/rd/p/000007778.000005397.html) and place it at `img/background.jpg`.
- Leave it in and accept the copyright risk. This repo does not make that choice for you.

The extension icon `icons/icon128.png` is a yellow-and-black striped square, not an official logo. The font `fonts/BebasNeue-Regular.ttf` is Bebas Neue by Dharma Type, under SIL Open Font License 1.1 (full text in `fonts/OFL.txt`). It can be redistributed with the project.

### License

MIT License. See `LICENSE` in the repo root.

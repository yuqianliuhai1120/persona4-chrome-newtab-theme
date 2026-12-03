# 黄黒 新しいタブ（p4-newtab）

Persona 4–style Chrome new tab: clock, search, editable shortcuts, and a live countdown.

黄黑风格的 Chrome 新标签页。打开新标签会看到时钟、搜索框、可自己改的常用网站，以及一场 live 倒计时（默认只倒数「已中选」的场次）。当前版本 1.3.2。

## 安装

1. Chrome 地址栏打开 `chrome://extensions`
2. 打开右上角的「开发者模式」
3. 点「加载已解压的扩展程序」，选本仓库这个文件夹
4. 打开一个新标签页即可

## 功能

- 时钟和搜索
- 常用网站：可以改名、换网址、删除、拖动排序、自己添加（最多 30 个，每行 5 个）。第一次点「编辑」会用 Chrome 常访问列表做底稿，也可以恢复自动常用。存在 `chrome.storage.sync`，同步不了就存本地
- Live 倒计时：P4 电视样式，标题会换行并自动缩小，避免被裁切。不填 Notion 也能用，用的是自带的示例 `lives.json`；在设置页填自己的 Notion token 和数据库 ID 后，每 30 分钟同步一次

## 版权说明（发布前请先决定）

`img/background.jpg` 是 SEGA / ATLUS 的官方《Persona 4 Revival》（ペルソナ４ リバイバル）主视觉，来源见 `SOURCE.txt`。公开放到 GitHub 可能有版权问题。

可选做法：

- **先不要公开这张图**：从仓库里去掉 `img/background.jpg`，在 README 里说明自行从[官方新闻稿](https://prtimes.jp/main/html/rd/p/000007778.000005397.html)下载，放到 `img/background.jpg`。
- **仍然公开**：自行承担版权风险。本仓库不会替你做这个决定。

扩展图标 `icons/icon128.png` 是黄黑条纹方块，不是官方标志。字体 `fonts/BebasNeue-Regular.ttf` 是 Dharma Type 的 Bebas Neue，SIL Open Font License 1.1（许可证全文在 `fonts/OFL.txt`），可以随项目分发。


## 许可证

MIT License。全文见 `LICENSE`。


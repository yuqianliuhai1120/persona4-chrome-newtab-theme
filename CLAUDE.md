# 黄黒 新しいタブ

Persona 4 风格的 Chrome 新标签页：有时钟、搜索框、live 倒计时，以及可自己编辑的常用网站快捷方式（默认来自 Chrome 常访问，最多 10 个；自定义后可添加、改名、删除、排序）。背景是官方图，原样使用，不改图。时钟、搜索和快捷方式放在左边，避开中间和右边的人脸、官方 logo。

## 主要文件

manifest.json：扩展清单（Manifest V3），用本扩展覆盖新标签页
newtab.html / newtab.css / newtab.js：新标签页的时钟、搜索和可编辑常用快捷方式
img/background.jpg：官方背景图
SOURCE.txt：官方图的来源说明
fonts/：时钟用的 Bebas Neue 字体
icons/：扩展图标

## 本地加载和测试

打开 chrome://extensions，打开右上角开发者模式，点「加载已解压的扩展程序」，选本文件夹。以后改了文件，到同一页点这个扩展上的刷新，再新开一个标签页查看。

测的时候：看时钟和日期是否正常，搜索能否跳转，快捷方式是否来自常访问网站，背景人脸和 logo 有没有被挡住。

# 工作约定

开工前先读：RULES.md、CLAUDE.md、GOTCHAS.md、CHANGELOG.md。遵守 RULES.md。

大改（会动多个文件、加新功能、或重构）：先把计划写进 PLAN.md，等我点头后再改代码。小修补不用写计划。

我每次纠正你时，把这条按「规则 + 为什么」追加到 RULES.md 末尾，并告诉我加了什么。

每次改完后，先做自检，通过了再跟我说做完了：
1. 用 python3 检查 manifest.json 是不是合法 JSON。
2. 若有 node，对改过的 JS 跑 `node --check 文件.js`。这台 Mac 上目前没有 node。没有 node 时不要假装查过语法，要说清楚；并请到 chrome://extensions 刷新这个扩展，看有没有报错。
3. 在 CHANGELOG.md 追加一行：日期、改了什么、为什么。

遇到难搞的 bug 并修好后，把问题和修法追加到 GOTCHAS.md。


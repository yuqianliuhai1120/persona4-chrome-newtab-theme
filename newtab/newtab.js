const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const MAX_AUTO_SHORTCUTS = 10;
const MAX_CUSTOM_SHORTCUTS = 30;
const STORE_FLAG = "useCustomShortcuts";
const STORE_ITEMS = "customShortcuts";

function pad(n) {
  return String(n).padStart(2, "0");
}

function render(now) {
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const stamp = `${hours}:${minutes}`;
  const timeEl = document.getElementById("time");
  if (timeEl.dataset.hm !== stamp) {
    timeEl.dataset.hm = stamp;
    timeEl.replaceChildren();
    const h = document.createElement("span");
    h.className = "h";
    h.textContent = hours;
    const colon = document.createElement("span");
    colon.className = "colon";
    colon.setAttribute("aria-hidden", "true");
    colon.textContent = ":";
    const m = document.createElement("span");
    m.className = "m";
    m.textContent = minutes;
    timeEl.append(h, colon, m);
  }

  const dateText = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日（${WEEKDAYS[now.getDay()]}）`;
  const dateEl = document.getElementById("date");
  if (dateEl.textContent !== dateText) {
    dateEl.textContent = dateText;
  }
}

function tick() {
  render(new Date());
}

tick();
setInterval(tick, 1000);

if (!(globalThis.chrome && chrome.search && typeof chrome.search.query === "function")) {
  globalThis.chrome = globalThis.chrome || {};
  chrome.search = chrome.search || {};
  chrome.search.query = function query() {};
}

const form = document.getElementById("search");
const input = document.getElementById("q");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  chrome.search.query({ text, disposition: "CURRENT_TAB" });
});

input.focus();

function faviconUrl(pageUrl) {
  if (globalThis.chrome && chrome.runtime && typeof chrome.runtime.getURL === "function") {
    return chrome.runtime.getURL("/_favicon/?pageUrl=" + encodeURIComponent(pageUrl) + "&size=32");
  }
  try {
    const host = new URL(pageUrl).hostname;
    return "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(host) + "&sz=32";
  } catch {
    return "";
  }
}

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function shortTitle(site) {
  let title = (site.title || "").trim();
  title = title.replace(/^\(\d+[^\)]*\)\s*/, "").replace(/^[-–—•|／]\s*/, "").trim();
  if (!title) {
    title = hostnameOf(site.url) || site.url || "";
  }
  const cut = title.split(/\s+[|\-–—•／]\s+/)[0].trim();
  title = cut || title;
  if (title.length > 18) {
    const host = hostnameOf(site.url);
    if (host) return host;
  }
  return title;
}

function initialOf(title) {
  const ch = Array.from(title || "")[0];
  return ch ? ch.toUpperCase() : "#";
}

function normalizeUrl(raw) {
  let value = String(raw || "").trim();
  if (!value) return "";
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) {
    value = "https://" + value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.href;
  } catch {
    return "";
  }
}

function sanitizeItems(list) {
  const out = [];
  const seen = new Set();
  for (const item of list || []) {
    if (!item) continue;
    const url = normalizeUrl(item.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = String(item.title || "").trim() || hostnameOf(url) || url;
    out.push({ title, url });
    if (out.length >= MAX_CUSTOM_SHORTCUTS) break;
  }
  return out;
}

function isUsableIcon(img) {
  if (!img || img.naturalWidth < 2 || img.naturalHeight < 2) return false;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pixels = data.length / 4;
    let visible = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 8) visible++;
    }
    return visible > pixels * 0.02;
  } catch {
    return true;
  }
}

function attachFavicon(icon, url, title) {
  const letter = document.createElement("span");
  letter.className = "letter";
  letter.textContent = initialOf(title);
  icon.append(letter);

  const src = faviconUrl(url);
  if (!src) return;

  const img = new Image();
  img.width = 32;
  img.height = 32;
  img.alt = "";
  img.addEventListener("load", () => {
    if (!isUsableIcon(img) || !letter.isConnected) return;
    letter.remove();
    icon.append(img);
  });
  img.src = src;
}

async function readStore() {
  const keys = [STORE_FLAG, STORE_ITEMS];
  let syncData = {};
  let localData = {};
  if (globalThis.chrome && chrome.storage && chrome.storage.sync) {
    try { syncData = await chrome.storage.sync.get(keys); } catch {}
  }
  if (globalThis.chrome && chrome.storage && chrome.storage.local) {
    try { localData = await chrome.storage.local.get(keys); } catch {}
  }
  const syncHas = syncData && (syncData[STORE_FLAG] != null || syncData[STORE_ITEMS] != null);
  const data = syncHas ? { ...localData, ...syncData } : { ...syncData, ...localData };
  if (!syncHas && data[STORE_FLAG] == null) {
    try {
      const raw = localStorage.getItem("p4-shortcuts");
      if (raw) Object.assign(data, JSON.parse(raw));
    } catch {}
  }
  return {
    custom: !!data[STORE_FLAG],
    items: sanitizeItems(data[STORE_ITEMS])
  };
}

async function writeStore(custom, items) {
  const payload = { [STORE_FLAG]: !!custom, [STORE_ITEMS]: custom ? sanitizeItems(items) : [] };
  if (globalThis.chrome && chrome.storage && chrome.storage.sync) {
    try {
      await chrome.storage.sync.set(payload);
      return;
    } catch {}
  }
  if (globalThis.chrome && chrome.storage && chrome.storage.local) {
    try {
      await chrome.storage.local.set(payload);
      return;
    } catch {}
  }
  try {
    localStorage.setItem("p4-shortcuts", JSON.stringify(payload));
  } catch {}
}

const STUB_SITES = [
  { title: "YouTube", url: "https://www.youtube.com/" },
  { title: "X", url: "https://x.com/" },
  { title: "Google", url: "https://www.google.com/" },
  { title: "Gmail", url: "https://mail.google.com/" },
  { title: "YouTube Music", url: "https://music.youtube.com/" },
  { title: "Instagram", url: "https://www.instagram.com/" },
  { title: "Amazon", url: "https://www.amazon.co.jp/" },
  { title: "Wikipedia", url: "https://ja.wikipedia.org/" },
  { title: "Netflix", url: "https://www.netflix.com/" },
  { title: "GitHub", url: "https://github.com/" }
];

function getTopSites() {
  return new Promise((resolve) => {
    if (globalThis.chrome && chrome.topSites && typeof chrome.topSites.get === "function") {
      chrome.topSites.get((sites) => resolve(Array.isArray(sites) ? sites : []));
      return;
    }
    if (new URLSearchParams(location.search).has("stub")) {
      resolve(STUB_SITES);
      return;
    }
    resolve([]);
  });
}

const shortcutState = {
  editing: false,
  custom: false,
  items: [],
  autoItems: [],
  dragFrom: null,
  suppressClick: false
};

function visibleItems() {
  if (shortcutState.custom) return shortcutState.items;
  return shortcutState.autoItems.slice(0, MAX_AUTO_SHORTCUTS);
}

function seedFromAuto() {
  shortcutState.items = sanitizeItems(
    (shortcutState.autoItems.length ? shortcutState.autoItems : visibleItems())
      .slice(0, MAX_AUTO_SHORTCUTS)
      .map((site) => ({ title: shortTitle(site), url: site.url }))
  );
  shortcutState.custom = true;
}

async function persist() {
  await writeStore(shortcutState.custom, shortcutState.items);
}

function moveItem(from, to) {
  if (from === to || from < 0 || to < 0) return;
  if (from >= shortcutState.items.length) return;
  const next = shortcutState.items.slice();
  const [moved] = next.splice(from, 1);
  const insert = Math.min(to, next.length);
  next.splice(insert, 0, moved);
  shortcutState.items = next;
}

const nav = document.getElementById("shortcuts");
const toggleBtn = document.getElementById("shortcuts-toggle");
const restoreBtn = document.getElementById("shortcuts-restore");
const dialog = document.getElementById("sc-dialog");
const dialogForm = document.getElementById("sc-form");
const dialogTitle = document.getElementById("sc-dialog-title");
const dialogMsg = document.getElementById("sc-dialog-msg");
const dialogError = document.getElementById("sc-dialog-error");
const nameWrap = document.getElementById("sc-name-wrap");
const urlWrap = document.getElementById("sc-url-wrap");
const nameInput = document.getElementById("sc-name");
const urlInput = document.getElementById("sc-url");
const cancelBtn = document.getElementById("sc-cancel");
const okBtn = document.getElementById("sc-ok");

let dialogMode = null;
let editIndex = -1;

function setDialogError(text) {
  if (!text) {
    dialogError.hidden = true;
    dialogError.textContent = "";
    return;
  }
  dialogError.hidden = false;
  dialogError.textContent = text;
}

function openDialog(mode, index) {
  dialogMode = mode;
  editIndex = index ?? -1;
  setDialogError("");
  const isConfirm = mode === "restore";
  dialogTitle.textContent = mode === "edit" ? "修改网站" : mode === "restore" ? "恢复自动常用" : "添加网站";
  dialogMsg.hidden = !isConfirm;
  dialogMsg.textContent = isConfirm ? "恢复后会丢掉你改过的常用，确定吗？" : "";
  nameWrap.hidden = isConfirm;
  urlWrap.hidden = isConfirm;
  nameInput.required = !isConfirm;
  urlInput.required = !isConfirm;
  okBtn.textContent = isConfirm ? "确定" : "保存";
  if (mode === "edit" && shortcutState.items[index]) {
    nameInput.value = shortcutState.items[index].title;
    urlInput.value = shortcutState.items[index].url;
  } else {
    nameInput.value = "";
    urlInput.value = "";
  }
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  if (!isConfirm) nameInput.focus();
  else okBtn.focus();
}

function closeDialog() {
  dialogMode = null;
  editIndex = -1;
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

function renderShortcuts() {
  nav.replaceChildren();
  const list = visibleItems();
  const editing = shortcutState.editing;
  nav.classList.toggle("is-editing", editing);

  for (let i = 0; i < list.length; i++) {
    nav.append(makeTile(list[i], i, editing));
  }

  if (editing) {
    nav.append(makeAddTile());
  }

  const showNav = list.length > 0 || editing;
  nav.hidden = !showNav;
  toggleBtn.textContent = editing ? "完成" : "编辑";
  toggleBtn.setAttribute("aria-pressed", editing ? "true" : "false");
  restoreBtn.hidden = !(editing && shortcutState.custom);
}

function makeTile(site, index, editing) {
  const title = (shortcutState.custom && site.title) ? site.title : shortTitle(site);
  const el = document.createElement(editing ? "div" : "a");
  el.className = "shortcut";
  el.title = title;
  if (editing) {
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.draggable = true;
    const openEdit = (event) => {
      if (shortcutState.suppressClick) {
        event.preventDefault();
        shortcutState.suppressClick = false;
        return;
      }
      openDialog("edit", index);
    };
    el.addEventListener("click", openEdit);
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openEdit(event);
      }
    });
    el.addEventListener("dragstart", (event) => {
      shortcutState.dragFrom = index;
      el.classList.add("is-dragging");
      event.dataTransfer.effectAllowed = "move";
      try { event.dataTransfer.setData("text/plain", String(index)); } catch {}
    });
    el.addEventListener("dragend", () => {
      shortcutState.dragFrom = null;
      shortcutState.suppressClick = true;
      el.classList.remove("is-dragging");
      nav.querySelectorAll(".drop-target").forEach((node) => node.classList.remove("drop-target"));
    });
    el.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      el.classList.add("drop-target");
    });
    el.addEventListener("dragleave", () => el.classList.remove("drop-target"));
    el.addEventListener("drop", async (event) => {
      event.preventDefault();
      el.classList.remove("drop-target");
      const from = shortcutState.dragFrom;
      shortcutState.dragFrom = null;
      if (from == null || from === index) return;
      moveItem(from, index);
      await persist();
      renderShortcuts();
    });
  } else {
    el.href = site.url;
  }

  const icon = document.createElement("span");
  icon.className = "icon";
  attachFavicon(icon, site.url, title);

  if (editing) {
    const del = document.createElement("button");
    del.type = "button";
    del.className = "del";
    del.setAttribute("aria-label", "删除 " + title);
    del.textContent = "×";
    del.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      shortcutState.items = shortcutState.items.filter((_, j) => j !== index);
      await persist();
      renderShortcuts();
    });
    icon.append(del);
  }

  const label = document.createElement("span");
  label.className = "label";
  label.textContent = title;
  el.append(icon, label);
  return el;
}

function makeAddTile() {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "shortcut add-tile";
  el.title = "添加网站";
  el.addEventListener("click", () => {
    if (shortcutState.items.length >= MAX_CUSTOM_SHORTCUTS) {
      openDialog("add");
      setDialogError(`最多 ${MAX_CUSTOM_SHORTCUTS} 个`);
      return;
    }
    openDialog("add");
  });
  el.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    el.classList.add("drop-target");
  });
  el.addEventListener("dragleave", () => el.classList.remove("drop-target"));
  el.addEventListener("drop", async (event) => {
    event.preventDefault();
    el.classList.remove("drop-target");
    const from = shortcutState.dragFrom;
    shortcutState.dragFrom = null;
    if (from == null) return;
    moveItem(from, shortcutState.items.length);
    await persist();
    renderShortcuts();
  });

  const icon = document.createElement("span");
  icon.className = "icon";
  icon.textContent = "＋";
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = "添加";
  el.append(icon, label);
  return el;
}

toggleBtn.addEventListener("click", async () => {
  if (shortcutState.editing) {
    shortcutState.editing = false;
    renderShortcuts();
    return;
  }
  if (!shortcutState.custom) {
    seedFromAuto();
    await persist();
  }
  shortcutState.editing = true;
  renderShortcuts();
});

restoreBtn.addEventListener("click", () => openDialog("restore"));

dialogForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (dialogMode === "restore") {
    shortcutState.custom = false;
    shortcutState.items = [];
    shortcutState.editing = false;
    await persist();
    closeDialog();
    renderShortcuts();
    return;
  }

  const url = normalizeUrl(urlInput.value);
  if (!url) {
    setDialogError("请填写有效的网址");
    urlInput.focus();
    return;
  }
  const title = nameInput.value.trim() || hostnameOf(url) || url;
  if (dialogMode === "edit" && editIndex >= 0) {
    const next = shortcutState.items.slice();
    const clash = next.findIndex((item, i) => i !== editIndex && item.url === url);
    if (clash >= 0) {
      setDialogError("这个网址已经在常用里了");
      return;
    }
    next[editIndex] = { title, url };
    shortcutState.items = next;
  } else {
    if (shortcutState.items.length >= MAX_CUSTOM_SHORTCUTS) {
      setDialogError(`最多 ${MAX_CUSTOM_SHORTCUTS} 个`);
      return;
    }
    if (shortcutState.items.some((item) => item.url === url)) {
      setDialogError("这个网址已经在常用里了");
      return;
    }
    shortcutState.items = shortcutState.items.concat([{ title, url }]);
  }
  if (!shortcutState.custom) {
    shortcutState.custom = true;
  }
  await persist();
  closeDialog();
  renderShortcuts();
});

cancelBtn.addEventListener("click", () => closeDialog());

dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDialog();
});

async function loadShortcuts() {
  const stored = await readStore();
  shortcutState.autoItems = (await getTopSites()).filter((site) => site && site.url);
  shortcutState.custom = stored.custom;
  shortcutState.items = stored.items;
  renderShortcuts();
}

loadShortcuts();

if (typeof globalThis !== "undefined") {
  globalThis.__p4shortcuts = {
    state: shortcutState,
    normalizeUrl,
    shortTitle,
    sanitizeItems,
    moveItem,
    openDialog,
    closeDialog,
    renderShortcuts
  };
}

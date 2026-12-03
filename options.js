const $ = (id) => document.getElementById(id);
const statusEl = $("status");

function show(text, err) {
  statusEl.textContent = text;
  statusEl.className = "status" + (err ? " err" : "");
}

function describe(cache) {
  if (!cache) return "";
  const when = cache.syncedAt ? new Date(cache.syncedAt).toLocaleString("ja-JP") : "—";
  return `上次同步：${when}，${(cache.lives || []).length} 场` + (cache.error ? `（最近一次失败：${cache.error}）` : "");
}

async function load() {
  const st = await chrome.storage.local.get(["notionToken", "notionDb", "notionCache", "liveEnabled", "liveOnlyWon"]);
  $("enabled").checked = st.liveEnabled !== false;
  $("onlyWon").checked = st.liveOnlyWon !== false;
  $("db").value = st.notionDb || "";
  $("token").placeholder = st.notionToken ? "已保存（不显示）· 重新输入可替换" : "ntn_… / secret_…";
  show(st.notionToken ? describe(st.notionCache) : "未设置 token，正在用 lives.json。");
}

$("enabled").addEventListener("change", (e) => chrome.storage.local.set({ liveEnabled: e.target.checked }));
$("onlyWon").addEventListener("change", (e) => chrome.storage.local.set({ liveOnlyWon: e.target.checked }));

$("save").addEventListener("click", async () => {
  const patch = { notionDb: $("db").value.trim() };
  const token = $("token").value.trim();
  if (token) patch.notionToken = token;
  await chrome.storage.local.set(patch);
  $("token").value = "";
  show("同步中…");
  const res = await chrome.runtime.sendMessage({ type: "lives-sync", force: true });
  if (res && res.ok) show(`同步成功：${res.count} 场 live`);
  else if (res && res.reason === "no-token") show("还没填 token。", true);
  else show(`同步失败：${(res && res.reason) || "未知错误"}。401 = token 不对；404 = 数据库没连接这个 integration 或 ID 不对。`, true);
  load();
});

$("clear").addEventListener("click", async () => {
  await chrome.storage.local.remove(["notionToken", "notionCache"]);
  show("已清除，回到 lives.json。");
  load();
});

load();

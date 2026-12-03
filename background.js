/* Optional Notion sync. The token lives only in chrome.storage.local and is never logged. */
importScripts("lives-core.js");

const NOTION_VERSION = "2022-06-28";
const DEFAULT_DB = "";
const STALE_MS = 30 * 60 * 1000;
let running = null;

function cleanId(id) {
  const m = String(id || "").replace(/-/g, "").match(/[0-9a-f]{32}/i);
  return m ? m[0] : "";
}

async function queryNotion(token, dbId) {
  const today = LivesCore.localYmd(new Date());
  const body = {
    page_size: 100,
    filter: {
      and: [
        { property: "类型", select: { equals: LivesCore.LIVE_TYPE } },
        {
          or: [
            { property: "日期", date: { on_or_after: today } },
            // ranges that started earlier but are still running
            { property: "日期", date: { past_week: {} } }
          ]
        }
      ]
    },
    sorts: [{ property: "日期", direction: "ascending" }]
  };
  const pages = [];
  let cursor;
  for (let i = 0; i < 5; i++) {
    if (cursor) body.start_cursor = cursor;
    const res = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      let code = "";
      try { code = (await res.json()).code || ""; } catch (_) {}
      throw new Error(`HTTP ${res.status}${code ? " " + code : ""}`);
    }
    const data = await res.json();
    pages.push(...(data.results || []));
    if (!data.has_more) break;
    cursor = data.next_cursor;
  }
  return pages.map(LivesCore.fromNotionPage).filter(Boolean);
}

async function sync(force) {
  const st = await chrome.storage.local.get(["notionToken", "notionDb", "notionCache"]);
  const token = (st.notionToken || "").trim();
  if (!token) return { ok: false, reason: "no-token" };
  const cache = st.notionCache;
  if (!force && cache && Date.now() - (cache.syncedAt || 0) < STALE_MS) {
    return { ok: true, cached: true, count: (cache.lives || []).length };
  }
  const dbId = cleanId(st.notionDb) || DEFAULT_DB;
  if (!dbId) return { ok: false, reason: "no-db" };
  try {
    const lives = await queryNotion(token, dbId);
    await chrome.storage.local.set({ notionCache: { lives, syncedAt: Date.now(), error: "" } });
    return { ok: true, count: lives.length };
  } catch (err) {
    const msg = String((err && err.message) || err).slice(0, 120);
    await chrome.storage.local.set({
      notionCache: Object.assign({}, cache || {}, { error: msg, errorAt: Date.now() })
    });
    return { ok: false, reason: msg };
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "lives-sync") return false;
  if (!running) running = sync(!!msg.force).finally(() => { running = null; });
  running.then(sendResponse);
  return true;
});

// 1.2.1: "only 已中选" becomes the default. Turn it ON once for existing installs.
chrome.runtime.onInstalled.addListener(async () => {
  const st = await chrome.storage.local.get("migratedOnlyWon121");
  if (!st.migratedOnlyWon121) {
    await chrome.storage.local.set({ liveOnlyWon: true, migratedOnlyWon121: true });
  }
});

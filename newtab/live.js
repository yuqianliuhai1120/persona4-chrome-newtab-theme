/* LIVE countdown: Notion cache (if synced) -> bundled lives.json. */
(function () {
  "use strict";
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const params = new URLSearchParams(location.search);
  const hasChrome = !!(globalThis.chrome && chrome.storage && chrome.storage.local);
  const el = (id) => document.getElementById(id);

  // Test hooks: ?now=YYYY-MM-DD fixes "today"; ?lives=none simulates an empty list.
  function now() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.get("now") || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0) : new Date();
  }

  function md(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    return `${m}/${d}（${WD[new Date(y, m - 1, d).getDay()]}）`;
  }

  function dateText(l) {
    let s = md(l.date);
    if (l.end && l.end !== l.date) {
      const e = md(l.end);
      s += "–" + (l.end.slice(0, 7) === l.date.slice(0, 7) ? e.replace(/^\d+\//, "") : e);
    }
    if (l.time) s += " " + l.time;
    return s;
  }

  function span(cls, text) {
    const s = document.createElement("span");
    if (cls) s.className = cls;
    s.textContent = text;
    return s;
  }

  let state = { lives: [], source: "", enabled: true, onlyWon: true };
  let lastDay = "";

  function render() {
    const box = el("live");
    const n = now();
    lastDay = LivesCore.localYmd(n);
    const list = state.enabled && params.get("lives") !== "none"
      ? LivesCore.upcoming(state.lives, n, { onlyWon: state.onlyWon })
      : [];
    if (!list.length) { box.hidden = true; return; }

    const next = list[0];
    const today = next.days === 0;
    box.classList.toggle("is-today", today);

    const main = el("live-main");
    if (next.url) main.href = next.url; else main.removeAttribute("href");
    main.setAttribute("aria-label", today ? `今日：${next.title}` : `あと${next.days}日：${next.title}`);

    const count = el("live-count");
    count.replaceChildren();
    if (today) {
      count.append(span("ato", "今日"), span("num", "TODAY"));
    } else {
      const num = span("num", String(next.days));
      if (String(next.days).length >= 3) num.classList.add("digits-3");
      count.append(span("ato", "あと"), num, span("nichi", "日"));
    }

    // Skip the artist chip when the title already says it (e.g. PERSONA / PERSONA SUPER LIVE).
    const artist = next.artist || "";
    const dup = !artist || (next.title || "").toUpperCase().includes(artist.toUpperCase());
    el("live-artist").textContent = dup ? "" : artist;
    el("live-artist").hidden = dup;
    // The date is already in the bar, so drop a trailing "（3.19）"-style date from the title.
    const title = (next.title || "").replace(/\s*[（(][\d.\/・,、〜~\-\s]+[）)]\s*$/, "").trim();
    el("live-title").textContent = title || next.title || artist || "LIVE";
    el("live-title").title = next.title || "";
    const meta = el("live-meta");
    meta.replaceChildren(span("d", dateText(next)));
    if (next.venue) {
      // On the small screen show only the hall ("神奈川 / 横浜BUNTAI" -> "横浜BUNTAI").
      const v = span("v", next.venue.split(/\s*[\/／]\s*/).pop() || next.venue);
      v.title = next.venue;
      meta.append(v);
    }
    const label = LivesCore.STATUS_LABEL[next.status];
    if (label) {
      const st = span("st", label);
      if (next.status === "已中选") st.classList.add("won");
      meta.append(st);
    }

    const ol = el("live-next");
    ol.replaceChildren();
    for (const l of list.slice(1, 4)) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      if (l.url) { a.href = l.url; a.target = "_blank"; a.rel = "noopener"; }
      const nEl = document.createElement("span");
      nEl.className = "n";
      if (l.days === 0) nEl.textContent = "TODAY";
      else {
        const sm = document.createElement("small");
        sm.textContent = "日";
        nEl.append(document.createTextNode(String(l.days)), sm);
      }
      a.append(nEl, span("d", md(l.date)), span("a", l.artist), span("t", l.title));
      a.title = `${l.title}\n${dateText(l)}${l.venue ? " · " + l.venue : ""}`;
      li.append(a);
      ol.append(li);
    }

    el("live-src").textContent = state.source === "notion" ? "● NOTION 同步" : "● lives.json · 设置";
    box.hidden = false;
    requestAnimationFrame(fitTitle);
  }

  // Shrink the title just enough so 2–3 lines stay inside the screen, never clipped.
  // If it still cannot fit even at a readable minimum, keep a normal size and let
  // CSS line-clamp add an ellipsis (the full name stays in the title tooltip).
  function fitTitle() {
    const node = el("live-title");
    const box = el("live");
    if (!node || !box || box.hidden) return;
    node.style.fontSize = "";
    const start = parseFloat(getComputedStyle(node).fontSize);
    if (!start) return;
    const linePx = parseFloat(getComputedStyle(node).lineHeight);
    const ratio = (linePx && isFinite(linePx) ? linePx : start * 1.2) / start;
    const min = Math.max(13, start * 0.72);
    const body = box.querySelector(".tv-body");
    const avail = Math.max(0, (body ? body.clientHeight : 0) - 2);
    node.classList.add("is-measuring");

    const fits = (size) => {
      node.style.fontSize = size === start ? "" : size + "px";
      void node.offsetHeight;
      const maxH = Math.min(avail, size * ratio * 3 + 1);
      return node.scrollHeight <= maxH + 1;
    };

    if (!fits(start)) {
      let lo = min, hi = start, best = 0;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) {
          best = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      node.style.fontSize = best ? best + "px" : "";
    }

    node.classList.remove("is-measuring");
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => requestAnimationFrame(fitTitle), 50);
  });
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => requestAnimationFrame(fitTitle));
    if (el("live")) ro.observe(el("live"));
  }

  async function bundled() {
    try {
      const res = await fetch("lives.json", { cache: "no-store" });
      const data = await res.json();
      return Array.isArray(data) ? data : data.lives || [];
    } catch (_) {
      return [];
    }
  }

  async function load() {
    let st = {};
    if (hasChrome) {
      st = await chrome.storage.local.get(["notionToken", "notionCache", "liveEnabled", "liveOnlyWon"]);
    }
    state.enabled = st.liveEnabled !== false;
    state.onlyWon = st.liveOnlyWon !== false; // default ON since 1.2.1
    const cache = st.notionCache;
    if (st.notionToken && cache && Array.isArray(cache.lives) && cache.syncedAt) {
      state.lives = cache.lives;
      state.source = "notion";
    } else {
      state.lives = await bundled();
      state.source = "json";
    }
    render();
  }

  el("live-src").addEventListener("click", () => {
    if (hasChrome && chrome.runtime.openOptionsPage) chrome.runtime.openOptionsPage();
  });

  load().then(() => {
    if (hasChrome && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.storage.local.get("notionToken").then((s) => {
        if (s.notionToken) chrome.runtime.sendMessage({ type: "lives-sync" }).catch(() => {});
      });
    }
  });

  if (hasChrome && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.notionCache || changes.notionToken || changes.liveEnabled || changes.liveOnlyWon) load();
    });
  }

  // re-render after midnight
  setInterval(() => { if (LivesCore.localYmd(now()) !== lastDay) render(); }, 60 * 1000);

  globalThis.__p4live = { fitTitle, render };
})();

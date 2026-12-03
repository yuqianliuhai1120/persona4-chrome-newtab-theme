/* Shared helpers for the live countdown (used by newtab.js and background.js). */
(function (root) {
  "use strict";

  // Statuses (Notion 「状态」) that should not be counted down to.
  const SKIP_STATUS = new Set(["已放弃", "已参加", "随缘"]);
  const LIVE_TYPE = "Live/音乐会";

  const STATUS_LABEL = {
    "已中选": "当選",
    "已报名/抽选中": "抽選中",
    "准备抢票": "抢票",
    "想去/候选": "候补",
    "考虑二手": "二手"
  };

  function artistOf(series, title) {
    const text = `${series || ""} ${title || ""}`;
    if (/persona|ペルソナ|女神异闻录/i.test(text)) return "PERSONA";
    if (/king\s*gnu/i.test(text)) return "King Gnu";
    if (/米津|yonezu/i.test(text)) return "米津玄師";
    if (/巨人|進撃|进击|attack on titan/i.test(text)) return "進撃の巨人";
    const first = (series || title || "").split(/\s*[\/／|｜]\s*/)[0].trim();
    return first || "LIVE";
  }

  // "2026-12-03" | "2026-12-03T18:30:00.000+09:00" | "2026-11-01 12:00:00Z" -> {date:"YYYY-MM-DD", time:"HH:MM"|""}
  function splitDate(value, isDatetime) {
    if (!value) return null;
    const s = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { date: s, time: "" };
    const d = new Date(s.replace(" ", "T"));
    if (isNaN(d)) return { date: s.slice(0, 10), time: "" };
    const pad = (n) => String(n).padStart(2, "0");
    return {
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: isDatetime === false ? "" : `${pad(d.getHours())}:${pad(d.getMinutes())}`
    };
  }

  // Notion API page object -> live record (or null if not a countdown-able live).
  function fromNotionPage(page) {
    const p = page.properties || {};
    const plain = (prop) => {
      if (!prop) return "";
      const arr = prop.title || prop.rich_text || [];
      return arr.map((t) => t.plain_text || "").join("").trim();
    };
    const sel = (prop) => (prop && prop.select && prop.select.name) || "";
    const type = sel(p["类型"]);
    const status = sel(p["状态"]);
    const date = p["日期"] && p["日期"].date;
    if (type !== LIVE_TYPE || !date || !date.start) return null;
    if (SKIP_STATUS.has(status)) return null;
    const isDt = /T/.test(date.start);
    const start = splitDate(date.start, isDt);
    const end = date.end ? splitDate(date.end, isDt) : null;
    const title = plain(p["活动名称"]);
    const series = plain(p["系列/主题"]);
    return {
      date: start.date,
      end: end ? end.date : "",
      time: start.time,
      artist: artistOf(series, title),
      title,
      venue: plain(p["城市/场馆"]),
      status,
      url: page.url || ""
    };
  }

  function dayIndex(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 86400000);
  }

  function localYmd(now) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  // Returns upcoming lives sorted, each with .days (0 = today/ongoing).
  function upcoming(lives, now, opts) {
    const today = dayIndex(localYmd(now));
    const onlyWon = opts && opts.onlyWon;
    return (lives || [])
      .filter((l) => l && /^\d{4}-\d{2}-\d{2}$/.test(l.date || ""))
      .filter((l) => !SKIP_STATUS.has(l.status))
      .filter((l) => !onlyWon || l.status === "已中选")
      .map((l) => {
        const s = dayIndex(l.date);
        const e = l.end ? dayIndex(l.end) : s;
        return Object.assign({}, l, { days: today >= s && today <= e ? 0 : s - today, _e: e });
      })
      .filter((l) => l._e >= today)
      .sort((a, b) => a.days - b.days || (a.time || "").localeCompare(b.time || ""));
  }

  root.LivesCore = { artistOf, splitDate, fromNotionPage, upcoming, dayIndex, localYmd, STATUS_LABEL, SKIP_STATUS, LIVE_TYPE };
})(typeof self !== "undefined" ? self : globalThis);

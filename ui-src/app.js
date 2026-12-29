import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import { createUpstreamEffort, UPSTREAM_EFFORT_CSS } from "./effort_upstream.mjs";

const styleTag = document.createElement("style");
styleTag.textContent = UPSTREAM_EFFORT_CSS;
document.head.appendChild(styleTag);

const effortEngine = createUpstreamEffort();

const EFFORTS = [
  { id: "none", label: "关闭", tip: "关闭思考 · 极速直出" },
  { id: "minimal", label: "极轻", tip: "最小推理开销 · 超快响应" },
  { id: "low", label: "轻度", tip: "极速响应 · 轻量思考" },
  { id: "medium", label: "中", tip: "速度与质量均衡（日常推荐）" },
  { id: "high", label: "高", tip: "深度思考 · 复杂工程任务" },
  { id: "xhigh", label: "极高", tip: "超深推理 · 疑难架构攻关" },
  { id: "max", label: "Max", tip: "最大推理深度 · 攻克最难问题" },
  { id: "ultra", label: "Ultra", tip: "满血推理 · 自动子任务分解" },
  { id: "persistent", label: "持久", tip: "持续深耕 · 适合超长周期复杂任务" },
];
const DEFAULT_EFFORT_IDS = ["low", "medium", "high", "xhigh", "max", "ultra", "persistent"];
const EFFORT_META_MAP = Object.fromEntries(EFFORTS.map((e) => [e.id, e]));
const EFFORT_LABEL_MAP = Object.fromEntries(EFFORTS.map((e) => [e.id, e.label]));
const EFFORT_RANK = Object.fromEntries(EFFORTS.map((e, i) => [e.id, i]));
const HIGH_TIER_EFFORTS = new Set(["max", "ultra", "persistent"]);

function effortMeta(id, modelObj) {
  const key = String(id || "").trim().toLowerCase();
  if (EFFORT_META_MAP[key]) return EFFORT_META_MAP[key];
  const nice = key ? key.charAt(0).toUpperCase() + key.slice(1) : "中";
  const rawDesc = modelObj?.effortDescriptions?.[key] || "官方扩展思考档位";
  return { id: key || "medium", label: nice, tip: rawDesc };
}

function pickFallbackEffort(curEffort, supported) {
  if (!Array.isArray(supported) || !supported.length) return "medium";
  if (supported.includes(curEffort)) return curEffort;
  const curRank = EFFORT_RANK[curEffort];
  if (typeof curRank === "number") {
    let bestBelow = null;
    let bestBelowRank = -1;
    for (const e of supported) {
      const r = EFFORT_RANK[e];
      if (typeof r === "number" && r < curRank && r > bestBelowRank) {
        bestBelowRank = r;
        bestBelow = e;
      }
    }
    if (bestBelow) return bestBelow;
  }
  return supported.includes("medium") ? "medium" : supported[supported.length - 1];
}
const STATUS_LABEL_MAP = {
  running: "执行中",
  completed: "已完成",
  partial: "部分完成",
  blocked: "遇阻塞",
  failed: "失败",
  timeout: "超时",
  rate_limited: "额度耗尽",
  cancelled: "已停止",
  interrupted: "已中断",
};

const app = new App({ name: "CodexOrchestratorPanel", version: "2.0.0" }, {});

const el = {
  root: document.getElementById("root"),
  authBadge: document.getElementById("authBadge"),
  convBadge: document.getElementById("convBadge"),
  switchWrap: document.getElementById("switchWrap"),
  switchLabel: document.getElementById("switchLabel"),
  enabledToggle: document.getElementById("enabledToggle"),
  tabNav: document.getElementById("tabNav"),
  tabBtns: Array.from(document.querySelectorAll(".tab-btn")),
  runningBadge: document.getElementById("runningBadge"),
  liveBanner: document.getElementById("liveBanner"),
  liveBannerText: document.getElementById("liveBannerText"),
  workspaceGrid: document.getElementById("workspaceGrid"),
  controlsCard: document.getElementById("controlsCard"),
  quotaCard: document.getElementById("quotaCard"),
  telemetryCard: document.getElementById("telemetryCard"),
  tSpeed: document.getElementById("tSpeed"),
  tSpeedSub: document.getElementById("tSpeedSub"),
  tCache: document.getElementById("tCache"),
  tCacheSub: document.getElementById("tCacheSub"),
  tCtx: document.getElementById("tCtx"),
  tCtxSub: document.getElementById("tCtxSub"),
  tReason: document.getElementById("tReason"),
  tReasonSub: document.getElementById("tReasonSub"),
  teleFoot: document.getElementById("teleFoot"),
  modelHint: document.getElementById("modelHint"),
  modelBtn: document.getElementById("modelBtn"),
  curModelName: document.getElementById("curModelName"),
  curModelTag: document.getElementById("curModelTag"),
  curModelDesc: document.getElementById("curModelDesc"),
  modelDrawer: document.getElementById("modelDrawer"),
  modelList: document.getElementById("modelList"),
  refreshBtn: document.getElementById("refreshBtn"),
  effortRow: document.getElementById("effortRow"),
  effortVal: document.getElementById("effortVal"),
  effortSlot: document.getElementById("effortSlot"),
  effortScale: document.getElementById("effortScale"),
  effortTip: document.getElementById("effortTip"),
  serviceTierCards: Array.from(document.querySelectorAll("#serviceTierGroup .tier-card")),
  sandboxCards: Array.from(document.querySelectorAll("#sandboxCards .sb-card")),
  wtRow: document.getElementById("wtRow"),
  saveToast: document.getElementById("saveToast"),
  syncPill: document.getElementById("syncPill"),
  monitorStatusPill: document.getElementById("monitorStatusPill"),
  scopeBtns: Array.from(document.querySelectorAll(".scope-btn")),
  otherActiveBadge: document.getElementById("otherActiveBadge"),
  refreshRunsBtn: document.getElementById("refreshRunsBtn"),
  clearRunsBtn: document.getElementById("clearRunsBtn"),
  activeRunsArea: document.getElementById("activeRunsArea"),
  historyCount: document.getElementById("historyCount"),
  recentRunsArea: document.getElementById("recentRunsArea"),
};

let state = {
  conversation_id: "",
  scope: "current",
  enabled: false,
  model: "gpt-6.3-astra",
  effort: "medium",
  sandbox: "workspace-write",
  service_tier: "default",
  worktree: false,
  model_catalog: [
    { slug: "gpt-6.3-astra", displayName: "GPT-6.3-Astra", tag: "最新", desc: "最新旗舰 · 深度直觉推理，支持 7 档含持久模式", efforts: DEFAULT_EFFORT_IDS },
  ],
  codex_status: { ok: false, version: "", login_status: "检测中..." },
  quota: { available: false, plan_type: "", plan_label: "ChatGPT", windows: [], five_hour: null, weekly: null },
  metrics: { available: false },
  runs: { active: [], recent: [], other_active_count: 0 },
};

let activeTab = "config";
let currentScope = "current";
let isModelOpen = false;
let saving = false;
let pendingSave = false;
let toastTimer = null;
let pollTimer = null;
let expandedRunId = null;
const detailCache = new Map();
const expandedStepKeys = new Set();
const stoppingRunIds = new Set();

let effortMenu = null;
let effortMenuAbort = null;

function closeEffortMenu() {
  if (!effortMenu) return;
  effortMenuAbort?.abort();
  effortMenuAbort = null;
  effortMenu.remove();
  effortMenu = null;
}

function openEffortMenu(x, y) {
  closeEffortMenu();
  const menu = document.createElement("div");
  effortMenu = menu;
  menu.className = "ces-set";
  menu.setAttribute("role", "dialog");
  menu.style.position = "fixed";
  const groups = [
    ["motion", "动画效果", [["fast", "快速"], ["quick", "简洁"], ["full", "完整"]]],
    ["ticks", "刻度点", [["highlight", "亮白"], ["dim", "柔和"], ["hidden", "隐藏"]]],
    ["theme", "滑块风格", [["auto", "自动"], ["codex", "星尘"], ["claude", "点阵"]]],
  ];
  const btns = [];
  const syncBtns = () => {
    const prefs = effortEngine.readSettings(window);
    for (const [b, k, v] of btns) b.classList.toggle("is-on", prefs[k] === v);
  };
  for (const [k, title, opts] of groups) {
    const g = document.createElement("div");
    g.className = "ces-set-group";
    const lbl = document.createElement("div");
    lbl.className = "ces-set-label";
    lbl.textContent = title;
    const row = document.createElement("div");
    row.className = "ces-set-opts";
    for (const [v, text] of opts) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ces-set-opt";
      b.textContent = text;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        effortEngine.writeSettings({ [k]: v }, window);
        syncBtns();
        effortSlider?.refresh();
      });
      btns.push([b, k, v]);
      row.appendChild(b);
    }
    g.appendChild(lbl);
    g.appendChild(row);
    menu.appendChild(g);
  }
  syncBtns();
  document.body.appendChild(menu);
  const mw = 270;
  const mh = menu.offsetHeight || 190;
  menu.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, x)) + "px";
  menu.style.top = Math.max(8, Math.min(window.innerHeight - mh - 8, y)) + "px";
  effortMenuAbort = new AbortController();
  document.addEventListener(
    "pointerdown",
    (ev) => {
      if (!menu.contains(ev.target)) closeEffortMenu();
    },
    { capture: true, signal: effortMenuAbort.signal }
  );
  document.addEventListener(
    "keydown",
    (ev) => {
      if (ev.key === "Escape") closeEffortMenu();
    },
    { capture: true, signal: effortMenuAbort.signal }
  );
}

let effortSlider = null;
let effortSliderKey = "";
const effortSeat = {
  baseName: "GPT-6.3-Astra",
  currentEffort: "medium",
  effortLevels: DEFAULT_EFFORT_IDS.map((id) => ({ effort: id, label: effortMeta(id).label })),
  selectEffort(item) {
    if (item?.effort && item.effort !== state.effort) {
      persistSettings({ effort: item.effort });
    }
  },
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtTokens(n) {
  const num = Number(n) || 0;
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "k";
  return String(num);
}

function tagClass(tag) {
  if (tag === "最新") return "m-tag latest";
  if (tag === "主力") return "m-tag primary";
  if (tag === "旗舰") return "m-tag flagship";
  return "m-tag";
}

function getCurrentModelObj() {
  const list = Array.isArray(state.model_catalog) && state.model_catalog.length
    ? state.model_catalog
    : [{ slug: state.model, displayName: state.model, tag: "", desc: "", efforts: DEFAULT_EFFORT_IDS }];
  return (
    list.find((m) => m.slug === state.model) || {
      slug: state.model,
      displayName: state.model,
      tag: "",
      desc: "本机 Codex 可用模型",
      efforts: DEFAULT_EFFORT_IDS,
    }
  );
}

function setToast(msg, kind = "") {
  el.saveToast.textContent = msg;
  el.saveToast.className = "save-toast" + (kind ? ` ${kind}` : "");
  if (toastTimer) clearTimeout(toastTimer);
  if (kind === "ok") {
    toastTimer = setTimeout(() => {
      el.saveToast.className = "save-toast";
    }, 2400);
  }
}

function setTab(tab) {
  activeTab = tab;
  el.workspaceGrid.className = `workspace-grid tab-${tab}`;
  for (const btn of el.tabBtns) {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  }
  renderLiveBanner();
}

function setModelDrawer(open) {
  isModelOpen = Boolean(open);
  el.modelBtn.setAttribute("aria-expanded", isModelOpen ? "true" : "false");
  el.modelDrawer.classList.toggle("open", isModelOpen);
}

function syncEffortBar() {
  const curM = getCurrentModelObj();
  const supported = Array.isArray(curM.efforts) && curM.efforts.length
    ? curM.efforts
    : DEFAULT_EFFORT_IDS;
  const levels = supported.map((id) => {
    const meta = effortMeta(id, curM);
    return { effort: id, label: meta.label, tip: meta.tip };
  });
  const nextKey = curM.slug + "::" + levels.map((l) => l.effort).join(",");

  effortSeat.baseName = curM.displayName || curM.slug || "Codex";
  effortSeat.effortLevels = levels;
  effortSeat.currentEffort = state.effort || "medium";

  if (el.effortTip) {
    el.effortTip.textContent = effortMeta(state.effort, curM).tip;
  }

  if (effortSlider && effortSliderKey !== nextKey) {
    effortSlider.unmount();
    effortSlider = null;
  }
  if (!effortSlider && el.effortSlot && el.effortRow && levels.length) {
    effortSliderKey = nextKey;
    effortSlider = effortEngine.mountCodexEffortSlider({
      container: el.effortSlot,
      row: el.effortRow,
      valueElement: el.effortVal,
      seat: effortSeat,
      caption: "思考档位",
      onVisualChange: (info) => {
        if (info?.effort) {
          if (el.effortTip) {
            el.effortTip.textContent = effortMeta(info.effort, getCurrentModelObj()).tip;
          }
          if (el.effortScale) {
            for (const b of el.effortScale.querySelectorAll(".scale-btn")) {
              b.classList.toggle("active", b.dataset.tier === info.effort);
            }
          }
        }
      },
    });
  } else if (effortSlider) {
    const inst = effortSlider;
    queueMicrotask(() => {
      if (inst === effortSlider) inst.refresh();
    });
  }

  const sig = levels.map((l) => l.effort).join("|") + "::" + state.effort;
  if (el.effortScale && el.effortScale.dataset.sig !== sig) {
    el.effortScale.dataset.sig = sig;
    el.effortScale.classList.toggle("dense", levels.length >= 6);
    el.effortScale.innerHTML = "";
    for (const l of levels) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.tier = l.effort;
      b.className = "scale-btn" + (l.effort === state.effort ? " active" : "");
      b.textContent = l.label;
      b.title = `${l.label}：${l.tip}`;
      b.addEventListener("click", () => {
        if (l.effort !== state.effort) persistSettings({ effort: l.effort });
      });
      el.effortScale.appendChild(b);
    }
  }
}

function renderModelList() {
  const list = Array.isArray(state.model_catalog) && state.model_catalog.length
    ? state.model_catalog
    : [getCurrentModelObj()];
  const sig = list.map((m) => `${m.slug}:${m.efforts?.length || 0}`).join("|") + "::" + state.model;
  if (el.modelList.dataset.sig === sig) return;
  el.modelList.dataset.sig = sig;
  el.modelList.innerHTML = "";

  for (const m of list) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "model-item" + (m.slug === state.model ? " selected" : "");
    const tierCount = Array.isArray(m.efforts) && m.efforts.length ? m.efforts.length : 0;
    btn.innerHTML = `
      <div class="model-item-left">
        <div class="model-item-title">
          <span>${escapeHtml(m.displayName || m.slug)}</span>
          ${m.tag ? `<span class="${tagClass(m.tag)}">${escapeHtml(m.tag)}</span>` : ""}
          ${tierCount ? `<span class="m-tier-pill">${tierCount}档</span>` : ""}
        </div>
        ${m.desc ? `<div class="model-item-desc">${escapeHtml(m.desc)}</div>` : ""}
      </div>
      <svg class="check-ico" viewBox="0 0 16 16" fill="none">
        <path d="M3.5 8.2L6.6 11.3L12.8 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    btn.addEventListener("click", () => {
      persistSettings({ model: m.slug });
      setModelDrawer(false);
    });
    el.modelList.appendChild(btn);
  }
}

function renderTimelineHtml(timeline, runId = "") {
  if (!Array.isArray(timeline) || !timeline.length) {
    return `<div class="tl-item"><span class="tl-dot"></span><div class="tl-body"><div class="tl-title">等待事件输出...</div></div><span class="tl-time"></span></div>`;
  }
  return timeline
    .slice()
    .reverse()
    .map((ev, idx) => {
      const dotCls = ev.status === "running" ? "running" : ev.kind || "";
      const stepKey = `${runId}:${ev.ts || ""}:${ev.title || ""}:${idx}`;
      const hasDetail = Boolean(ev.detail);
      const isExp = hasDetail && expandedStepKeys.has(stepKey);
      const exitTag =
        typeof ev.exit_code === "number"
          ? ` <span class="meta-chip">exit ${ev.exit_code}</span>`
          : "";
      return `
        <div class="tl-item${hasDetail ? " has-detail" : ""}${isExp ? " expanded" : ""}" ${hasDetail ? `data-step-key="${escapeHtml(stepKey)}" title="点击展开或收起详情"` : ""}>
          <span class="tl-dot ${escapeHtml(dotCls)}"></span>
          <div class="tl-body">
            <div class="tl-title">${escapeHtml(ev.title)}${exitTag}</div>
            ${ev.detail ? `<div class="tl-detail">${escapeHtml(ev.detail)}</div>` : ""}
          </div>
          <span class="tl-time">${escapeHtml(ev.ts || "")}</span>
        </div>
      `;
    })
    .join("");
}

function renderLiveBanner() {
  const active = state.runs?.active || [];
  if (active.length > 0 && activeTab === "config") {
    const first = active[0];
    el.liveBannerText.textContent = `${first.phase || "执行中"} · ${first.title || first.model} (${Number(first.elapsed_sec || 0).toFixed(0)}s)`;
    el.liveBanner.classList.remove("hidden");
  } else {
    el.liveBanner.classList.add("hidden");
  }
}

function quotaTone(rem) {
  if (rem <= 12) return "low";
  if (rem <= 30) return "warn";
  return "";
}

function quotaIconSvg(kind) {
  if (kind === "clock") {
    return `<svg class="q-ico" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4"/><path d="M8 4.8V8L10.2 9.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (kind === "infinity") {
    return `<svg class="q-ico" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5.2 10.5C3.7 10.5 2.5 9.4 2.5 8C2.5 6.6 3.7 5.5 5.2 5.5C6.8 5.5 9.2 10.5 10.8 10.5C12.3 10.5 13.5 9.4 13.5 8C13.5 6.6 12.3 5.5 10.8 5.5C9.2 5.5 6.8 10.5 5.2 10.5Z" stroke="currentColor" stroke-width="1.4"/></svg>`;
  }
  return `<svg class="q-ico" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 2V4.5M10.5 2V4.5M2.5 6.8H13.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
}

function renderQuota() {
  const q = state.quota;
  const windows = Array.isArray(q?.windows) && q.windows.length
    ? q.windows
    : [q?.five_hour, q?.weekly].filter(Boolean);
  if (!q || !q.available || (!windows.length && !q.credits?.unlimited)) {
    el.quotaCard?.classList.add("hidden");
    return;
  }
  el.quotaCard?.classList.remove("hidden");
  const single = windows.length <= 1;
  el.quotaCard.classList.toggle("single", single);
  const planLbl = q.plan_label || "ChatGPT";

  const renderItem = (win, showPlan) => {
    const rem = Math.round(Number(win.remaining_percent ?? 0));
    const tone = quotaTone(rem);
    const resetTxt = win.expired_reset
      ? "窗口已重置"
      : win.reset_in
        ? `${win.reset_in} 后重置`
        : "实时同步";
    const creditTxt =
      q.credits?.has_credits && Number(q.credits.balance) > 0
        ? `余额 $${escapeHtml(q.credits.balance)}`
        : "";
    return `
      <div class="quota-item">
        <div class="quota-top">
          <span class="quota-label">
            ${quotaIconSvg(win.icon)}
            ${escapeHtml(win.label || "额度剩余")}
            ${showPlan ? `<span class="quota-plan-chip">${escapeHtml(planLbl)}</span>` : ""}
          </span>
          <span class="quota-val${tone ? ` ${tone}` : ""}">${rem}%</span>
        </div>
        <div class="quota-bar"><div class="quota-fill${tone ? ` ${tone}` : ""}" style="width:${Math.max(2, Math.min(100, rem))}%"></div></div>
        <div class="quota-foot-row">
          <span class="quota-reset">${escapeHtml(resetTxt)}</span>
          ${creditTxt ? `<span class="quota-reset">${creditTxt}</span>` : ""}
        </div>
      </div>
    `;
  };

  let html = "";
  if (q.credits?.unlimited && !windows.length) {
    html = `
      <div class="quota-item">
        <div class="quota-top">
          <span class="quota-label">${quotaIconSvg("infinity")}${escapeHtml(planLbl)} 订阅额度</span>
          <span class="quota-val">无限制</span>
        </div>
        <div class="quota-bar"><div class="quota-fill" style="width:100%"></div></div>
        <span class="quota-reset">当前套餐无周期限额</span>
      </div>
    `;
  } else if (single) {
    html = renderItem(windows[0], true);
  } else {
    html = renderItem(windows[0], false) + `<div class="quota-divider"></div>` + renderItem(windows[1], false);
  }

  if (q.exhausted && q.exhausted_label) {
    html += `<div class="quota-alert">⚠ ${escapeHtml(q.exhausted_label)}（建议切回 Gemini 4 独立执行）</div>`;
  }
  if (el.quotaCard.dataset.sig !== html) {
    el.quotaCard.dataset.sig = html;
    el.quotaCard.innerHTML = html;
  }
}

function renderTelemetry() {
  const m = state.metrics;
  if (!m || !m.available) {
    el.telemetryCard?.classList.add("hidden");
    return;
  }
  el.telemetryCard?.classList.remove("hidden");

  // 1. Speed (tok/s)
  if (typeof m.tok_per_sec === "number") {
    const sp = m.tok_per_sec;
    const spCls = sp >= 35 ? "good" : sp >= 15 ? "warn" : "low";
    el.tSpeed.textContent = `${sp.toFixed(1)}`;
    el.tSpeed.className = `tele-val ${spCls}`;
    el.tSpeedSub.textContent = m.last_duration_sec ? `tok/s · ${m.last_duration_sec}s` : "tok/s";
  } else {
    el.tSpeed.textContent = "--";
    el.tSpeed.className = "tele-val";
    el.tSpeedSub.textContent = "tok/s";
  }

  // 2. Cache hit rate
  if (typeof m.cache_hit_rate === "number") {
    const ch = m.cache_hit_rate;
    const chCls = ch >= 70 ? "good" : ch >= 30 ? "warn" : "";
    el.tCache.textContent = `${ch.toFixed(1)}%`;
    el.tCache.className = `tele-val ${chCls}`.trim();
    el.tCacheSub.textContent =
      typeof m.total_cache_hit_rate === "number" ? `累计 ${m.total_cache_hit_rate.toFixed(1)}%` : "本次命中";
  } else {
    el.tCache.textContent = "--";
    el.tCache.className = "tele-val";
    el.tCacheSub.textContent = "累计 --";
  }

  // 3. Context usage
  if (typeof m.context_percent === "number") {
    const cp = m.context_percent;
    const cCls = cp >= 85 ? "low" : cp >= 65 ? "warn" : "";
    el.tCtx.textContent = `${cp.toFixed(1)}%`;
    el.tCtx.className = `tele-val ${cCls}`.trim();
    el.tCtxSub.textContent = `${fmtTokens(m.context_used)} / ${fmtTokens(m.context_window)}`;
  } else {
    el.tCtx.textContent = "--";
    el.tCtx.className = "tele-val";
    el.tCtxSub.textContent = "--";
  }

  // 4. Reasoning ratio
  if (typeof m.reasoning_ratio === "number") {
    el.tReason.textContent = `${Math.round(m.reasoning_ratio)}%`;
    el.tReason.className = "tele-val ultra";
    el.tReasonSub.textContent = `思考 ${fmtTokens(m.last_reasoning_tokens)} / ${fmtTokens(m.last_output_tokens)}`;
  } else {
    el.tReason.textContent = "--";
    el.tReason.className = "tele-val";
    el.tReasonSub.textContent = "--";
  }

  const reqs = m.requests_count ? `${m.requests_count} 次请求 · ` : "";
  el.teleFoot.textContent = `${reqs}累计输入 ${fmtTokens(m.total_input_tokens)}（缓存 ${fmtTokens(m.total_cached_tokens)}）· 累计输出 ${fmtTokens(m.total_output_tokens)}`;
}

function renderMonitor() {
  const active = Array.isArray(state.runs?.active) ? state.runs.active : [];
  const recent = Array.isArray(state.runs?.recent) ? state.runs.recent : [];
  const otherActive = Number(state.runs?.other_active_count || 0);

  for (const sb of el.scopeBtns) {
    sb.classList.toggle("active", sb.dataset.scope === currentScope);
  }
  if (el.otherActiveBadge) {
    if (currentScope === "current" && otherActive > 0) {
      el.otherActiveBadge.textContent = String(otherActive);
      el.otherActiveBadge.classList.remove("hidden");
    } else {
      el.otherActiveBadge.classList.add("hidden");
    }
  }

  // Running count badge
  if (active.length > 0) {
    el.runningBadge.textContent = String(active.length);
    el.runningBadge.classList.remove("hidden");
    el.monitorStatusPill.textContent = `${active.length} 个任务执行中`;
    el.monitorStatusPill.className = "mon-pill running";
  } else {
    el.runningBadge.classList.add("hidden");
    el.monitorStatusPill.textContent = "空闲中";
    el.monitorStatusPill.className = "mon-pill idle";
  }

  renderLiveBanner();

  // Active runs：剥离 elapsed_sec，防止每秒重建 DOM 导致滚动条跳回顶部！
  const activeStable = active.map((r) => ({
    run_id: r.run_id,
    title: r.title,
    model: r.model,
    effort: r.effort,
    phase: r.phase,
    current_detail: r.current_detail,
    stats: r.stats,
    timeline: r.timeline || r.recent_events || [],
  }));
  const activeSig = JSON.stringify(activeStable) + "::" + [...stoppingRunIds].join(",") + "::" + [...expandedStepKeys].join("|");

  if (el.activeRunsArea.dataset.sig !== activeSig) {
    // 重建前精确记录每个活跃时间线的滚动位置
    const savedActiveScroll = new Map();
    for (const tlEl of el.activeRunsArea.querySelectorAll(".timeline[data-tl-run]")) {
      savedActiveScroll.set(tlEl.dataset.tlRun, tlEl.scrollTop);
    }

    el.activeRunsArea.dataset.sig = activeSig;
    if (!active.length) {
      el.activeRunsArea.innerHTML = "";
    } else {
      el.activeRunsArea.innerHTML = active
        .map((r) => {
          const st = r.stats || {};
          const effLbl = EFFORT_LABEL_MAP[r.effort] || r.effort || "";
          const isStopping = stoppingRunIds.has(r.run_id);
          const tokChip = st.input_tokens ? `<span class="meta-chip">输入 ${fmtTokens(st.input_tokens)}</span>` : "";
          const cacheChip = typeof st.cache_hit_rate === "number" ? `<span class="meta-chip">缓存 ${st.cache_hit_rate.toFixed(0)}%</span>` : "";
          const spChip = typeof st.tok_per_sec === "number" ? `<span class="meta-chip">${st.tok_per_sec.toFixed(1)} tok/s</span>` : "";
          return `
            <div class="run-active-card" data-active-run="${escapeHtml(r.run_id)}">
              <div class="run-top">
                <div class="run-title-wrap">
                  <span class="spinner-dot"></span>
                  <span class="run-title" title="${escapeHtml(r.title)}">${escapeHtml(r.title || "Codex 任务")}</span>
                </div>
                <div class="run-top-right">
                  <span class="run-timer" data-run-timer="${escapeHtml(r.run_id)}">${Number(r.elapsed_sec || 0).toFixed(1)}s</span>
                  <button type="button" class="stop-btn" data-stop-run="${escapeHtml(r.run_id)}" ${isStopping ? "disabled" : ""}>${isStopping ? "停止中" : "停止"}</button>
                </div>
              </div>
              <div class="run-meta-row">
                <span class="meta-chip">${escapeHtml(r.model || "")}</span>
                ${effLbl ? `<span class="meta-chip">${escapeHtml(effLbl)}</span>` : ""}
                ${currentScope === "all" && r.conversation_id ? `<span class="meta-chip">对话 ${escapeHtml(String(r.conversation_id).slice(0, 6))}</span>` : ""}
                <span class="meta-chip">命令 ${st.commands || 0}</span>
                <span class="meta-chip">改文件 ${st.files_changed || 0}</span>
                ${tokChip}${cacheChip}${spChip}
              </div>
              <div class="progress-track"><div class="progress-beam"></div></div>
              <div class="phase-line">
                <span class="phase-tag">${escapeHtml(r.phase || "执行中")}</span>
                <span class="phase-detail" title="${escapeHtml(r.current_detail || "")}">${escapeHtml(r.current_detail || "")}</span>
              </div>
              <div class="timeline" data-tl-run="${escapeHtml(r.run_id)}">${renderTimelineHtml(r.timeline || r.recent_events || [], r.run_id)}</div>
            </div>
          `;
        })
        .join("");

      for (const stopBtn of el.activeRunsArea.querySelectorAll("[data-stop-run]")) {
        stopBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          stopActiveRun(stopBtn.dataset.stopRun);
        });
      }
      bindTimelineExpanders(el.activeRunsArea);

      // 恢复滚动位置，彻底杜绝拉到底部跳回顶部
      for (const tlEl of el.activeRunsArea.querySelectorAll(".timeline[data-tl-run]")) {
        const prevTop = savedActiveScroll.get(tlEl.dataset.tlRun);
        if (typeof prevTop === "number" && prevTop > 0) {
          tlEl.scrollTop = prevTop;
        }
      }
    }
  } else {
    // 仅原地更新秒表数字，零 DOM 重建、零滚动抖动
    for (const r of active) {
      const timerNode = el.activeRunsArea.querySelector(`[data-run-timer="${CSS.escape(r.run_id)}"]`);
      if (timerNode) timerNode.textContent = `${Number(r.elapsed_sec || 0).toFixed(1)}s`;
    }
  }

  // Recent history：同样保存并恢复外层列表和展开详情时间线的 scrollTop
  el.historyCount.textContent = `${recent.length} 条`;
  const recentStable = recent.map((r) => ({
    run_id: r.run_id,
    status: r.status,
    title: r.title,
    model: r.model,
    effort: r.effort,
    elapsed_sec: r.elapsed_sec,
    files_count: r.files_count ?? r.stats?.files_changed ?? 0,
    started_at: r.started_at,
  }));
  const histSig =
    JSON.stringify(recentStable) +
    "::" +
    (expandedRunId || "") +
    "::" +
    (expandedRunId && detailCache.has(expandedRunId) ? "loaded" : "none") +
    "::" +
    [...expandedStepKeys].join("|");

  if (el.recentRunsArea.dataset.sig !== histSig) {
    const prevListScroll = el.recentRunsArea.scrollTop;
    const savedHistTlScroll = new Map();
    for (const tlEl of el.recentRunsArea.querySelectorAll(".timeline[data-tl-run]")) {
      savedHistTlScroll.set(tlEl.dataset.tlRun, tlEl.scrollTop);
    }

    el.recentRunsArea.dataset.sig = histSig;
    if (!recent.length && !active.length) {
      const emptyMsg =
        currentScope === "current"
          ? (otherActive > 0
              ? `当前对话暂无执行记录（另有 ${otherActive} 个其他对话在后台执行，可点右上角「全部」查看）。`
              : "当前对话尚未派单给 ChatGPT。开启右上角总开关后直接说大白话，这里将仅展示本对话的实时工作过程。")
          : "暂无任何 ChatGPT 执行记录。";
      el.recentRunsArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">${currentScope === "current" ? "当前对话暂无执行记录" : "暂无 ChatGPT 执行记录"}</div>
          <div class="empty-desc">${escapeHtml(emptyMsg)}</div>
        </div>
      `;
    } else if (!recent.length) {
      el.recentRunsArea.innerHTML = "";
    } else {
      el.recentRunsArea.innerHTML = "";
      for (const r of recent) {
        const isExp = expandedRunId === r.run_id;
        const wrap = document.createElement("div");
        wrap.className = "hist-item" + (isExp ? " expanded" : "");
        const stKey = r.status || "completed";
        const stLbl = STATUS_LABEL_MAP[stKey] || stKey;
        const effLbl = EFFORT_LABEL_MAP[r.effort] || r.effort || "";
        const filesN = r.files_count ?? r.stats?.files_changed ?? 0;

        const head = document.createElement("button");
        head.type = "button";
        head.className = "hist-head";
        head.innerHTML = `
          <div class="hist-left">
            <span class="st-badge ${escapeHtml(stKey)}">${escapeHtml(stLbl)}</span>
            <div class="hist-main">
              <div class="hist-title" title="${escapeHtml(r.title)}">${escapeHtml(r.title || "Codex 任务")}</div>
              <div class="hist-sub">
                <span>${escapeHtml(r.model || "")}</span>
                ${effLbl ? `<span>· ${escapeHtml(effLbl)}</span>` : ""}
                ${currentScope === "all" && r.conversation_id ? `<span>· 对话 ${escapeHtml(String(r.conversation_id).slice(0, 6))}</span>` : ""}
                <span>· ${Number(r.elapsed_sec || 0).toFixed(1)}s</span>
                ${filesN ? `<span>· 改 ${filesN} 文件</span>` : ""}
              </div>
            </div>
          </div>
          <span class="tl-time">${escapeHtml((r.started_at || "").slice(11, 19))}</span>
        `;
        head.addEventListener("click", () => toggleHistoryDetail(r.run_id));
        wrap.appendChild(head);

        if (isExp) {
          const detail = detailCache.get(r.run_id) || r;
          const body = document.createElement("div");
          body.className = "hist-detail";
          const touched = Array.isArray(detail.files_touched) ? detail.files_touched : [];
          const stats = detail.stats || {};
          const tokInfo = stats.input_tokens
            ? `输入 ${fmtTokens(stats.input_tokens)}（缓存 ${fmtTokens(stats.cached_tokens)}）· 输出 ${fmtTokens(stats.output_tokens)}`
            : "";
          body.innerHTML = `
            ${detail.summary ? `<div class="hist-summary">${escapeHtml(detail.summary)}</div>` : ""}
            ${(tokInfo || detail.session_id) ? `<div class="run-meta-row">${tokInfo ? `<span class="meta-chip">${escapeHtml(tokInfo)}</span>` : ""}${detail.session_id ? `<button type="button" class="meta-chip copy-chip" data-copy-sid="${escapeHtml(detail.session_id)}" title="点击复制完整 Session ID">Session ${escapeHtml(detail.session_id.slice(0, 8))} ⎘</button>` : ""}</div>` : ""}
            ${touched.length ? `<div class="files-chips">${touched.map((f) => `<span class="file-chip">${escapeHtml(f.path)}</span>`).join("")}</div>` : ""}
            <div class="timeline" data-tl-run="${escapeHtml(r.run_id)}">${renderTimelineHtml(detail.timeline || detail.recent_events || [], r.run_id)}</div>
          `;
          for (const copyBtn of body.querySelectorAll("[data-copy-sid]")) {
            copyBtn.addEventListener("click", async (e) => {
              e.stopPropagation();
              try {
                await navigator.clipboard.writeText(copyBtn.dataset.copySid || "");
                setToast("已复制 Session ID", "ok");
              } catch {
                setToast("Session: " + (copyBtn.dataset.copySid || "").slice(0, 12), "ok");
              }
            });
          }
          bindTimelineExpanders(body);
          wrap.appendChild(body);
        }
        el.recentRunsArea.appendChild(wrap);
      }

      // 精确恢复外层历史列表与内部时间线的滚动位置
      if (prevListScroll > 0) el.recentRunsArea.scrollTop = prevListScroll;
      for (const tlEl of el.recentRunsArea.querySelectorAll(".timeline[data-tl-run]")) {
        const prevTop = savedHistTlScroll.get(tlEl.dataset.tlRun);
        if (typeof prevTop === "number" && prevTop > 0) {
          tlEl.scrollTop = prevTop;
        }
      }
    }
  }
}

function bindTimelineExpanders(container) {
  for (const item of container.querySelectorAll(".tl-item[data-step-key]")) {
    item.addEventListener("click", (e) => {
      e.stopPropagation();
      const k = item.dataset.stepKey;
      if (!k) return;
      if (expandedStepKeys.has(k)) expandedStepKeys.delete(k);
      else expandedStepKeys.add(k);
      item.classList.toggle("expanded", expandedStepKeys.has(k));
    });
  }
}

async function stopActiveRun(runId) {
  if (!runId || stoppingRunIds.has(runId)) return;
  stoppingRunIds.add(runId);
  renderMonitor();
  setToast("正在停止 Codex 任务...");
  try {
    const res = await app.callServerTool({
      name: "app_stop_run",
      arguments: {
        run_id: runId,
        conversation_id: state.conversation_id || undefined,
        scope: currentScope,
      },
    });
    if (res?.structuredContent?.runs) {
      state.runs = res.structuredContent.runs;
    }
    setToast("已停止任务并保留现场", "ok");
  } catch (err) {
    setToast("停止失败: " + (err?.message || String(err)), "err");
  } finally {
    stoppingRunIds.delete(runId);
    renderMonitor();
  }
}

async function toggleHistoryDetail(runId) {
  if (expandedRunId === runId) {
    expandedRunId = null;
    renderMonitor();
    return;
  }
  expandedRunId = runId;
  renderMonitor();
  if (!detailCache.has(runId)) {
    try {
      const res = await app.callServerTool({
        name: "app_get_run_detail",
        arguments: { run_id: runId },
      });
      if (res?.structuredContent?.ok && res.structuredContent.run) {
        detailCache.set(runId, res.structuredContent.run);
        renderMonitor();
      }
    } catch {}
  }
}

function render() {
  const active = Boolean(state.enabled);
  el.root.classList.toggle("is-active", active);
  el.root.dataset.tier = active ? (state.effort || "") : "";
  el.controlsCard.classList.toggle("dimmed", !active);

  el.enabledToggle.checked = active;
  el.switchWrap.classList.toggle("on", active);
  el.switchLabel.textContent = active ? "已开启" : "已关闭";

  const codexOk = Boolean(state.codex_status?.ok);
  const planLbl = state.quota?.plan_label || "ChatGPT";
  const isProPlan = /^(pro|team|business|enterprise)/i.test(String(state.quota?.plan_type || ""));
  if (codexOk) {
    const shortVer = (state.codex_status.version || "").replace(/^codex-cli\s*/i, "").split("-")[0];
    el.authBadge.textContent = shortVer ? `${planLbl} 已就绪 · v${shortVer}` : `${planLbl} 已就绪`;
    el.authBadge.className = isProPlan ? "badge pro" : "badge ok";
  } else {
    el.authBadge.textContent = state.codex_status?.login_status || "未检测到 Codex";
    el.authBadge.className = "badge warn";
  }

  if (el.convBadge) {
    const cid = state.conversation_id || "";
    el.convBadge.textContent = cid ? `对话 ${cid.slice(0, 8)}` : "新对话";
    el.convBadge.title = cid ? `当前配置仅作用于对话 ${cid}` : "当前配置将作用于新建对话";
  }

  // Model selector header
  const curM = getCurrentModelObj();
  el.curModelName.textContent = curM.displayName || state.model;
  el.curModelDesc.textContent = curM.desc || state.model;
  if (curM.tag) {
    el.curModelTag.textContent = curM.tag;
    el.curModelTag.className = tagClass(curM.tag);
    el.curModelTag.style.display = "";
  } else {
    el.curModelTag.style.display = "none";
  }
  const mCount = (state.model_catalog || []).length;
  el.modelHint.textContent = mCount ? `共 ${mCount} 个可用模型` : "点击切换模型";
  renderModelList();

  // Effort starfield slider
  syncEffortBar();

  // Service tier cards
  const tierVal = state.service_tier || "default";
  for (const card of el.serviceTierCards) {
    card.classList.toggle("active", card.dataset.stier === tierVal);
  }

  // Sandbox cards
  const sbVal = state.sandbox || "workspace-write";
  for (const card of el.sandboxCards) {
    card.classList.toggle("active", card.dataset.sb === sbVal);
  }

  // Worktree row
  el.wtRow.setAttribute("aria-pressed", state.worktree ? "true" : "false");

  // Footer pill
  const effLbl = effortMeta(state.effort, curM).label;
  const tierHint = tierVal === "fast" ? " · ⚡极速" : tierVal === "flex" ? " · 省额" : "";
  el.syncPill.textContent = active
    ? `力工模式: ${curM.displayName || state.model} (${effLbl}${tierHint})`
    : "仅 Gemini 4 独立执行";

  renderQuota();
  renderTelemetry();
  renderMonitor();
}

async function syncModelContext() {
  try {
    const caps = app.getHostCapabilities?.();
    if (!caps?.updateModelContext) return;
    if (state.enabled) {
      await app.updateModelContext({
        content: [
          {
            type: "text",
            text: `[Codex 力工配置已启用] 本轮执行委派给 ChatGPT/Codex：model=${state.model}, effort=${state.effort}, service_tier=${state.service_tier || "default"}, sandbox=${state.sandbox}, worktree=${state.worktree}`,
          },
        ],
      });
    } else {
      await app.updateModelContext({ content: [] });
    }
  } catch {}
}

async function persistSettings(patch) {
  state = { ...state, ...patch };
  const curM = getCurrentModelObj();
  if (Array.isArray(curM.efforts) && curM.efforts.length && !curM.efforts.includes(state.effort)) {
    state.effort = pickFallbackEffort(state.effort, curM.efforts);
  }
  render();
  if (saving) {
    pendingSave = true;
    return;
  }
  saving = true;
  setToast("正在保存...");
  try {
    do {
      pendingSave = false;
      const snapshot = {
        enabled: Boolean(state.enabled),
        model: state.model,
        effort: state.effort,
        sandbox: state.sandbox,
        service_tier: state.service_tier || "default",
        worktree: Boolean(state.worktree),
        conversation_id: state.conversation_id || undefined,
        scope: currentScope,
      };
      const res = await app.callServerTool({
        name: "app_save_settings",
        arguments: snapshot,
      });
      if (!pendingSave && res?.structuredContent) {
        state = { ...state, ...res.structuredContent };
        render();
      }
    } while (pendingSave);
    await syncModelContext();
    setToast(
      state.enabled ? `已启用 ${state.model} · 下轮自动生效` : "已切回 Gemini 独立模式",
      "ok"
    );
  } catch (err) {
    setToast("保存失败: " + (err?.message || String(err)), "err");
  } finally {
    saving = false;
  }
}

async function fetchState(refreshStatus = false, silent = false) {
  if (!silent) {
    el.refreshBtn.classList.add("spinning");
    setToast("正在刷新...");
  }
  try {
    const res = await app.callServerTool({
      name: "app_get_state",
      arguments: {
        refresh_status: refreshStatus,
        scope: currentScope,
      },
    });
    if (res?.structuredContent) {
      // 避免保存过程中被旧快照回盖
      if (saving) {
        state.runs = res.structuredContent.runs || state.runs;
        state.quota = res.structuredContent.quota || state.quota;
        state.metrics = res.structuredContent.metrics || state.metrics;
        renderQuota();
        renderTelemetry();
        renderMonitor();
      } else {
        state = { ...state, ...res.structuredContent };
        render();
      }
      if (!silent) setToast("已刷新", "ok");
    }
  } catch (err) {
    if (!silent) setToast("刷新失败: " + (err?.message || String(err)), "err");
  } finally {
    if (!silent) el.refreshBtn.classList.remove("spinning");
  }
}

function schedulePoll() {
  if (pollTimer) clearTimeout(pollTimer);
  const hasActive = (state.runs?.active || []).length > 0;
  pollTimer = setTimeout(async () => {
    await fetchState(false, true);
    schedulePoll();
  }, hasActive ? 1000 : 3000);
}

// Wire events
el.enabledToggle.addEventListener("change", () => {
  persistSettings({ enabled: el.enabledToggle.checked });
});

el.modelBtn.addEventListener("click", () => setModelDrawer(!isModelOpen));
el.refreshBtn.addEventListener("click", () => fetchState(true, false));
el.effortRow?.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  e.stopPropagation();
  openEffortMenu(e.clientX, e.clientY);
});

for (const card of el.serviceTierCards) {
  card.addEventListener("click", () => persistSettings({ service_tier: card.dataset.stier }));
}

for (const card of el.sandboxCards) {
  card.addEventListener("click", () => persistSettings({ sandbox: card.dataset.sb }));
}

el.wtRow.addEventListener("click", () => persistSettings({ worktree: !state.worktree }));
el.wtRow.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    persistSettings({ worktree: !state.worktree });
  }
});

for (const btn of el.tabBtns) {
  btn.addEventListener("click", () => setTab(btn.dataset.tab));
}
el.liveBanner.addEventListener("click", () => setTab("monitor"));

for (const sb of el.scopeBtns) {
  sb.addEventListener("click", () => {
    const next = sb.dataset.scope === "all" ? "all" : "current";
    if (next !== currentScope) {
      currentScope = next;
      expandedRunId = null;
      fetchState(false, true);
    }
  });
}

el.refreshRunsBtn.addEventListener("click", () => fetchState(false, false));
el.clearRunsBtn.addEventListener("click", async () => {
  try {
    const res = await app.callServerTool({
      name: "app_clear_runs",
      arguments: {
        conversation_id: state.conversation_id || undefined,
        scope: currentScope,
      },
    });
    if (res?.structuredContent?.runs) {
      state.runs = res.structuredContent.runs;
      expandedRunId = null;
      detailCache.clear();
      renderMonitor();
      setToast("历史记录已清空", "ok");
    }
  } catch {}
});

// Register MCP App handlers before connect
app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    state = { ...state, ...result.structuredContent };
    render();
    syncModelContext();
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) {
    applyDocumentTheme(ctx.theme);
    document.documentElement.setAttribute("data-theme", ctx.theme);
  }
  if (ctx?.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
};

render();
(async () => {
  try {
    await app.connect();
    const ctx = app.getHostContext?.();
    if (ctx?.theme) {
      applyDocumentTheme(ctx.theme);
      document.documentElement.setAttribute("data-theme", ctx.theme);
    }
    if (ctx?.styles?.variables) {
      applyHostStyleVariables(ctx.styles.variables);
    }
    await fetchState(true, true);
    schedulePoll();
  } catch (err) {
    setToast("连接宿主失败: " + (err?.message || String(err)), "err");
  }
})();

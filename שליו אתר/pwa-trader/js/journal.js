import { loadTrades, saveTrades, uid } from "./storage.js";

function fmtCurrency(value, currency="USD"){
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, { style:"currency", currency, maximumFractionDigits: 2 }).format(n);
}

function escapeHtml(str){
  return String(str ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function toIsoOrNull(localDateTime){
  if (!localDateTime) return null;
  const d = new Date(localDateTime);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function safeNum(v){
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function computeAutoPnl(){
  const autoCalc = autoCalcPnl.checked;
  if (!autoCalc) return null;

  const entry = safeNum(tradeEntry.value);
  const exit = safeNum(tradeExit.value);
  const lotSize = safeNum(tradeLotSize.value);
  const pipSize = safeNum(pipSizeEl.value);
  const pipValuePerLot = safeNum(pipValuePerLotEl.value);
  const direction = tradeDirection.value;

  if (entry === null || exit === null || lotSize === null || pipSize === null || pipSize === 0 || pipValuePerLot === null) {
    return null;
  }

  // pnl = (priceDiff / pipSize) * pipValuePerLot * lotSize
  // For Long: priceDiff = exit - entry (profit when exit > entry).
  // For Short: invert sign so profit occurs when exit < entry.
  const diff = exit - entry;
  const sign = direction === "Long" ? 1 : -1;
  const pnl = sign * (diff / pipSize) * pipValuePerLot * lotSize;
  return pnl;
}

function setAutoMode(){
  const autoCalc = autoCalcPnl.checked;
  autoCalcFields.style.display = autoCalc ? "grid" : "none";

  if (autoCalc){
    pnlModePill.textContent = "Auto";
    pnlModePill.className = "pill ok";
    tradePnl.readOnly = true;
    tradePnl.required = false;
  }else{
    pnlModePill.textContent = "Manual";
    pnlModePill.className = "pill";
    tradePnl.readOnly = false;
    tradePnl.required = true;
    tradePnlComputed.value = "";
  }

  updateComputedPnlUI();
}

function updateComputedPnlUI(){
  if (!autoCalcPnl.checked){
    return;
  }

  const pnl = computeAutoPnl();
  if (pnl === null){
    tradePnlComputed.value = "—";
    tradePnl.value = "";
    return;
  }

  tradePnlComputed.value = fmtCurrency(pnl);
  tradePnl.value = pnl.toFixed(6);
}

function buildTradeCard(t){
  const pnl = Number(t.pnl) || 0;
  const pillClass = pnl > 0 ? "pill ok" : pnl < 0 ? "pill bad" : "pill";
  const pnlLabel = `${pnl > 0 ? "+" : ""}${fmtCurrency(pnl)}`;
  const dt = t.datetime ? new Date(t.datetime) : null;
  const dateLabel = dt && !Number.isNaN(dt.getTime()) ? dt.toLocaleString() : String(t.datetime || "—");

  const title = `${t.symbol || "—"} • ${t.direction || "—"}`;
  const setup = t.setup ? ` • ${t.setup}` : "";
  const lot = t.lotSize ?? "—";

  return `
    <div class="trade-item" data-trade-id="${escapeHtml(t.id)}">
      <div class="trade-top">
        <div class="trade-main">
          <strong>${escapeHtml(title + setup)}</strong>
          <span>${escapeHtml(dateLabel)}</span>
          <span>Lot: ${escapeHtml(lot)} • Entry: ${escapeHtml(t.entry ?? "—")} • Exit: ${escapeHtml(t.exit ?? "—")}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
          <div class="${pillClass}">${pnlLabel}</div>
          <div class="trade-actions">
            <button class="btn btn-ghost small" type="button" data-edit="${escapeHtml(t.id)}">Edit</button>
            <button class="btn btn-ghost small" type="button" data-delete="${escapeHtml(t.id)}">Delete</button>
          </div>
        </div>
      </div>
      ${t.notes ? `<div class="note" style="margin-top:0">${escapeHtml(t.notes)}</div>` : ``}
    </div>
  `;
}

function hydrate(){
  const list = document.getElementById("tradeList");
  if (!list) return;
  const trades = loadTrades();
  trades.sort((a,b) => (b.datetime || "").localeCompare(a.datetime || ""));

  if (!trades.length){
    list.innerHTML = `<div class="note">No trades yet. Add one above.</div>`;
    return;
  }

  list.innerHTML = trades.map(buildTradeCard).join("");
}

function resetForm(){
  tradeForm.reset();
  // Ensure checkbox stays off by default.
  autoCalcPnl.checked = false;
  setAutoMode();
  cancelEditBtn.style.display = "none";
  journalFormTitle.textContent = "Add new trade";
  currentEditId = null;
}

function fillFormFromTrade(t){
  tradeDateTime.value = "";
  tradeSymbol.value = t.symbol ?? "";
  tradeDirection.value = t.direction ?? "Long";
  tradeSetup.value = t.setup ?? "";
  tradeEntry.value = t.entry ?? "";
  tradeExit.value = t.exit ?? "";
  tradeLotSize.value = t.lotSize ?? "";
  tradeNotes.value = t.notes ?? "";
  pipSizeEl.value = pipSizeEl.value || "0.0001";
  pipValuePerLotEl.value = pipValuePerLotEl.value || "10";

  // Convert ISO -> local datetime-local string.
  if (t.datetime){
    const d = new Date(t.datetime);
    if (!Number.isNaN(d.getTime())){
      const pad = (x) => String(x).padStart(2,"0");
      const local = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      tradeDateTime.value = local;
    }
  }

  // Use manual mode for saved trade unless user wants auto-calc again.
  autoCalcPnl.checked = false;
  setAutoMode();
  tradePnl.value = Number(t.pnl) || 0;
}

function validateAndBuildTrade(){
  const autoCalc = autoCalcPnl.checked;
  const datetimeIso = toIsoOrNull(tradeDateTime.value);
  if (!datetimeIso) return { error: "Please pick a date and time." };

  const symbol = tradeSymbol.value.trim();
  const direction = tradeDirection.value;
  const setup = tradeSetup.value.trim();
  const entry = safeNum(tradeEntry.value);
  const exit = safeNum(tradeExit.value);
  const lotSize = safeNum(tradeLotSize.value);
  const notes = tradeNotes.value.trim();

  if (!symbol) return { error: "Symbol is required." };
  if (!direction) return { error: "Direction is required." };
  if (autoCalc && lotSize === null) return { error: "Lot size is required for auto P/L calculation." };

  let pnl = null;
  if (autoCalc){
    pnl = computeAutoPnl();
    if (pnl === null) return { error: "Auto P/L is enabled, but entry/exit + pip settings are incomplete." };
  }else{
    pnl = safeNum(tradePnl.value);
    if (pnl === null) return { error: "P/L is required in manual mode." };
  }

  // Store numeric fields as numbers (avoid "null" strings).
  return {
    trade: {
      id: currentEditId || uid(),
      datetime: datetimeIso,
      symbol,
      direction,
      setup: setup || "",
      entry: entry ?? null,
      exit: exit ?? null,
      lotSize,
      pnl,
      notes: notes || "",
    },
  };
}

function upsertTrade(trade){
  const trades = loadTrades();
  const idx = trades.findIndex(t => t.id === trade.id);
  if (idx >= 0) trades[idx] = trade;
  else trades.push(trade);
  saveTrades(trades);
}

function deleteTrade(id){
  const trades = loadTrades();
  const next = trades.filter(t => t.id !== id);
  saveTrades(next);
}

let currentEditId = null;

// DOM refs
const journalFormTitle = document.getElementById("journalFormTitle");
const tradeForm = document.getElementById("tradeForm");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const tradeDateTime = document.getElementById("tradeDateTime");
const tradeSymbol = document.getElementById("tradeSymbol");
const tradeDirection = document.getElementById("tradeDirection");
const tradeSetup = document.getElementById("tradeSetup");
const tradeEntry = document.getElementById("tradeEntry");
const tradeExit = document.getElementById("tradeExit");
const tradeLotSize = document.getElementById("tradeLotSize");
const tradeNotes = document.getElementById("tradeNotes");

const autoCalcPnl = document.getElementById("autoCalcPnl");
const pnlModePill = document.getElementById("pnlModePill");
const tradePnl = document.getElementById("tradePnl");
const tradePnlComputed = document.getElementById("tradePnlComputed");
const autoCalcFields = document.getElementById("autoCalcFields");

const pipSizeEl = document.getElementById("pipSize");
const pipValuePerLotEl = document.getElementById("pipValuePerLot");

document.addEventListener("DOMContentLoaded", () => {
  // Make UI consistent.
  setAutoMode();
  hydrate();

  autoCalcPnl.addEventListener("change", () => {
    setAutoMode();
  });

  const update = () => {
    updateComputedPnlUI();
  };
  [tradeEntry, tradeExit, tradeLotSize, pipSizeEl, pipValuePerLotEl, tradeDirection].forEach(el => {
    if (!el) return;
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });

  tradeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = validateAndBuildTrade();
    if (res.error){
      alert(res.error);
      return;
    }
    upsertTrade(res.trade);
    resetForm();
    hydrate();
  });

  cancelEditBtn.addEventListener("click", () => {
    resetForm();
  });

  const list = document.getElementById("tradeList");
  if (list){
    list.addEventListener("click", (e) => {
      const editBtn = e.target?.closest?.("[data-edit]");
      const delBtn = e.target?.closest?.("[data-delete]");
      const editId = editBtn?.getAttribute?.("data-edit");
      const delId = delBtn?.getAttribute?.("data-delete");
      if (!editId && !delId) return;

      if (delId){
        if (!confirm("Delete this trade?")) return;
        deleteTrade(delId);
        resetForm();
        hydrate();
        return;
      }

      const trades = loadTrades();
      const t = trades.find(x => x.id === editId);
      if (!t) return;
      currentEditId = editId;
      journalFormTitle.textContent = "Edit trade";
      cancelEditBtn.style.display = "inline-flex";
      fillFormFromTrade(t);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const clearBtn = document.querySelector("[data-clear-journal]");
  if (clearBtn){
    clearBtn.addEventListener("click", () => {
      if (!confirm("Clear the entire journal?")) return;
      saveTrades([]);
      resetForm();
      hydrate();
    });
  }
});


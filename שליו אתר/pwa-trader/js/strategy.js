import { loadStrategySections, saveStrategySections } from "./storage.js";

const SECTION_DEFS = [
  { id: "market_structure_shift", title: "Market Structure Shift" },
  { id: "liquidity", title: "Liquidity (Sweeps + Stops)" },
  { id: "order_block", title: "Order Block (OB / FVG reference)" },
  { id: "entry_model", title: "Entry Model (Trigger)" },
  { id: "trade_management", title: "Trade Management (BE / Scaling)" },
  { id: "invalidation", title: "Invalidation (What proves you wrong)" },
  { id: "session_notes", title: "Session Notes (Learnings)" },
];

function defaultContent(){
  return {
    market_structure_shift:
      "Define your shift (e.g. BOS/CHOCH). What did you see, and where is the level?",
    liquidity:
      "Mark liquidity targets and describe the sweep (where did price grab stops?).",
    order_block:
      "Which OB/FVG are you watching? How is it aligned with the higher timeframe?",
    entry_model:
      "What is your entry trigger? (retest, displacement, confirmation, etc.)",
    trade_management:
      "Where do you move to BE, where do you scale, and what is your exit logic?",
    invalidation:
      "State your invalidation clearly (level + rule). If it hits, you are out.",
    session_notes:
      "Mistakes, improvements, and what you want to focus on next session.",
  };
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function render(){
  const root = document.getElementById("strategySections");
  if (!root) return;

  root.innerHTML = "";
  const saved = loadStrategySections();
  const defaults = defaultContent();

  for (const s of SECTION_DEFS){
    const wrap = document.createElement("div");
    wrap.className = "field";

    const label = document.createElement("label");
    label.setAttribute("for", `strategy_${s.id}`);
    label.textContent = s.title;

    const ta = document.createElement("textarea");
    ta.id = `strategy_${s.id}`;
    ta.className = "input";
    ta.value = saved[s.id] ?? defaults[s.id] ?? "";
    ta.addEventListener("input", () => {
      const next = loadStrategySections();
      next[s.id] = ta.value;
      saveStrategySections(next);
    });

    wrap.appendChild(label);
    wrap.appendChild(ta);
    root.appendChild(wrap);
  }
}

function resetAll(){
  const defaults = defaultContent();
  saveStrategySections(defaults);
  render();
}

document.addEventListener("DOMContentLoaded", () => {
  render();

  const resetBtn = document.querySelector("[data-reset-strategy]");
  if (resetBtn){
    resetBtn.addEventListener("click", () => {
      if (confirm("Reset strategy sections to the demo text?")) resetAll();
    });
  }
});


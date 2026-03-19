import { loadChecklist, saveChecklist } from "./storage.js";

const CHECKS = [
  { id: "session_time", title: "Session + Time window" },
  { id: "htf_bias", title: "Higher Timeframe bias" },
  { id: "ms_shift", title: "Market Structure shift (BOS/CHOCH)" },
  { id: "liquidity_sweep", title: "Liquidity sweep / stops grabbed" },
  { id: "ob_fvg", title: "Order Block / FVG area identified" },
  { id: "entry_trigger", title: "Entry trigger confirmed" },
  { id: "risk_plan", title: "Risk is sized before entry" },
  { id: "invalidation", title: "Clear invalidation level set" },
  { id: "r_multiple", title: "Minimum R is acceptable" },
  { id: "execution", title: "Execution rules followed (no revenge)" },
  { id: "journal_after", title: "Note: what went right/wrong" },
];

function render(){
  const root = document.getElementById("checklist");
  if (!root) return;

  const state = loadChecklist();
  root.innerHTML = "";

  for (const c of CHECKS){
    const item = document.createElement("label");
    item.className = "check-item";
    item.setAttribute("for", `check_${c.id}`);

    const left = document.createElement("div");
    left.className = "check-left";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.id = `check_${c.id}`;
    cb.checked = Boolean(state[c.id]);
    cb.addEventListener("change", () => {
      const next = loadChecklist();
      next[c.id] = cb.checked;
      saveChecklist(next);
    });

    const text = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = c.title;
    text.appendChild(strong);

    const desc = document.createElement("span");
    desc.textContent = "Tick before execution.";
    text.appendChild(desc);

    left.appendChild(cb);
    left.appendChild(text);
    item.appendChild(left);

    const pill = document.createElement("span");
    pill.className = cb.checked ? "pill ok" : "pill";
    pill.textContent = cb.checked ? "Done" : "Pending";
    item.appendChild(pill);

    cb.addEventListener("change", () => {
      pill.className = cb.checked ? "pill ok" : "pill";
      pill.textContent = cb.checked ? "Done" : "Pending";
    });

    root.appendChild(item);
  }
}

function reset(){
  const next = {};
  saveChecklist(next);
  render();
}

document.addEventListener("DOMContentLoaded", () => {
  render();
  const resetBtn = document.querySelector("[data-reset-checklist]");
  if (resetBtn){
    resetBtn.addEventListener("click", () => {
      if (confirm("Reset all checklist checkboxes?")) reset();
    });
  }
});


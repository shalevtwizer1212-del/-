const LS_PREFIX = "pwaTrader:";

function safeParseJSON(value, fallback){
  try{
    if (value === null || value === undefined) return fallback;
    return JSON.parse(value);
  }catch{
    return fallback;
  }
}

export function uid(){
  // Short, non-crypto id for local usage.
  return Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}

export function getStore(key, fallback){
  const raw = localStorage.getItem(LS_PREFIX + key);
  return safeParseJSON(raw, fallback);
}

export function setStore(key, value){
  localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
}

export const KEYS = {
  checklist: "checklist",
  journal: "journal",
  strategy: "strategy",
  risk: "risk",
};

export function loadChecklist(){
  return getStore(KEYS.checklist, {});
}

export function saveChecklist(map){
  setStore(KEYS.checklist, map);
}

export function loadTrades(){
  const trades = getStore(KEYS.journal, []);
  if (!Array.isArray(trades)) return [];
  return trades;
}

export function saveTrades(trades){
  setStore(KEYS.journal, trades);
}

export function loadStrategySections(){
  return getStore(KEYS.strategy, {});
}

export function saveStrategySections(sections){
  setStore(KEYS.strategy, sections);
}

export function loadRiskSettings(){
  return getStore(KEYS.risk, {});
}

export function saveRiskSettings(settings){
  setStore(KEYS.risk, settings);
}


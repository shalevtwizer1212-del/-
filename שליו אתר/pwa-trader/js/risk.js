import { loadRiskSettings, saveRiskSettings } from "./storage.js";

function safeNum(v){
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function fmtCurrency(value){
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, { style:"currency", currency:"USD", maximumFractionDigits: 2 }).format(n);
}

function render(){
  const settings = loadRiskSettings();

  if (settings.accountBalance !== undefined) accountBalance.value = settings.accountBalance;
  if (settings.riskPercent !== undefined) riskPercent.value = settings.riskPercent;
  if (settings.stopLossPips !== undefined) stopLossPips.value = settings.stopLossPips;
  if (settings.pipValuePerLot !== undefined) pipValuePerLot.value = settings.pipValuePerLot;
  if (settings.lotStep !== undefined) lotStep.value = settings.lotStep;
  if (settings.minLot !== undefined) minLot.value = settings.minLot;

  compute();
}

function compute(){
  const balance = safeNum(accountBalance.value);
  const riskPct = safeNum(riskPercent.value);
  const stopLoss = safeNum(stopLossPips.value);
  const pipVal = safeNum(pipValuePerLot.value);
  const step = safeNum(lotStep.value) ?? 0.01;
  const min = safeNum(minLot.value);

  if (balance === null || riskPct === null || stopLoss === null || pipVal === null || stopLoss === 0 || pipVal === 0){
    lotSizeOut.textContent = "—";
    riskMoneyOut.textContent = "—";
    lotSizeHint.textContent = "Enter all inputs to calculate.";
    riskMoneyHint.textContent = "—";
    return;
  }

  const riskMoney = balance * (riskPct / 100);
  const rawLot = riskMoney / (stopLoss * pipVal);

  if (!Number.isFinite(rawLot) || rawLot <= 0){
    lotSizeOut.textContent = "—";
    riskMoneyOut.textContent = fmtCurrency(riskMoney);
    lotSizeHint.textContent = "Lot size is not positive.";
    riskMoneyHint.textContent = `Risk money: ${fmtCurrency(riskMoney)}`;
    return;
  }

  let lot = rawLot;
  let hint = "";

  if (step && step > 0){
    lot = Math.floor(rawLot / step) * step;
    const decimals = String(step).includes(".") ? String(step).split(".")[1].length : 0;
    lot = Number(lot.toFixed(decimals));
    hint = `Rounded down to step ${step}.`;
  }

  let usedMin = false;
  if (min !== null && min > 0 && lot < min){
    lot = min;
    usedMin = true;
  }

  if (lot <= 0){
    lotSizeOut.textContent = "—";
    lotSizeHint.textContent = "Lot size too small for the given step.";
    return;
  }

  const riskCurrencyFromLot = lot * stopLoss * pipVal;

  lotSizeOut.textContent = String(lot);
  lotSizeHint.textContent = usedMin
    ? `Min lot applied. Risk ≈ ${fmtCurrency(riskCurrencyFromLot)}. ${hint}`
    : `${hint} Risk ≈ ${fmtCurrency(riskCurrencyFromLot)}.`;
  riskMoneyOut.textContent = fmtCurrency(riskMoney);
  riskMoneyHint.textContent = `Risk money = balance * ${riskPct}%.`;

  saveRiskSettings({
    accountBalance: accountBalance.value,
    riskPercent: riskPercent.value,
    stopLossPips: stopLossPips.value,
    pipValuePerLot: pipValuePerLot.value,
    lotStep: lotStep.value,
    minLot: minLot.value,
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // DOM refs
  const inputs = [accountBalance, riskPercent, stopLossPips, pipValuePerLot, lotStep, minLot];
  inputs.forEach(el => {
    el.addEventListener("input", compute);
    el.addEventListener("change", compute);
  });

  if (document.querySelector("[data-reset-risk]")){
    document.querySelector("[data-reset-risk]").addEventListener("click", () => {
      if (!confirm("Reset risk calculator inputs?")) return;
      accountBalance.value = "";
      riskPercent.value = "";
      stopLossPips.value = "";
      pipValuePerLot.value = "";
      lotStep.value = "0.01";
      minLot.value = "";
      saveRiskSettings({});
      compute();
    });
  }

  render();
});

// DOM refs declared last so they exist at runtime.
const accountBalance = document.getElementById("accountBalance");
const riskPercent = document.getElementById("riskPercent");
const stopLossPips = document.getElementById("stopLossPips");
const pipValuePerLot = document.getElementById("pipValuePerLot");
const lotStep = document.getElementById("lotStep");
const minLot = document.getElementById("minLot");

const lotSizeOut = document.getElementById("lotSizeOut");
const lotSizeHint = document.getElementById("lotSizeHint");
const riskMoneyOut = document.getElementById("riskMoneyOut");
const riskMoneyHint = document.getElementById("riskMoneyHint");


export const VEHICLES = [
  { id: "motorbike", name: "Motorbike / scooter", multiplier: 0.55 },
  { id: "small", name: "Small car", multiplier: 0.85 },
  { id: "medium", name: "Medium car", multiplier: 1 },
  { id: "suv", name: "SUV", multiplier: 1.3 },
  { id: "van", name: "Van", multiplier: 1.55 },
  { id: "truck", name: "Truck", multiplier: 3.2 },
];

// Average lifecycle kg CO2 per km and cost per km for a medium car.
export const FUELS = [
  { id: "petrol", name: "Petrol", co2: 0.17, cost: 0.12, desc: "Gasoline engine", tips: ["Keep tyres properly inflated to cut fuel use up to 3%.", "Drive smoothly - hard acceleration raises emissions sharply.", "Consider a hybrid next: about 35% less CO2."] },
  { id: "diesel", name: "Diesel", co2: 0.16, cost: 0.11, desc: "Compression ignition", tips: ["Diesel is most efficient on longer highway runs.", "Avoid short trips - they clog particulate filters.", "Check for low-emission zone rules in your city."] },
  { id: "hybrid", name: "Hybrid", co2: 0.11, cost: 0.08, desc: "Petrol + battery", tips: ["Use regenerative braking by easing off early.", "Stay in EV mode at low city speeds.", "Hybrids shine in stop-and-go traffic."] },
  { id: "phev", name: "Plug-in Hybrid", co2: 0.075, cost: 0.06, desc: "Charge + petrol", tips: ["Charge daily - unplugged PHEVs pollute like petrol cars.", "Most commutes can run fully electric.", "Pre-heat or cool while plugged in."] },
  { id: "electric", name: "Electric", co2: 0.05, cost: 0.04, desc: "Battery EV", tips: ["Charge off-peak or on renewable tariffs for near-zero CO2.", "Use eco mode and preconditioning to extend range.", "Plan long trips around fast chargers."] },
  { id: "cng", name: "CNG", co2: 0.13, cost: 0.07, desc: "Natural gas", tips: ["CNG emits far fewer particulates than diesel.", "Locate CNG stations before long routes.", "Biomethane CNG can cut CO2 by up to 80%."] },
  { id: "lpg", name: "LPG", co2: 0.14, cost: 0.08, desc: "Autogas", tips: ["LPG is cheaper per km than petrol in most markets.", "Service the gas system yearly for efficiency.", "Dual-fuel cars should start on LPG when possible."] },
  { id: "bio", name: "Biofuel (E85)", co2: 0.1, cost: 0.1, desc: "Ethanol blend", tips: ["Expect slightly higher consumption than petrol.", "Choose certified sustainable biofuel sources.", "Only use in flex-fuel compatible vehicles."] },
  { id: "hydrogen", name: "Hydrogen", co2: 0.09, cost: 0.13, desc: "Fuel cell EV", tips: ["Green hydrogen makes this nearly zero-emission.", "Refuelling takes about 5 minutes.", "Station networks are limited - plan ahead."] },
];

export const MAX_ETHANOL = 85;
export const ETHANOL_PRESETS = [0, 10, 20, 27, 85];

export function clampEthanol(value) {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_ETHANOL, Math.max(0, Math.round(n)));
}

// Ethanol has ~30% less energy per litre (more fuel burned per km) but roughly
// 40% lower lifecycle CO2 per km driven, so the net effect scales with the blend share.
export function resolveFuel(fuelId, ethanolPct = 0) {
  const fuel = FUELS.find((f) => f.id === fuelId) ?? FUELS[0];
  if (fuel.id !== "petrol") return fuel;
  const pct = clampEthanol(ethanolPct);
  if (pct === 0) return { ...fuel, ethanolPct: 0 };
  const share = pct / 100;
  return {
    ...fuel,
    name: `Petrol (E${pct})`,
    ethanolPct: pct,
    co2: fuel.co2 * (1 - 0.4 * share),
    cost: fuel.cost * (1 + 0.05 * share),
    desc: `${100 - pct}% petrol, ${pct}% ethanol`,
    tips: [
      `E${pct} uses about ${Math.round(share * 30)}% more fuel per km than pure petrol, but emits less CO2 overall.`,
      pct > 20
        ? "Blends above E20 need a flex-fuel compatible engine - check your owner's manual."
        : "Most cars and bikes made after 2023 are rated for E20.",
      ...fuel.tips.slice(0, 2),
    ],
  };
}

// Typical average (mileage) for a medium car, used as the reference for the co2/cost figures above.
const ECONOMY = {
  petrol: { unit: "L", avg: 15 },
  diesel: { unit: "L", avg: 18 },
  hybrid: { unit: "L", avg: 22 },
  phev: { unit: "L", avg: 40 },
  electric: { unit: "kWh", avg: 7 },
  cng: { unit: "kg", avg: 22 },
  lpg: { unit: "L", avg: 13 },
  bio: { unit: "L", avg: 11 },
  hydrogen: { unit: "kg", avg: 100 },
};

export const MAX_AVERAGE = 1000;

export function parseAverage(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 && n <= MAX_AVERAGE ? n : null;
}

function referenceAverage(fuel) {
  const base = ECONOMY[fuel.id]?.avg ?? 15;
  return fuel.id === "petrol" ? base * (1 - 0.3 * ((fuel.ethanolPct ?? 0) / 100)) : base;
}

// Per-km emissions and cost. A user-entered average replaces the generic vehicle multiplier.
export function perKm(fuel, vehicle, average) {
  const refAvg = referenceAverage(fuel);
  const userAvg = parseAverage(average);
  const avg = userAvg ?? refAvg / vehicle.multiplier;
  const scale = refAvg / avg;
  return {
    co2: fuel.co2 * scale,
    cost: fuel.cost * scale,
    avg,
    unit: ECONOMY[fuel.id]?.unit ?? "L",
    custom: userAvg !== null,
  };
}

export function ecoRating(co2) {
  return Math.max(1, Math.min(5, Math.round((0.19 - co2) / 0.028)));
}

export function formatKg(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(2)}k`;
  return n.toFixed(n < 10 ? 2 : 1);
}

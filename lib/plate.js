export const STATES = {
  AN: "Andaman & Nicobar", AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam",
  BR: "Bihar", CG: "Chhattisgarh", CH: "Chandigarh", DD: "Daman & Diu", DL: "Delhi",
  DN: "Dadra & Nagar Haveli", GA: "Goa", GJ: "Gujarat", HP: "Himachal Pradesh",
  HR: "Haryana", JH: "Jharkhand", JK: "Jammu & Kashmir", KA: "Karnataka", KL: "Kerala",
  LA: "Ladakh", LD: "Lakshadweep", MH: "Maharashtra", ML: "Meghalaya", MN: "Manipur",
  MP: "Madhya Pradesh", MZ: "Mizoram", NL: "Nagaland", OD: "Odisha", OR: "Odisha",
  PB: "Punjab", PY: "Puducherry", RJ: "Rajasthan", SK: "Sikkim", TN: "Tamil Nadu",
  TR: "Tripura", TS: "Telangana", UA: "Uttarakhand", UK: "Uttarakhand", UP: "Uttar Pradesh",
  WB: "West Bengal",
};

const STANDARD = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/;
const BHARAT = /^(\d{2})BH(\d{4})([A-Z]{1,2})$/;

export function normalizePlate(input) {
  return String(input ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function parsePlate(input) {
  const plate = normalizePlate(input);
  const bh = plate.match(BHARAT);
  if (bh) {
    return { valid: true, plate, series: "Bharat (BH)", state: "All India (BH series)", rto: null, year: `20${bh[1]}` };
  }
  const m = plate.match(STANDARD);
  if (!m || !STATES[m[1]]) return { valid: false, plate };
  return {
    valid: true,
    plate,
    series: "State",
    state: STATES[m[1]],
    rto: `${m[1]}-${m[2].padStart(2, "0")}`,
    year: null,
  };
}

export function formatPlate(plate) {
  const bh = plate.match(BHARAT);
  if (bh) return `${bh[1]} BH ${bh[2]} ${bh[3]}`;
  const m = plate.match(STANDARD);
  if (!m) return plate;
  return [m[1], m[2].padStart(2, "0"), m[3], m[4]].filter(Boolean).join(" ");
}

export function classifyVehicle(raw) {
  const s = String(raw ?? "").toUpperCase();
  if (!s) return null;
  if (/2W|M-?CYCLE|SCOOTER|MOPED|MOTOR ?CYCLE|MCWG|MCWOG|BIKE/.test(s)) return { wheels: 2, vehicleId: "motorbike" };
  if (/3W|E-?RICKSHAW|AUTO ?RICKSHAW|THREE/.test(s)) return { wheels: 3, vehicleId: "small" };
  if (/BUS|TRUCK|GOODS|HGV|HMV|TRACTOR|TANKER|TIPPER/.test(s)) return { wheels: 6, vehicleId: "truck" };
  if (/VAN|MAXI|OMNI|LGV/.test(s)) return { wheels: 4, vehicleId: "van" };
  if (/SUV|JEEP|UTILITY/.test(s)) return { wheels: 4, vehicleId: "suv" };
  if (/CAR|LMV|4W|MOTOR CAR|SEDAN|HATCH/.test(s)) return { wheels: 4, vehicleId: "medium" };
  return null;
}

export function classifyFuel(raw) {
  const s = String(raw ?? "").toUpperCase();
  if (!s) return null;
  if (/PLUG|PHEV/.test(s)) return "phev";
  if (/HYBRID/.test(s)) return "hybrid";
  if (/ELECTRIC|BOV|\bEV\b|BATTERY/.test(s)) return "electric";
  if (/HYDROGEN|FUEL CELL/.test(s)) return "hydrogen";
  if (/CNG/.test(s)) return "cng";
  if (/LPG/.test(s)) return "lpg";
  if (/ETHANOL|E85|FLEX|BIO/.test(s)) return "bio";
  if (/DIESEL/.test(s)) return "diesel";
  if (/PETROL|GASOLINE/.test(s)) return "petrol";
  return null;
}

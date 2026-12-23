import { NextResponse } from "next/server";
import { classifyFuel, classifyVehicle, formatPlate, parsePlate } from "@/lib/plate";

const VEHICLE_KEYS = ["vehicle_class", "vehicleClass", "class", "vehicle_category", "vehicleCategory", "body_type", "bodyType", "vch_catg"];
const FUEL_KEYS = ["fuel_type", "fuelType", "fuel", "fuel_descr", "fuelDescr"];
const MODEL_KEYS = ["maker_model", "makerModel", "model", "maker_description", "makerDescription", "manufacturer"];
const DATE_KEYS = ["registration_date", "registrationDate", "regn_dt", "reg_date"];

function findField(obj, keys, depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 4) return null;
  for (const k of keys) {
    if (typeof obj[k] === "string" && obj[k].trim()) return obj[k].trim();
  }
  for (const v of Object.values(obj)) {
    const found = findField(v, keys, depth + 1);
    if (found) return found;
  }
  return null;
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = parsePlate(body?.plate);
  if (!parsed.valid) {
    return NextResponse.json(
      { error: "That doesn't look like a valid Indian number plate (e.g. MH 12 AB 1234 or 22 BH 1234 AA)." },
      { status: 400 }
    );
  }

  const base = {
    plate: formatPlate(parsed.plate),
    state: parsed.state,
    rto: parsed.rto,
    series: parsed.series,
  };

  const url = process.env.VEHICLE_LOOKUP_API_URL;
  const key = process.env.VEHICLE_LOOKUP_API_KEY;
  if (!url || !key) {
    return NextResponse.json({ ...base, verified: false, reason: "not-configured" });
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "x-api-key": key,
        "x-rapidapi-key": key,
      },
      body: JSON.stringify({ id_number: parsed.plate, vehicle_number: parsed.plate, reg_no: parsed.plate }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ ...base, verified: false, reason: res.status === 404 ? "not-found" : "provider-error" });
    }
    const data = await res.json();
    const vehicleClass = findField(data, VEHICLE_KEYS);
    const fuelType = findField(data, FUEL_KEYS);
    const vehicle = classifyVehicle(vehicleClass);
    const fuelId = classifyFuel(fuelType);

    if (!vehicle && !fuelId) {
      return NextResponse.json({ ...base, verified: false, reason: "not-found" });
    }

    return NextResponse.json({
      ...base,
      verified: true,
      model: findField(data, MODEL_KEYS),
      registered: findField(data, DATE_KEYS),
      vehicleClass,
      fuelType,
      wheels: vehicle?.wheels ?? null,
      vehicleId: vehicle?.vehicleId ?? null,
      fuelId,
    });
  } catch {
    return NextResponse.json({ ...base, verified: false, reason: "provider-error" });
  }
}

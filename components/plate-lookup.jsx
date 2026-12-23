"use client";

import { useState } from "react";
import { FUELS, VEHICLES } from "@/lib/fuels";

const REASONS = {
  "not-configured": "Plate decoded locally. Connect a vehicle registry API to auto-detect wheels and fuel.",
  "not-found": "No registry record found for this plate. Pick the vehicle and fuel below.",
  "provider-error": "The registry service didn't respond. Pick the vehicle and fuel below.",
};

export function PlateLookup({ onDetected }) {
  const [plate, setPlate] = useState("");
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const lookup = async (e) => {
    e.preventDefault();
    if (!plate.trim()) return;
    setStatus("loading");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/vehicle-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lookup failed.");
      setResult(data);
      setStatus("done");
      if (data.verified) {
        onDetected({
          ...(data.vehicleId && { vehicleId: data.vehicleId }),
          ...(data.fuelId && { fuelId: data.fuelId }),
        });
      }
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  };

  const vehicleName = result?.vehicleId && VEHICLES.find((v) => v.id === result.vehicleId)?.name;
  const fuelName = result?.fuelId && FUELS.find((f) => f.id === result.fuelId)?.name;

  return (
    <div className="space-y-2">
      <form onSubmit={lookup} className="flex flex-col gap-1.5">
        <label htmlFor="plate" className="text-xs font-medium text-muted-foreground">
          Detect from number plate
        </label>
        <div className="flex gap-2">
          <input
            id="plate"
            value={plate}
            onChange={(e) => setPlate(e.target.value.toUpperCase())}
            placeholder="MH 12 AB 1234"
            maxLength={14}
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-md border-2 border-foreground/80 bg-background px-3 py-2 font-mono text-sm font-semibold tracking-widest text-foreground uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary"
          />
          <button
            type="submit"
            disabled={status === "loading" || !plate.trim()}
            className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {status === "loading" ? "Checking..." : "Detect"}
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {status === "error" && <p className="text-xs text-destructive">{error}</p>}

        {result && (
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold text-foreground">{result.plate}</span>
              <span
                className={
                  result.verified
                    ? "rounded-full bg-primary/15 px-2 py-0.5 font-medium text-primary"
                    : "rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground"
                }
              >
                {result.verified ? "Registry verified" : "Not verified"}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
              <dt className="text-muted-foreground">State</dt>
              <dd className="text-foreground">{result.state}</dd>
              {result.rto && (
                <>
                  <dt className="text-muted-foreground">RTO code</dt>
                  <dd className="font-mono text-foreground">{result.rto}</dd>
                </>
              )}
              {result.verified && (
                <>
                  <dt className="text-muted-foreground">Wheels</dt>
                  <dd className="text-foreground">{result.wheels ? `${result.wheels}-wheeler` : "Unknown"}</dd>
                  <dt className="text-muted-foreground">Fuel</dt>
                  <dd className="text-foreground">{fuelName || result.fuelType || "Unknown"}</dd>
                  {result.model && (
                    <>
                      <dt className="text-muted-foreground">Model</dt>
                      <dd className="text-foreground">{result.model}</dd>
                    </>
                  )}
                </>
              )}
            </dl>
            {result.verified ? (
              <p className="text-primary">
                Applied{vehicleName ? ` ${vehicleName}` : ""}{vehicleName && fuelName ? " +" : ""}
                {fuelName ? ` ${fuelName}` : ""} to your trip.
              </p>
            ) : (
              <p className="text-muted-foreground">{REASONS[result.reason]}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

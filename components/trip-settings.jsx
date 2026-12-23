"use client";

import { useRef } from "react";
import {
  FUELS,
  VEHICLES,
  ETHANOL_PRESETS,
  MAX_ETHANOL,
  MAX_AVERAGE,
  clampEthanol,
  ecoRating,
  perKm,
  resolveFuel,
} from "@/lib/fuels";
import { cn } from "@/lib/utils";
import { PlateLookup } from "@/components/plate-lookup";

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary";

export function TripSettings({ settings, onChange }) {
  const groupRef = useRef(null);
  const vehicle = VEHICLES.find((v) => v.id === settings.vehicleId);

  const update = (patch) => {
    const next = { ...settings, ...patch };
    const vehicleOrFuelChanged =
      next.fuelId !== settings.fuelId || next.vehicleId !== settings.vehicleId;
    if (vehicleOrFuelChanged && !("average" in patch)) next.average = "";
    onChange(next);
  };

  const selectFuel = (id, focus = false) => {
    update({ fuelId: id });
    if (focus) {
      requestAnimationFrame(() =>
        groupRef.current?.querySelector(`[data-id="${id}"]`)?.focus()
      );
    }
  };

  const handleKeyDown = (e) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const i = FUELS.findIndex((f) => f.id === settings.fuelId);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    selectFuel(FUELS[(i + step + FUELS.length) % FUELS.length].id, true);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide">
        Vehicle &amp; Fuel
      </h2>

      <PlateLookup onDetected={update} />

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 flex flex-col gap-1.5">
          <label htmlFor="vehicle" className="text-xs font-medium text-muted-foreground">
            Vehicle type
          </label>
          <select
            id="vehicle"
            className={inputClass}
            value={settings.vehicleId}
            onChange={(e) => update({ vehicleId: e.target.value })}
          >
            {VEHICLES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pax" className="text-xs font-medium text-muted-foreground">
            Passengers
          </label>
          <input
            id="pax"
            type="number"
            min={1}
            max={60}
            className={inputClass}
            value={settings.passengers}
            onChange={(e) => update({ passengers: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="trips" className="text-xs font-medium text-muted-foreground">
            Trips per week
          </label>
          <input
            id="trips"
            type="number"
            min={0}
            max={50}
            className={inputClass}
            value={settings.tripsPerWeek}
            onChange={(e) => update({ tripsPerWeek: e.target.value })}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
        <input
          type="checkbox"
          className="h-4 w-4 accent-primary"
          checked={settings.roundTrip}
          onChange={(e) => update({ roundTrip: e.target.checked })}
        />
        Round trip (there and back)
      </label>

      <div className="space-y-2">
        <p id="fuel-label" className="text-xs font-medium text-muted-foreground">
          Fuel type
        </p>
        <div
          ref={groupRef}
          role="radiogroup"
          aria-labelledby="fuel-label"
          onKeyDown={handleKeyDown}
          className="grid grid-cols-3 gap-2"
        >
          {FUELS.map((base) => {
            const f = base.id === "petrol" ? resolveFuel("petrol", settings.ethanolPct) : base;
            const checked = f.id === settings.fuelId;
            const level = ecoRating(f.co2);
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                data-id={f.id}
                onClick={() => selectFuel(f.id)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                  checked
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border bg-background hover:border-muted-foreground/40"
                )}
              >
                <span className="text-xs font-semibold text-foreground leading-tight">
                  {f.name}
                </span>
                <span className="font-mono text-[11px] text-primary">
                  {Math.round(perKm(f, vehicle, checked ? settings.average : null).co2 * 1000)} g/km
                </span>
                <span className="flex gap-0.5" aria-label={`Eco rating ${level} of 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1 w-2.5 rounded-full",
                        i < level ? "bg-primary" : "bg-muted"
                      )}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {settings.fuelId === "petrol" && (
        <EthanolBlend value={settings.ethanolPct} onChange={(ethanolPct) => update({ ethanolPct })} />
      )}

      <VehicleAverage
        fuel={resolveFuel(settings.fuelId, settings.ethanolPct)}
        vehicle={vehicle}
        value={settings.average}
        onChange={(average) => update({ average })}
      />
    </div>
  );
}

function VehicleAverage({ fuel, vehicle, value, onChange }) {
  const typical = perKm(fuel, vehicle, null);
  const current = perKm(fuel, vehicle, value);
  const invalid = value !== "" && !current.custom;
  const unitLabel = `km/${typical.unit}`;

  return (
    <div className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="vehicle-average" className="text-xs font-medium text-muted-foreground">
          Your vehicle average
        </label>
        <div className="flex items-center gap-1">
          <input
            id="vehicle-average"
            type="number"
            inputMode="decimal"
            min={0.1}
            max={MAX_AVERAGE}
            step={0.1}
            placeholder={typical.avg.toFixed(1)}
            className={cn(
              "w-20 rounded-md border bg-background px-2 py-1 text-right font-mono text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary",
              invalid ? "border-destructive" : "border-border"
            )}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={invalid}
            aria-describedby="average-help"
          />
          <span className="w-12 text-xs text-muted-foreground">{unitLabel}</span>
        </div>
      </div>
      <p id="average-help" className="text-[11px] leading-relaxed text-muted-foreground">
        {invalid
          ? `Enter a number between 0.1 and ${MAX_AVERAGE}.`
          : current.custom
            ? `Using your average of ${current.avg.toFixed(1)} ${unitLabel}. Typical ${vehicle.name.toLowerCase()} gets ${typical.avg.toFixed(1)}.`
            : `Leave blank to use a typical ${typical.avg.toFixed(1)} ${unitLabel} for a ${vehicle.name.toLowerCase()}.`}
        {current.custom && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="ml-1 text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            Reset
          </button>
        )}
      </p>
    </div>
  );
}

function EthanolBlend({ value, onChange }) {
  const pct = clampEthanol(value);
  return (
    <fieldset className="space-y-3 rounded-lg border border-border bg-background/40 p-3">
      <legend className="sr-only">Ethanol blend</legend>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="ethanol-pct" className="text-xs font-medium text-muted-foreground">
          Ethanol in petrol
        </label>
        <div className="flex items-center gap-1">
          <input
            id="ethanol-pct"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_ETHANOL}
            step={1}
            className="w-16 rounded-md border border-border bg-background px-2 py-1 text-right font-mono text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => onChange(pct)}
            aria-describedby="ethanol-help"
          />
          <span className="text-sm text-muted-foreground" aria-hidden="true">%</span>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={MAX_ETHANOL}
        step={1}
        value={pct}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Ethanol percentage"
        aria-valuetext={`${pct}% ethanol`}
        className="w-full accent-primary"
      />

      <div className="flex flex-wrap gap-1.5">
        {ETHANOL_PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-pressed={pct === p}
            className={cn(
              "rounded-md border px-2 py-1 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-primary",
              pct === p
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {`E${p}`}
          </button>
        ))}
      </div>

      <p id="ethanol-help" className="text-[11px] leading-relaxed text-muted-foreground">
        {`${100 - pct}% petrol + ${pct}% ethanol. `}
        {pct > 20
          ? "Above E20 requires a flex-fuel engine."
          : "Check the label on your fuel pump (e.g. E10, E20)."}
      </p>
    </fieldset>
  );
}

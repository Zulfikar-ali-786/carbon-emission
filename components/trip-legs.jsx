"use client";

import { Route } from "lucide-react";
import { VEHICLES, perKm, resolveFuel } from "@/lib/fuels";

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function TripLegs({ legs, stopNames, settings }) {
  if (!legs || legs.length < 2) return null;

  const vehicle = VEHICLES.find((v) => v.id === settings.vehicleId) ?? VEHICLES[0];
  const fuel = resolveFuel(settings.fuelId, settings.ethanolPct);
  const kgPerKm = perKm(fuel, vehicle, settings.average).co2;

  const maxDistance = Math.max(...legs.map((l) => l.distance), 1);

  return (
    <section className="rounded-xl border border-border bg-background/40 p-4 space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground uppercase tracking-wide">
        <Route className="h-4 w-4 text-primary" aria-hidden="true" />
        Leg Breakdown
      </h3>
      <ol className="space-y-3">
        {legs.map((leg, i) => {
          const kg = leg.distance * kgPerKm;
          return (
            <li key={i} className="space-y-1.5">
              <div className="flex items-start justify-between gap-3 text-sm">
                <p className="text-foreground min-w-0">
                  <span className="text-muted-foreground mr-1.5">{i + 1}.</span>
                  <span className="font-medium">{stopNames[i]}</span>
                  <span className="text-muted-foreground">{" \u2192 "}</span>
                  <span className="font-medium">{stopNames[i + 1]}</span>
                </p>
                <p className="shrink-0 text-right text-muted-foreground tabular-nums">
                  {leg.distance.toFixed(1)} km &middot; {formatDuration(leg.duration)}
                  <span className="block text-xs text-primary">
                    {kg.toFixed(2)} kg CO&#8322;
                  </span>
                </p>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(leg.distance / maxDistance) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

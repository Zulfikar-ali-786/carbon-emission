"use client";

import { Fuel, Users, CalendarDays, TreePine, Wallet, Lightbulb, Gauge, Droplets } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { FUELS, VEHICLES, formatKg, perKm, resolveFuel } from "@/lib/fuels";
import { cn } from "@/lib/utils";

export function FuelFootprint({ distance, settings }) {
  const vehicle = VEHICLES.find((v) => v.id === settings.vehicleId);
  const fuel = resolveFuel(settings.fuelId, settings.ethanolPct);
  const petrol = FUELS[0];
  const pax = Math.max(1, parseInt(settings.passengers, 10) || 1);
  const trips = Math.max(0, parseFloat(settings.tripsPerWeek) || 0);
  const dist = distance * (settings.roundTrip ? 2 : 1);

  const rate = perKm(fuel, vehicle, settings.average);
  const petrolRate = perKm(petrol, vehicle, null);
  const isBaseline = fuel.id === "petrol" && !fuel.ethanolPct && !rate.custom;
  const comparedTo = fuel.id === "petrol" ? "typical pure petrol" : "petrol";

  const trip = dist * rate.co2;
  const yearly = trip * trips * 52;
  const cost = dist * rate.cost;
  const fuelUsed = dist / rate.avg;
  const diff = (rate.co2 - petrolRate.co2) / petrolRate.co2;
  const savedYearly = (petrolRate.co2 - rate.co2) * dist * trips * 52;

  const totals = FUELS.map((f) => (f.id === "petrol" ? resolveFuel("petrol", settings.ethanolPct) : f))
    .map((f) => ({ f, v: dist * perKm(f, vehicle, f.id === fuel.id ? settings.average : null).co2 }))
    .sort((a, b) => a.v - b.v);
  const max = Math.max(...totals.map((t) => t.v), 0.0001);

  return (
    <div className="space-y-4" aria-live="polite">
      <Card className="border-primary/40 bg-primary/10 py-0 gap-0">
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-primary" />
            {`${dist.toFixed(0)} km on ${fuel.name} \u00B7 ${vehicle.name}`}
          </p>
          <p className="mt-1 text-3xl font-bold font-mono text-primary">
            {formatKg(trip)}
            <span className="ml-1 text-sm font-normal text-muted-foreground">kg CO&#8322;</span>
          </p>
          <p
            className={cn(
              "mt-1 text-xs font-medium",
              isBaseline ? "text-muted-foreground" : diff < 0 ? "text-primary" : "text-amber-500"
            )}
          >
            {isBaseline
              ? "Baseline fuel"
              : diff < 0
                ? `${Math.abs(diff * 100).toFixed(0)}% less than ${comparedTo} \u00B7 saves ${formatKg(savedYearly)} kg/yr`
                : `${(diff * 100).toFixed(0)}% more CO\u2082 than ${comparedTo}`}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Stat icon={<Users className="h-4 w-4" />} label="Per passenger" value={formatKg(trip / pax)} unit={"kg CO\u2082"} />
        <Stat icon={<CalendarDays className="h-4 w-4" />} label="Yearly" value={formatKg(yearly)} unit={"kg CO\u2082 / yr"} />
        <Stat icon={<TreePine className="h-4 w-4" />} label="Trees to offset" value={Math.ceil(yearly / 21)} unit="per year" />
        <Stat icon={<Wallet className="h-4 w-4" />} label="Est. fuel cost" value={`$${cost.toFixed(2)}`} unit="this trip" />
        <Stat
          icon={<Gauge className="h-4 w-4" />}
          label={rate.custom ? "Your average" : "Typical average"}
          value={rate.avg.toFixed(1)}
          unit={`km/${rate.unit}`}
        />
        <Stat
          icon={<Droplets className="h-4 w-4" />}
          label="Fuel used"
          value={`${fuelUsed.toFixed(fuelUsed < 10 ? 2 : 1)} ${rate.unit}`}
          unit={`${(fuelUsed * trips * 52).toFixed(0)} ${rate.unit} / yr`}
        />
      </div>

      <Card className="border-border py-0 gap-0">
        <CardContent className="p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-foreground">Same trip, every fuel</h3>
          {totals.map(({ f, v }) => {
            const active = f.id === fuel.id;
            return (
              <div key={f.id} className="grid grid-cols-[96px_1fr_64px] items-center gap-2 text-xs">
                <span className={cn(active ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {f.name}
                </span>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      active ? "bg-primary" : "bg-muted-foreground/40"
                    )}
                    style={{ width: `${(v / max) * 100}%` }}
                  />
                </div>
                <span className={cn("text-right font-mono", active ? "text-foreground" : "text-muted-foreground")}>
                  {formatKg(v)} kg
                </span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border-border py-0 gap-0">
        <CardContent className="p-4 space-y-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-primary" />
            {`Eco tips for ${fuel.name}`}
          </h3>
          <ul className="list-disc pl-4 space-y-1 text-xs text-muted-foreground">
            {fuel.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
            {pax === 1 && (
              <li>
                <span className="font-semibold text-foreground">Carpool:</span> adding one passenger halves your per-person footprint.
              </li>
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ icon, label, value, unit }) {
  return (
    <Card className="border-border py-0 gap-0">
      <CardContent className="p-3">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="text-primary">{icon}</span>
          {label}
        </p>
        <p className="mt-1 text-lg font-bold font-mono text-foreground">{value}</p>
        <p className="text-[11px] text-muted-foreground">{unit}</p>
      </CardContent>
    </Card>
  );
}

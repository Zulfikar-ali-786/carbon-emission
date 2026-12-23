"use client";

import { useState, useCallback, useRef } from "react";
import {
  Navigation,
  MapPinned,
  Flag,
  Loader2,
  AlertCircle,
  RotateCcw,
  Plus,
  X,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocationInput } from "@/components/location-input";
import { EmissionsPanel } from "@/components/emissions-panel";
import { RouteMap } from "@/components/route-map";
import { AppHeader } from "@/components/app-header";
import { TripSettings } from "@/components/trip-settings";
import { FuelFootprint } from "@/components/fuel-footprint";
import { TripLegs } from "@/components/trip-legs";

const MAX_STOPS = 8;
const shortName = (p) => p.displayName.split(",")[0];

export function RouteFinder() {
  const [tripSettings, setTripSettings] = useState({
    vehicleId: "medium",
    fuelId: "petrol",
    ethanolPct: 20,
    average: "",
    passengers: 1,
    tripsPerWeek: 5,
    roundTrip: false,
  });
  const nextId = useRef(1);
  const [startPoint, setStartPoint] = useState(null);
  const [stops, setStops] = useState([{ id: 0, point: null }]);
  const [destinationPoint, setDestinationPoint] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [routedNames, setRoutedNames] = useState([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState(null);

  const filledStops = stops.filter((s) => s.point).map((s) => s.point);
  const canCalculate = startPoint && destinationPoint;

  const addStop = () => {
    if (stops.length >= MAX_STOPS) return;
    setStops((prev) => [...prev, { id: nextId.current++, point: null }]);
  };

  const removeStop = (id) =>
    setStops((prev) => prev.filter((s) => s.id !== id));

  const updateStop = (id, point) =>
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, point } : s)));

  const moveStop = (index, dir) =>
    setStops((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const markers = [
    ...(startPoint
      ? [{ position: [startPoint.lat, startPoint.lon], label: shortName(startPoint), type: "start" }]
      : []),
    ...filledStops.map((p, i) => ({
      position: [p.lat, p.lon],
      label: `Stop ${i + 1}: ${shortName(p)}`,
      type: "intermediate",
    })),
    ...(destinationPoint
      ? [{ position: [destinationPoint.lat, destinationPoint.lon], label: shortName(destinationPoint), type: "destination" }]
      : []),
  ];

  const calculateRoute = useCallback(async () => {
    if (!startPoint || !destinationPoint) return;

    const ordered = [startPoint, ...filledStops, destinationPoint];
    setIsCalculating(true);
    setError(null);

    try {
      const response = await fetch("/api/route-calc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waypoints: ordered.map((p) => ({ lat: p.lat, lon: p.lon })),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to calculate route");
      }

      const data = await response.json();
      setRouteData(data);
      setRoutedNames(ordered.map(shortName));
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsCalculating(false);
    }
  }, [startPoint, destinationPoint, filledStops]);

  const handleReset = () => {
    setStartPoint(null);
    setStops([{ id: nextId.current++, point: null }]);
    setDestinationPoint(null);
    setRouteData(null);
    setRoutedNames([]);
    setError(null);
  };

  const hasAnyInput = routeData || startPoint || destinationPoint || filledStops.length > 0;

  return (
    <div className="flex flex-col h-screen bg-background">
      <AppHeader />

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-full lg:w-[420px] bg-card border-r border-border flex flex-col overflow-y-auto">
          <div className="p-5 space-y-5 flex-1">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                  Route Waypoints
                </h2>
                <span className="text-xs text-muted-foreground">
                  {stops.length}/{MAX_STOPS} stops
                </span>
              </div>

              <LocationInput
                label="Starting Point"
                placeholder="Enter starting location..."
                value={startPoint}
                onChange={setStartPoint}
                icon={<Navigation className="h-4 w-4 text-green-600" />}
              />

              <ol className="space-y-3 border-l-2 border-dashed border-border pl-3 ml-1">
                {stops.map((stop, index) => (
                  <li key={stop.id} className="flex items-end gap-1.5">
                    <div className="flex-1 min-w-0">
                      <LocationInput
                        label={`Stop ${index + 1} (optional)`}
                        placeholder="Add a stop along the way..."
                        value={stop.point}
                        onChange={(p) => updateStop(stop.id, p)}
                        icon={<MapPinned className="h-4 w-4 text-amber-500" />}
                      />
                    </div>
                    <div className="flex shrink-0 pb-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => moveStop(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move stop ${index + 1} up`}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => moveStop(index, 1)}
                        disabled={index === stops.length - 1}
                        aria-label={`Move stop ${index + 1} down`}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeStop(stop.id)}
                        aria-label={`Remove stop ${index + 1}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addStop}
                disabled={stops.length >= MAX_STOPS}
                className="w-full border-dashed border-border text-foreground"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Add stop
              </Button>

              <LocationInput
                label="Destination"
                placeholder="Enter destination..."
                value={destinationPoint}
                onChange={setDestinationPoint}
                icon={<Flag className="h-4 w-4 text-red-500" />}
              />
            </div>

            <TripSettings settings={tripSettings} onChange={setTripSettings} />

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={calculateRoute}
                disabled={!canCalculate || isCalculating}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                size="lg"
              >
                {isCalculating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Navigation className="h-4 w-4 mr-2" />
                    Find Route
                  </>
                )}
              </Button>
              {hasAnyInput && (
                <Button
                  onClick={handleReset}
                  variant="outline"
                  size="lg"
                  className="border-border text-foreground"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="sr-only">Reset</span>
                </Button>
              )}
            </div>

            {routeData && (
              <div className="pt-2 space-y-4">
                <TripLegs
                  legs={routeData.legs}
                  stopNames={routedNames}
                  settings={tripSettings}
                />
                <FuelFootprint distance={routeData.distance} settings={tripSettings} />
                <EmissionsPanel
                  distance={routeData.distance}
                  duration={routeData.duration}
                  emissions={routeData.emissions}
                />
              </div>
            )}
          </div>

          <div className="p-4 border-t border-border">
            <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
              Routes via OSRM &middot; Maps by OpenStreetMap &middot; Geocoding
              by Nominatim
              <br />
              {"Fuel CO\u2082 figures are average lifecycle estimates; real values vary by region, vehicle and driving style."}
            </p>
          </div>
        </aside>

        <main className="hidden lg:flex flex-1 p-3">
          <RouteMap routeCoordinates={routeData?.coordinates ?? null} markers={markers} />
        </main>
      </div>

      <div className="lg:hidden flex-1 min-h-[400px] p-3">
        <RouteMap routeCoordinates={routeData?.coordinates ?? null} markers={markers} />
      </div>
    </div>
  );
}

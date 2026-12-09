"use client";
import { useState } from "react";
import type { Food, Service } from "../lib/domain";
import { commonsStations, stationFoods } from "../lib/dining";
import { DishPhoto } from "./components";
export default function CommonsMenu({
  service,
  onChoose,
  onFood,
  search = "",
  compact = false,
  buildingId = null,
  error = "",
}: {
  service: Service;
  onChoose: (food: Food) => void;
  onFood: (food: Food) => void;
  search?: string;
  compact?: boolean;
  buildingId?: string | null;
  error?: string;
}) {
  const [station, setStation] = useState<string>(compact ? "STEAM" : "ALL");
  const options = service.foods.filter((f) => f.station !== "DESSERTS");
  const visible = (
    station === "ALL" ? options : stationFoods(options, station)
  ).filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className="commons-explorer" aria-label="Commons stations">
      <div className="section-heading">
        <div>
          <span className="overline">One dining hall. More ways to eat.</span>
          <h3>Explore Commons</h3>
        </div>
        <span>{options.length} dishes</span>
      </div>
      <div className="station-tabs" aria-label="Choose a Commons station">
        {["ALL", ...commonsStations].map((s) => (
          <button
            key={s}
            aria-pressed={station === s}
            className={station === s ? "active" : ""}
            onClick={() => setStation(s)}
          >
            {s === "ALL" ? "All stations" : s === "VEGAN" ? "Vegan choices" : s}
          </button>
        ))}
      </div>
      {station === "VEGAN" && (
        <p className="station-caption">
          Plant-based choices across the published Commons stations.
        </p>
      )}
      <div className="commons-dishes">
        {visible.map((f) => (
          <article key={f.id} className="commons-dish">
            <DishPhoto food={f} small />
            <div>
              <span className="overline">{f.station}</span>
              <h4>{f.name}</h4>
              <div className="commons-actions">
                <button
                  className="text-button"
                  disabled={!!buildingId}
                  onClick={() => onChoose(f)}
                >
                  {buildingId === f.id
                    ? "Building your plate…"
                    : "Build this plate"}
                </button>
                <button className="text-button" onClick={() => onFood(f)}>
                  Nutrition
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      {!visible.length && <p>No matching dishes on this menu.</p>}
      {station === "ALL" &&
        service.foods
          .filter((f) => f.station === "DESSERTS")
          .map((f) => (
            <button
              key={f.id}
              className="text-button commons-dessert"
              onClick={() => onFood(f)}
            >
              Dessert · {f.name}
            </button>
          ))}
    </section>
  );
}

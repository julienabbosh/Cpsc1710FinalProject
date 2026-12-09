"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  X,
  MapPin,
  Pizza,
  Sandwich,
  Plus,
  Minus,
  Bookmark,
  Check,
  ExternalLink,
  Utensils,
  Heart,
  ChevronDown,
} from "lucide-react";
import {
  nutrientInfo,
  displayNumber,
  distanceLabel,
  total,
  targetFit,
  type Food,
  type Plate,
  type Venue,
  type Nutrient,
} from "../lib/domain";
import { portionEstimate } from "../lib/portions";
import photos from "../public/dishes/manifest.json";
export type PhotoRecord = {
  src: string;
  alt: string;
  author: string;
  authorUrl?: string;
  objectPosition?: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  dishName: string;
  changes?: string;
};
export const photoCredits = Object.values(photos) as PhotoRecord[];
export function DishPhoto({
  food,
  small = false,
}: {
  food: Food;
  small?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const photo = (photos as Record<string, PhotoRecord>)[food.id];
  useEffect(() => setFailed(false), [food.id]);
  return (
    <div className={"dish-photo " + (small ? "small-photo" : "")}>
      {photo && !failed ? (
        <img
          src={photo.src}
          style={{ objectPosition: photo.objectPosition || "center" }}
          alt={photo.alt
            .replace(/; not the Yale serving/gi, "")
            .replace(/not (a |the )?Yale serving/gi, "illustrative image")}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="photo-fallback">
          <Utensils size={25} />
          <span>{food.name}</span>
        </div>
      )}
      {!small && (
        <span className="photo-caption">
          {photo && !failed
            ? "Illustrative image"
            : "Menu dish · photo unavailable"}
        </span>
      )}
    </div>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"dialog " + (wide ? "wide" : "")}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-top">
        <h2>{title}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function VenueTags({
  venue,
  meal = "dinner",
}: {
  venue: Venue;
  meal?: string;
}) {
  return (
    <span className="venue-tags">
      {venue.pod && (
        <span className={"tag pod-" + venue.pod}>
          {venue.pod[0].toUpperCase() + venue.pod.slice(1)} pod
        </span>
      )}
      {venue.kind === "residential" && meal === "lunch" && (
        <span
          className={
            "tag " +
            (venue.lunchType === "greens" ? "greens-tag" : "standard-tag")
          }
        >
          {venue.lunchType === "greens" ? (
            <Sandwich size={14} />
          ) : (
            <Utensils size={14} />
          )}{" "}
          {venue.lunchType === "greens"
            ? "Greens, Grains & Grill lunch"
            : "Standard lunch"}
        </span>
      )}
      {venue.pizza && (
        <span
          className="tag pizza-tag"
          title="Pizza oven location; check the menu for availability"
        >
          <Pizza size={14} />
          Pizza oven
        </span>
      )}
    </span>
  );
}
export function NutritionLabel({
  food,
  onClose,
  sourceUrl,
}: {
  food: Food;
  onClose: () => void;
  sourceUrl?: string;
}) {
  return (
    <Dialog title={food.name} onClose={onClose}>
      <p className="muted">Published nutrition · per {food.portion}</p>
      <div className="nutrition-label">
        <h3>Nutrition facts</h3>
        <div className="calorie-line">
          <strong>Calories</strong>
          <b>{displayNumber(food.nutrition.calories)}</b>
        </div>
        {(Object.keys(nutrientInfo) as Nutrient[])
          .filter((k) => k !== "calories")
          .map((k) => (
            <div className="nutrient-line" key={k}>
              <span>{nutrientInfo[k].label}</span>
              <b>
                {food.nutrition[k] === null
                  ? "Not published"
                  : `${displayNumber(food.nutrition[k], 2)} ${nutrientInfo[k].unit}`}
              </b>
            </div>
          ))}
      </div>
      {food.nutritionNote && (
        <p className="notice-text">{food.nutritionNote}</p>
      )}
      <h3 className="subhead">Published labels</h3>
      <div className="chips labels">
        {food.labels.length ? (
          food.labels.map((x) => <span key={x}>{x}</span>)
        ) : (
          <span>No labels supplied</span>
        )}
      </div>
      <h3 className="subhead">Ingredients</h3>
      <p className="ingredients">
        {food.ingredients || "No ingredient list supplied."}
      </p>
      <p className="fineprint">
        Source: Yale Hospitality / Nutrislice, November 18, 2026. A dash means
        the source did not publish a value.
      </p>
      {sourceUrl && (
        <a
          className="text-link"
          href={sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open the source menu <ExternalLink size={14} />
        </a>
      )}
    </Dialog>
  );
}
export function MacroRow({ plate }: { plate: Plate }) {
  return (
    <div className="macro-row">
      {(["calories", "protein", "carbs", "fat"] as const).map((k) => (
        <div key={k}>
          <b>
            {displayNumber(plate.totals[k])}
            <small>{k === "calories" ? "" : "g"}</small>
          </b>
          <span>
            {k === "calories"
              ? "kcal estimated"
              : nutrientInfo[k].label.toLowerCase()}
          </span>
        </div>
      ))}
    </div>
  );
}
export function PortionRows({
  plate,
  onChange,
  onFood,
}: {
  plate: Plate;
  onChange: (p: Plate) => void;
  onFood: (f: Food) => void;
}) {
  function adjust(index: number, value: number) {
    const items = plate.items.map((i, n) =>
      n === index
        ? {
            ...i,
            amount: Math.max(
              0.125,
              Math.min(5, Math.round(value * 1000) / 1000),
            ),
          }
        : i,
    );
    onChange({ ...plate, items, totals: total(items) });
  }
  return (
    <div className="portion-rows">
      {plate.items.map((item, i) => (
        <div className="portion-row" key={item.food.id}>
          <div className="portion-name">
            <button className="dish-link" onClick={() => onFood(item.food)}>
              {item.food.name}
            </button>
            <span>{portionEstimate(item.food, item.amount)}</span>
            <small>
              {item.role}
              {item.supplemental ? " · salad/daily bar" : ""}
            </small>
            <details>
              <summary>Published serving</summary>
              <small>
                {item.amount} × {item.food.portion}. Everyday portions are
                approximate.
              </small>
            </details>
          </div>
          <div className="portion-controls">
            <div className="stepper">
              <button
                aria-label={"Less " + item.food.name}
                onClick={() => adjust(i, item.amount - 0.25)}
                disabled={item.amount <= 0.125}
              >
                <Minus size={13} />
              </button>
              <span>{Number(item.amount.toFixed(2))}×</span>
              <button
                aria-label={"More " + item.food.name}
                onClick={() => adjust(i, item.amount + 0.25)}
                disabled={item.amount >= 5}
              >
                <Plus size={13} />
              </button>
            </div>
            {i > 0 && (
              <button
                className="remove-item"
                onClick={() => {
                  const items = plate.items.filter((_, n) => n !== i);
                  onChange({ ...plate, items, totals: total(items) });
                }}
                aria-label={"Remove " + item.food.name}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
export function LocationPicker({
  venues,
  value,
  onChange,
  allLabel = "Every dining location",
  meal = "dinner",
}: {
  venues: Venue[];
  value: string;
  onChange: (id: string) => void;
  allLabel?: string;
  meal?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [search, setSearch] = useState("");
  const chosen = venues.find((v) => v.id === value);
  return (
    <details className="location-picker" ref={ref}>
      <summary className="dining-control">
        <MapPin size={17} />
        <span>{chosen?.name || allLabel}</span>
        <ChevronDown size={17} className="control-chevron" />
      </summary>
      <div className="location-options">
        <input
          aria-label="Find a dining location"
          placeholder="Find a college or café"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          onClick={() => {
            onChange("any");
            if (ref.current) ref.current.open = false;
          }}
        >
          Every dining location {value === "any" && <Check size={16} />}
        </button>
        {["blue", "purple", "orange", null]
          .filter((pod) =>
            venues.some(
              (v) =>
                v.pod === pod &&
                v.name.toLowerCase().includes(search.toLowerCase()),
            ),
          )
          .map((pod) => (
            <div key={pod || "other"}>
              <span className="picker-group">
                {pod ? pod + " pod" : "Commons & other places"}
              </span>
              {venues
                .filter(
                  (v) =>
                    v.pod === pod &&
                    v.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      onChange(v.id);
                      if (ref.current) ref.current.open = false;
                    }}
                  >
                    <span>
                      {v.name}
                      <small>
                        {meal === "lunch" && v.lunchType === "greens"
                          ? "Greens, Grains & Grill lunch"
                          : meal === "lunch" && v.kind === "residential"
                            ? "Standard lunch"
                            : v.address.split(",")[0]}
                      </small>
                    </span>
                    {v.id === value && <Check size={16} />}
                  </button>
                ))}
            </div>
          ))}
      </div>
    </details>
  );
}
export function PlateCard({
  plate,
  venue,
  onChange,
  onFood,
  onSave,
  saved,
  editing,
  onLog,
  onAnother,
  onFavorite,
  favorite,
  sideFoods,
  closest,
  busy,
  targets,
}: {
  plate: Plate;
  venue: Venue;
  onChange: (p: Plate) => void;
  onFood: (f: Food) => void;
  onSave: () => void;
  saved: boolean;
  editing: boolean;
  onLog: () => void;
  onAnother: () => void;
  onFavorite: () => void;
  favorite: boolean;
  sideFoods: Food[];
  closest: boolean;
  busy: boolean;
  targets: { calories: number; protein: number };
}) {
  return (
    <article className="plate-card">
      <DishPhoto food={plate.items[0].food} />
      <div className="plate-heading">
        <div className="overline">Your plate</div>
        <h2>{plate.items[0].food.name}</h2>
        <div className="hall-name">
          <span>{plate.hall}</span>
          <button
            className={"icon-button " + (favorite ? "is-favorite" : "")}
            onClick={onFavorite}
            aria-label={
              favorite ? "Unfavorite " + venue.name : "Favorite " + venue.name
            }
          >
            <Heart size={17} fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>
        <VenueTags venue={venue} meal={plate.meal} />
        <p className="plate-location">
          {plate.meal === "lunch" ? "Lunch" : "Dinner"}
          {plate.hours ? " · " + plate.hours : ""}
          {plate.distance !== null ? " · " + distanceLabel(plate.distance) : ""}
        </p>
        {closest && (
          <span className="closest-label">
            <MapPin size={13} />
            Closest matching option
          </span>
        )}
      </div>
      <div className="plate-edit">
        <PortionRows plate={plate} onChange={onChange} onFood={onFood} />
        {sideFoods.length > 0 && (
          <label className="side-select">
            <span>Add to your plate</span>
            <select
              value=""
              aria-label="Add a side dish"
              onChange={(e) => {
                const f = sideFoods.find((x) => x.id === e.target.value);
                if (f) {
                  const amount = /pizza/i.test(f.name)
                    ? Math.max(
                        0.125,
                        Math.round(
                          (3.5 /
                            (f.servingUnit === "oz"
                              ? f.servingAmount || 3.5
                              : 3.5)) *
                            8,
                        ) / 8,
                      )
                    : 1;
                  const items = [
                    ...plate.items,
                    {
                      food: f,
                      amount,
                      role: /pizza/i.test(f.name) ? "Pizza side" : "Side",
                      supplemental: !venue.services
                        .find((s) => s.id === plate.serviceId)
                        ?.foods.some((x) => x.id === f.id),
                    },
                  ];
                  onChange({ ...plate, items, totals: total(items) });
                }
              }}
            >
              <option value="">
                Choose a side, pizza or another menu item
              </option>
              {sideFoods.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <MacroRow plate={plate} />
        <TargetComparison plate={plate} targets={plate.targets || targets} />
        <details className="more-nutrition">
          <summary>Vitamins, minerals & more</summary>
          {(Object.keys(nutrientInfo) as Nutrient[])
            .filter((k) => !["calories", "protein", "carbs", "fat"].includes(k))
            .map((k) => (
              <div key={k}>
                <span>{nutrientInfo[k].label}</span>
                <b>
                  {plate.totals[k] === null
                    ? "Incomplete data"
                    : `${displayNumber(plate.totals[k], 1)} ${nutrientInfo[k].unit}`}
                </b>
              </div>
            ))}
        </details>
        {plate.notes.map((n) => (
          <p className="fineprint" key={n}>
            {n}
          </p>
        ))}
        <div className="plate-buttons">
          <button
            className={"button secondary " + (saved ? "saved" : "")}
            onClick={onSave}
            disabled={busy}
          >
            <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
            {editing
              ? "Update saved plate"
              : saved
                ? "Unsave plate"
                : "Save plate"}
          </button>
          <button className="button primary" onClick={onLog}>
            <Check size={16} />I ate this
          </button>
        </div>
        <button className="text-button another" onClick={onAnother}>
          Try a different {plate.pod ? "pod" : "location"}
        </button>
      </div>
    </article>
  );
}
export function TargetComparison({
  plate,
  targets,
}: {
  plate: Plate;
  targets: { calories: number; protein: number };
}) {
  const fit = targetFit(plate.totals, targets);
  return (
    <section
      className={"target-comparison " + (fit.meets ? "on-target" : "")}
      aria-label="Meal target comparison"
    >
      <strong>
        {fit.meets
          ? "Within your targets"
          : !fit.known
            ? "Targets can’t be verified"
            : "A tradeoff with your targets"}
      </strong>
      <div>
        <span>Calories · goal {targets.calories} kcal</span>
        <b>{displayNumber(plate.totals.calories)} kcal</b>
      </div>
      <small>
        Preferred range {Math.round(fit.lower)}–{Math.round(fit.upper)} kcal
        {fit.known && !fit.calorieMatch ? " · outside range" : ""}
      </small>
      <div>
        <span>Protein · minimum {targets.protein} g</span>
        <b>{displayNumber(plate.totals.protein, 1)} g</b>
      </div>
      <small>
        {plate.totals.protein === null
          ? "Published protein is incomplete."
          : fit.proteinMatch
            ? "Protein minimum met."
            : `${displayNumber(targets.protein - plate.totals.protein, 1)} g below your minimum.`}
      </small>
      {!fit.known && (
        <p>
          The published label is incomplete; missing values aren’t counted as
          zero.
        </p>
      )}
      {fit.known && !fit.meets && (
        <p>
          Adjust portions or try another plate. This choice does not meet both
          targets.
        </p>
      )}
    </section>
  );
}

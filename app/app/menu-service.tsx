"use client";
import { ExternalLink, ChevronDown } from "lucide-react";
import { displayNumber, type Food, type Service } from "../lib/domain";
import { featuredDessert } from "../lib/menu-view";

export default function MenuService({
  service,
  meal,
  search,
  onFood,
}: {
  service: Service;
  meal: string;
  search: string;
  onFood: (food: Food, sourceUrl: string) => void;
}) {
  const foods = service.foods.filter((f) =>
    (f.name + " " + f.ingredients).toLowerCase().includes(search.toLowerCase()),
  );
  const rows = (list: Food[]) =>
    list.map((f, i) => (
      <button
        className="menu-dish"
        key={f.id + "-" + i}
        onClick={() => onFood(f, service.sourceUrl)}
      >
        <span>
          <strong>{f.name}</strong>
          <small>
            {f.labels.filter((l) => /vegan|vegetarian/i.test(l)).join(" · ") ||
              f.station ||
              "View published labels"}
            {/pizza/i.test(f.name) ? " · Pizza side" : ""}
          </small>
        </span>
        <span>
          {f.nutrition.calories === null
            ? "Nutrition unavailable"
            : `${displayNumber(f.nutrition.calories)} kcal`}
          <small>Nutrition details</small>
        </span>
      </button>
    ));
  const source = (
    <a
      className="text-link"
      href={service.sourceUrl}
      target="_blank"
      rel="noreferrer"
    >
      Source menu <ExternalLink size={13} />
    </a>
  );
  const drawer = (title: string, list: Food[]) =>
    list.length > 0 && (
      <details className="menu-extras">
        <summary>
          <span>{title}</span>
          <small>{list.length} items</small>
          <ChevronDown size={17} />
        </summary>
        <div className="extras-source">{source}</div>
        {rows(list)}
      </details>
    );
  if (!foods.length) return null;
  if (service.id === "salad-bar") return drawer("Salad bar", foods);
  if (service.id === "daily-offerings") {
    const featured = foods.filter((f) => featuredDessert(f, meal));
    return (
      <section className="service daily-menu">
        {featured.length > 0 && (
          <>
            <div className="section-heading">
              <h3>Dessert</h3>
              {source}
            </div>
            {rows(featured)}
          </>
        )}
        {drawer(
          "Everyday extras, ice cream & other offerings",
          foods.filter((f) => !featured.includes(f)),
        )}
      </section>
    );
  }
  return (
    <section className="service">
      <div className="section-heading">
        <h3>{service.name}</h3>
        {source}
      </div>
      {rows(foods)}
    </section>
  );
}

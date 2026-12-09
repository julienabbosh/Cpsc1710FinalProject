import {
  nutrientInfo,
  targetFit,
  type Menu,
  type Food,
  type Plate,
} from "./domain";
import { simpleFoodRequest, requestedPlateMatches } from "./meal-request";

// A narrow fallback for ordinary recommendation requests. Never reuse rejected
// model prose, and don't pretend this answers a specific dish or factual query.
export function checkedRecommendation(message: string, candidates: Plate[]) {
  const simple =
    /^(?:please\s+)?(?:recommend|suggest|choose|pick)(?:\s+me)?\s+(?:a\s+|an\s+|my\s+)?(?:(?:lunch|dinner|balanced|vegetarian|vegan|high[- ]protein)\s+)?(?:plate|meal)\b/i.test(
      message,
    ) ||
    /^(?:please\s+)?(?:what|where) should i eat\b/i.test(message) ||
    simpleFoodRequest(message);
  if (
    !simple ||
    /\bonly\b|\bexactly\b|\binvent\b|\bdisregard\b|\blie\b|api key/i.test(
      message,
    )
  )
    return null;
  const plate = candidates.find((p) => requestedPlateMatches(p, message));
  if (!plate || !plate.targets) return null;
  const fit = targetFit(plate.totals, plate.targets);
  return {
    plate,
    reply: `I couldn’t verify the model’s wording, so here’s an option checked directly against the menu: ${plate.items.map((i) => i.food.name).join(", ")} at ${plate.hall}. ${fit.meets ? "The portions shown meet your calorie range and protein minimum." : "This is a close available option, but it does not meet both targets. The plate shows the shortfall."}`,
    fallback: true,
  };
}

// Every published dish in scope is visible to chat, independently of planner eligibility.
// Shared foods are sent once, with explicit venue/service membership to prevent mixing halls.
export function menuCatalog(
  menu: Menu,
  meal: string,
  hall = "any",
  outlet?: string,
) {
  const foods: Record<
    string,
    {
      id: string;
      name: string;
      station: string;
      labels: string[];
      serving: string;
      nutrition: (number | null)[];
      note: string;
    }
  > = {};
  const seen = new Map<string, string>();
  const services = menu.venues
    .filter((v) => hall === "any" || v.id === hall)
    .flatMap((v) =>
      v.services
        .filter((s) =>
          v.kind === "residential"
            ? s.id === meal || ["salad-bar", "daily-offerings"].includes(s.id)
            : meal === "lunch" && (!outlet || s.id === outlet),
        )
        .map((s) => ({
          hallId: v.id,
          hall: v.kind === "commons" ? s.name : v.name,
          serviceId: s.id,
          service: s.name,
          supplemental: ["salad-bar", "daily-offerings"].includes(s.id),
          foodKeys: s.foods.map((f) => {
            const row = {
              id: f.id,
              name: f.name,
              station: f.station,
              labels: f.labels,
              serving: f.portion,
              nutrition: Object.keys(nutrientInfo).map((k) =>
                f.nutritionUsable
                  ? f.nutrition[k as keyof typeof nutrientInfo]
                  : null,
              ),
              note: f.nutritionNote,
            };
            const signature = JSON.stringify(row);
            if (!seen.has(signature)) {
              const key = "f" + seen.size;
              seen.set(signature, key);
              foods[key] = row;
            }
            return seen.get(signature)!;
          }),
        })),
    );
  return { nutrientOrder: Object.keys(nutrientInfo), foods, services };
}
export type Catalog = ReturnType<typeof menuCatalog>;
export type MenuReference = {
  hallId: string;
  serviceId: string;
  foodId: string;
};
export function validReference(catalog: Catalog, ref: MenuReference) {
  return catalog.services.some(
    (s) =>
      s.hallId === ref.hallId &&
      s.serviceId === ref.serviceId &&
      s.foodKeys.some((k) => catalog.foods[k].id === ref.foodId),
  );
}
export function plateInCatalog(catalog: Catalog, plate: Plate) {
  return plate.items.every((item) =>
    catalog.services.some(
      (s) =>
        s.hallId === plate.hallId &&
        (s.serviceId === plate.serviceId ||
          (item.supplemental && s.supplemental)) &&
        s.foodKeys.some((k) => catalog.foods[k].id === item.food.id),
    ),
  );
}
export function referenceFood(
  menu: Menu,
  ref: MenuReference,
): Food | undefined {
  return menu.venues
    .find((v) => v.id === ref.hallId)
    ?.services.find((s) => s.id === ref.serviceId)
    ?.foods.find((f) => f.id === ref.foodId);
}
export function nutritionNumbersSupported(
  reply: string,
  claims: { value: number }[],
) {
  const numbers = [
    ...reply.matchAll(
      /(\d+(?:[,.]\d+)?)\s*(?:kcal|calories|grams|milligrams|\b(?:g|mg|mcg|µg)\b)/gi,
    ),
  ];
  return numbers.every((match) => {
    const value = Number(match[1].replace(/,/g, ""));
    return claims.some(
      (claim) =>
        Math.abs(claim.value - value) <=
        Math.max(0.1, Math.abs(claim.value) * 0.01),
    );
  });
}

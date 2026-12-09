import type { Food, Menu, Venue } from "./domain";

export function servesMeal(venue: Venue, meal: string) {
  return venue.services.some(
    (s) =>
      s.foods.length > 0 &&
      (venue.kind === "residential" ? s.id === meal : meal === "lunch"),
  );
}
export function mealVenues(menu: Menu, meal: string) {
  return menu.venues.filter((v) => servesMeal(v, meal));
}
export const commonsStations = [
  "STEAM",
  "LOTUS",
  "ROSTIR",
  "PASTA E BASTA",
  "NORI",
  "VEGAN",
] as const;
export function stationFoods(foods: Food[], station: string) {
  return foods.filter((f) =>
    station === "VEGAN"
      ? f.labels.some((l) => /^vegan$/i.test(l)) || /\bvegan\b/i.test(f.name)
      : f.station === station,
  );
}
export const disclaimer =
  "Yale’s Next Bite is an independently developed, student-created application and is not an official Yale University application. The statements, information, recommendations, and content contained within the application have not been reviewed, verified, approved, or endorsed by Yale Hospitality. Users should refer to Yale Hospitality’s official platforms for accurate and current menu, ingredient, nutritional, and allergen information. This application should not be relied upon for decisions concerning food allergies, dietary restrictions, or medical nutritional needs.";

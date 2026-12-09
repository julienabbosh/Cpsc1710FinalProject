import type { Food, Menu, SavedPlate } from "./domain";

export function featuredDessert(food: Food, meal: string) {
  const station = food.station.toLowerCase();
  if (/ice cream|cereal|beverage|breakfast|condiment/.test(station))
    return false;
  if (/lunch|dinner/.test(station) && !station.includes(meal)) return false;
  return (
    /dessert|pastry/.test(station) ||
    (!station &&
      /pudding|brownie|blondie|trifle|cookie|cake|cobbler|crisp|donut/i.test(
        food.name,
      ) &&
      !/ice cream|syrup|sprinkle|chocolate chips|oreo|tate.s/i.test(food.name))
  );
}

// Match the saved main against actual entries, not a remembered hall or a model guess.
export function availableFavorites(
  menu: Menu,
  saved: SavedPlate[],
  meal: "lunch" | "dinner",
) {
  const mains = new Map(
    saved
      .filter((s) => s.plate.meal === meal)
      .map((s) => [s.plate.items[0].food.id, s]),
  );
  return [...mains].flatMap(([foodId, saved]) => {
    const locations = menu.venues.flatMap((v) =>
      v.services
        .filter((s) =>
          v.kind === "residential"
            ? s.id === meal
            : meal === "lunch" &&
              !["salad-bar", "daily-offerings"].includes(s.id),
        )
        .filter((s) => s.foods.some((f) => f.id === foodId))
        .map((s) => ({
          hallId: v.id,
          serviceId: s.id,
          name: v.kind === "commons" ? s.name : v.name,
          food: s.foods.find((f) => f.id === foodId)!,
        })),
    );
    return locations.length
      ? [
          {
            savedId: saved.id,
            meal,
            name: saved.plate.items[0].food.name,
            foodId,
            locations,
          },
        ]
      : [];
  });
}

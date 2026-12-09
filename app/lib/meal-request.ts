import type { Food, Plate } from "./domain";
import places from "./locations.json";

export type MainRequest = "meat" | "chicken" | "beef" | "fish";
const desire =
  /\b(?:i want|we want|i would like|i'd like|i’d like|i feel like|i'm craving|i’m craving|craving|looking for)\s+(?:some\s+|a\s+)?(meat|chicken|beef|fish|vegetarian|vegan)\b/i;
export function mealRequest(message: string) {
  const choice = message.match(desire)?.[1]?.toLowerCase();
  const noMeat =
    /\b(?:no meat|without meat|don['’]t want meat|do not want meat)\b/i.test(
      message,
    );
  const plant = noMeat || /\b(?:vegan|vegetarian)\b/i.test(message);
  const main =
    choice && ["meat", "chicken", "beef", "fish"].includes(choice)
      ? (choice as MainRequest)
      : null;
  const conflict = !!main && plant;
  const diet = conflict
    ? null
    : main
      ? "meat"
      : /\bvegan\b/i.test(message)
        ? "vegan"
        : plant
          ? "vegetarian"
          : null;
  return { main, diet, conflict };
}

export function matchesMainRequest(
  food: Food | undefined,
  request: MainRequest | null,
) {
  if (!food) return false;
  if (!request) return true;
  if (
    food.labels.some((x) => /vegetarian|vegan/i.test(x)) ||
    /meatless|plant.based|gardein|seitan|tofu|tempeh|beyond|impossible/i.test(
      food.name,
    )
  )
    return false;
  const kinds = {
    meat: /\b(?:chicken|beef|steak|pork|turkey|lamb|bison|ham|bacon|duck|veal|sausage)\b/i,
    chicken: /\bchicken\b/i,
    beef: /\b(?:beef|steak)\b/i,
    fish: /\b(?:fish|salmon|tuna|flounder|cod|tilapia|haddock|trout)\b/i,
  };
  return kinds[request].test(food.name);
}

// Broaden recovery only for requests whose entire meaning is understood.
export function simpleFoodRequest(message: string) {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const names = places.landmarks
    .flatMap((p) => p.aliases)
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join("|");
  const location = new RegExp(
    `(?:\\b(?:i['’]?m|i am|we are|we['’]re|currently|starting)\\s+)?\\b(?:on|at|near|by|outside|from)\\s+(?:${names})\\b`,
    "ig",
  );
  const remaining = message
    .trim()
    .replace(location, " ")
    .replace(/[,.!?]/g, " ")
    .replace(/\band\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return /^(?:please )?(?:i want|we want|i would like|i['’]d like|i feel like|i['’]m craving|craving|looking for) (?:some |a )?(?:meat|chicken|beef|fish|vegetarian|vegan)(?: food| meal| plate)?(?: for (?:lunch|dinner))?(?: please)?$/i.test(
    remaining,
  );
}

export function requestedPlateMatches(plate: Plate, message: string) {
  const request = mealRequest(message);
  if (
    request.conflict ||
    !matchesMainRequest(plate.items[0]?.food, request.main)
  )
    return false;
  if (request.diet === "vegan")
    return plate.items.every((i) =>
      i.food.labels.some((x) => /vegan/i.test(x)),
    );
  if (request.diet === "vegetarian")
    return plate.items.every((i) =>
      i.food.labels.some((x) => /vegetarian|vegan/i.test(x)),
    );
  return true;
}

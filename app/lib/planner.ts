import snapshot from "./menu.json";
import {
  defaults,
  total,
  distanceKm,
  forMeal,
  targetFit,
  type Food,
  type Profile,
  type Plate,
  type Menu,
  type Point,
  type Nutrient,
} from "./domain";
export { defaults, total };
export type { Food, Profile, Plate } from "./domain";
export const menu = snapshot as Menu;
export function matchesDiet(f: Food, p: Profile) {
  if (
    p.diet === "vegetarian" &&
    !f.labels.some((x) => /vegetarian|vegan/i.test(x))
  )
    return false;
  if (p.diet === "vegan" && !f.labels.some((x) => /vegan/i.test(x)))
    return false;
  return true;
}
export function eligible(f: Food, p: Profile) {
  if (!matchesPreferences(f, p)) return false;
  return (
    f.nutritionUsable &&
    [f.calories, f.protein, f.carbs, f.fat].every(
      (n) => typeof n === "number" && Number.isFinite(n) && n >= 0,
    )
  );
}
export function matchesPreferences(f: Food, p: Profile) {
  if (!matchesDiet(f, p)) return false;
  const excluded = p.dislikes
    .toLowerCase()
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => (x.length > 4 && x.endsWith("s") ? x.slice(0, -1) : x));
  if (
    excluded.some((x) =>
      (f.name + " " + f.ingredients).toLowerCase().includes(x),
    )
  )
    return false;
  return true;
}
export function foodRole(f: Food) {
  const n = f.name.toLowerCase();
  if (/pizza/i.test(n + " " + f.station)) return "Pizza side";
  if (
    /jalape[nñ]o|serrano|habanero|chili pepper|chilli pepper|pickled ginger/.test(
      n,
    )
  )
    return "Extra";
  if (
    /dressing|mayonnaise|ketchup|syrup|sugar|salt|pepper ground|oil |vinegar|crouton|seasoning|tzatziki|tahini|sour cream|fresh lemon/.test(
      n,
    )
  )
    return "Extra";
  if (
    /cookie|cake|ice cream|brownie|juice|coffee|beverage|milk |water |soda|lemonade/.test(
      n,
    )
  )
    return "Extra";
  if (/sauce/.test(n) && !/chicken|beef|pasta|tofu|rigatoni|salmon/.test(n))
    return "Extra";
  if (
    /sandwich|wrap|burger|souvlaki|shawarma|chicken|beef|bison|steak|fish|flounder|salmon|tuna|dumpling|pork|turkey|tofu|tempeh|gardein|meatball|seitan|falafel|stroganoff|poke|peanut bowl|lentil|mujadara/.test(
      n,
    )
  )
    return "Main";
  if (/fettuccini|pasta with butter|plain pasta/.test(n)) return "Side";
  if (/pasta|penne|rigatoni|macaroni|maccheroni|ravioli/.test(n)) return "Main";
  if (
    f.calories! <= 300 &&
    /lettuce|spring mix|spinach|broccoli|cauliflower|green bean|carrot|cucumber|tomato|cabbage|zucchini|squash|pepper|greens|arugula|beet|bok choy|snow pea|brussels/.test(
      n,
    )
  )
    return "Vegetables";
  if (
    /rice|potato|quinoa|couscous|barley|bulgur|bread|roll|naan|pita|pierogi/.test(
      n,
    )
  )
    return "Side";
  return "Extra";
}
const focusRules: { key: Nutrient; pattern: RegExp; scale: number }[] = [
  { key: "protein", pattern: /protein/i, scale: 25 },
  { key: "vitaminC", pattern: /vitamin\s*c|vit\.?\s*c\b/i, scale: 30 },
  { key: "iron", pattern: /\biron\b/i, scale: 5 },
  { key: "vitaminD", pattern: /vitamin\s*d|vit\.?\s*d\b/i, scale: 5 },
  { key: "fiber", pattern: /fib(?:er|re)/i, scale: 5 },
  { key: "calcium", pattern: /calcium/i, scale: 200 },
  { key: "potassium", pattern: /potassium/i, scale: 500 },
  { key: "sodium", pattern: /sodium|salt/i, scale: 500 },
  { key: "saturatedFat", pattern: /saturated fat/i, scale: 5 },
  { key: "sugar", pattern: /sugar/i, scale: 10 },
];
export function nutritionInterests(text: string) {
  return focusRules
    .filter((r) => r.pattern.test(text))
    .map((r) => {
      const index = text.search(r.pattern),
        prefix = text.slice(Math.max(0, index - 60), index);
      const actions = [
        ...prefix.matchAll(
          /more|increase|maximi[sz]e|higher|less|lower|reduce|minimi[sz]e|decrease/gi,
        ),
      ];
      const last = actions.at(-1)?.[0] || "";
      const direction = /less|lower|reduce|minimi[sz]e|decrease/i.test(last)
        ? -1
        : last
          ? 1
          : /sodium|saturatedFat|sugar/.test(r.key)
            ? -1
            : 1;
      return { ...r, direction };
    });
}
function nutritionScore(f: Food, text: string) {
  return nutritionInterests(text).reduce(
    (s, r) =>
      s +
      (f.nutrition[r.key] === null
        ? 0
        : Math.min(3, (f.nutrition[r.key] || 0) / r.scale) * r.direction * 8),
    0,
  );
}
const cuisineWords: Record<string, RegExp> = {
  Asian:
    /miso|teriyaki|katsu|sushi|dumpling|orange tofu|orange chicken|stir|soy|thai|peanut|bulgogi|kimchi|ginger/,
  Mediterranean: /hummus|falafel|feta|greek|mediterranean|souvlaki/,
  Greek: /greek|souvlaki|tzatziki|feta/,
  "Middle Eastern": /shawarma|falafel|tahini|mujadara|hummus/,
  Italian: /pasta|penne|italian|marinara|rigatoni|ravioli|pesto/,
  French: /francaise|french|dijon/,
  American: /burger|sandwich|roast|steak/,
  "Southern / BBQ": /bbq|barbecue|smok|brisket/,
  Mexican: /taco|burrito|salsa|mexican|birria/,
  "Latin American": /cuban|empanada|chimichurri|arepa/,
  Caribbean: /jerk|plantain|caribbean/,
  Indian: /tikka|curry|masala|naan|dal/,
  Thai: /thai|pad |curry|peanut/,
  Vietnamese: /banh|vietnam|pho/,
  Chinese: /dumpling|orange tofu|orange chicken|chinese|stir|soy/,
  Japanese: /miso|teriyaki|japanese|katsu|sushi/,
  Korean: /bulgogi|korean|kimchi/,
  African: /chermoula|african|tagine|berbere/,
  "Comfort food": /stroganoff|macaroni|stew|grilled cheese/,
};
// Search practical quarter servings within one hall/service. Never invent sides
// for a composed Commons dish or use absent/unknown nutrition to hit a target.
function fitPortions(seed: Plate["items"], sides: Food[], p: Profile) {
  let best = seed,
    bestLoss = Infinity;
  const main = seed[0];
  const mainMax = main.food.calories! > 900 ? 1.5 : 2.5;
  const vegetables = seed.slice(1);
  for (let amount = 0.5; amount <= mainMax; amount += 0.25) {
    for (const vegScale of vegetables.length ? [0.5, 1, 1.5] : [1]) {
      const base = [
        { ...main, amount },
        ...vegetables.map((i) => ({ ...i, amount: i.amount * vegScale })),
      ];
      const baseCalories = base.reduce(
        (n, i) => n + i.food.calories! * i.amount,
        0,
      );
      const baseProtein = base.reduce(
        (n, i) => n + i.food.protein! * i.amount,
        0,
      );
      for (const side of [null, ...sides]) {
        for (
          let sideAmount = side ? 0.5 : 0;
          sideAmount <= (side ? 2 : 0);
          sideAmount += 0.25
        ) {
          const calories = baseCalories + (side?.calories || 0) * sideAmount;
          const protein = baseProtein + (side?.protein || 0) * sideAmount;
          if (calories < 180 || calories > 1800) continue;
          const fit = targetFit({ calories, protein }, p);
          const deficit = Math.max(0, p.protein - protein) / p.protein;
          const difference = Math.abs(calories - p.calories) / p.calories;
          const loss =
            (fit.meets ? 0 : 100) +
            difference * 10 +
            deficit * 15 +
            Math.abs(amount - 1) * 0.035 +
            Math.abs(vegScale - 1) * 0.02 +
            sideAmount * 0.005;
          if (loss < bestLoss) {
            bestLoss = loss;
            best = side
              ? [
                  ...base,
                  {
                    food: side,
                    amount: sideAmount,
                    role: "Side",
                    supplemental: false,
                  },
                ]
              : base;
          }
        }
      }
    }
  }
  return best;
}
export function buildPlates(
  p: Profile,
  meal: string,
  hall = "any",
  ratings: Record<string, number> = {},
  location: Point | null = null,
  favorites: string[] = [],
) {
  p = forMeal(p, meal);
  const result: Plate[] = [];
  for (const v of menu.venues) {
    if (hall !== "any" && v.id !== hall) continue;
    const services = v.services.filter((s) =>
      v.kind === "residential"
        ? s.id === meal
        : meal === "lunch" && !["salad-bar", "daily-offerings"].includes(s.id),
    );
    for (const service of services) {
      const base = service.foods.filter((f) => eligible(f, p)),
        salad =
          p.salad && v.kind === "residential"
            ? v.services
                .filter((s) => s.id === "salad-bar")
                .flatMap((s) => s.foods)
                .filter((f) => eligible(f, p))
            : [];
      const all = [...base, ...salad];
      const mains = base.filter(
        (f) =>
          foodRole(f) === "Main" && f.calories! >= 90 && f.calories! <= 1600,
      );
      for (const main of mains) {
        const mainAmount = main.calories! > 1000 ? 0.5 : 1;
        let items: Plate["items"] = [
          { food: main, amount: mainAmount, role: "Main", supplemental: false },
        ];
        const vegetables = all
          .filter((f) => foodRole(f) === "Vegetables" && f.id !== main.id)
          .sort(
            (a, b) =>
              nutritionScore(b, p.nutritionFocus) -
              nutritionScore(a, p.nutritionFocus) +
              (b.fiber || 0) -
              (a.fiber || 0),
          );
        const needed = /bowl|sandwich|wrap|burger/.test(main.name.toLowerCase())
          ? 1
          : 2;
        for (const f of vegetables) {
          if (items.filter((i) => i.role === "Vegetables").length >= needed)
            break;
          if (!items.some((i) => i.food.id === f.id))
            items.push({
              food: f,
              amount:
                /greens|lettuce|spring mix/i.test(f.name) &&
                (f.servingAmount || 0) > 3
                  ? 0.5
                  : 1,
              role: "Vegetables",
              supplemental: !base.includes(f),
            });
        }
        const sides = base.filter(
          (f) => foodRole(f) === "Side" && f.calories! <= 400,
        );
        items = fitPortions(items, v.kind === "residential" ? sides : [], p);
        const totals = total(items);
        if (totals.calories! > 1800 || totals.calories! < 180) continue;
        const text = items
          .map((x) => x.food.name)
          .join(" ")
          .toLowerCase();
        let score =
          100 -
          (Math.abs(totals.calories! - p.calories) / p.calories) * 160 -
          (Math.max(0, p.protein - totals.protein!) / p.protein) * 220;
        if (p.goal === "protein") score += Math.min(totals.protein!, 80) * 0.4;
        if (p.goal === "lighter")
          score -= Math.max(0, totals.calories! - p.calories * 0.9) / 25;
        if (p.goal === "plant")
          score +=
            items.filter((x) =>
              x.food.labels.some((l) => /vegan|vegetarian/i.test(l)),
            ).length * 4;
        score += items.reduce(
          (s, i) => s + nutritionScore(i.food, p.nutritionFocus) * i.amount,
          0,
        );
        if (
          p.diet === "meat" &&
          /chicken|beef|steak|fish|pork|turkey|salmon/.test(
            main.name.toLowerCase(),
          ) &&
          !/meatless/.test(main.name.toLowerCase())
        )
          score += 10;
        if (p.venue === "residential" && v.kind === "residential") score += 10;
        if (v.pod && p.pods?.includes(v.pod)) score += 12;
        if (p.venue === "commons" && service.id === "commons") score += 15;
        if (
          p.venue === "grab" &&
          [
            "ivy",
            "elm",
            "the-well",
            "all-day-offerings",
            "available-after-11am",
          ].includes(service.id)
        )
          score += 15;
        for (const c of p.cuisines) if (cuisineWords[c]?.test(text)) score += 6;
        const distance =
          location && v.lat !== null && v.lng !== null
            ? distanceKm(location, { lat: v.lat, lng: v.lng })
            : null;
        if (distance !== null) score -= Math.min(distance * 18, 60);
        if (favorites.includes(v.id)) score += 5;
        const id = [v.id, service.id, main.id].join(":");
        score += (ratings[id] || 0) * 12;
        result.push({
          targets: { calories: p.calories, protein: p.protein },
          id,
          hall: v.kind === "commons" ? service.name : v.name,
          hallId: v.id,
          serviceId: service.id,
          service: service.name,
          meal: meal === "lunch" ? "lunch" : "dinner",
          hours: service.hours,
          pod: v.pod,
          items,
          totals,
          score,
          notes: [
            ...(items.some((i) => i.supplemental)
              ? [
                  "Salad-bar items are listed separately; check they are available at this meal.",
                ]
              : []),
          ],
          distance,
          sourceDate: menu.date,
        });
      }
    }
  }
  return result.sort(
    (a, b) =>
      Number(targetFit(b.totals, p).meets) -
        Number(targetFit(a.totals, p).meets) || b.score - a.score,
  );
}
export function resolvePlate(input: {
  hallId: string;
  serviceId: string;
  meal: "lunch" | "dinner";
  items: { foodId: string; amount: number }[];
}): Plate {
  const venue = menu.venues.find((v) => v.id === input.hallId),
    service = venue?.services.find((s) => s.id === input.serviceId);
  if (!venue || !service || !input.items.length)
    throw Error("Unknown menu or plate.");
  if (
    venue.kind === "residential"
      ? service.id !== input.meal
      : input.meal !== "lunch"
  )
    throw Error("This service is not in that meal snapshot.");
  const extras =
    venue.kind === "residential"
      ? venue.services
          .filter((s) => ["salad-bar", "daily-offerings"].includes(s.id))
          .flatMap((s) => s.foods)
      : [];
  const items = input.items.map((i) => {
    const food = [...service.foods, ...extras].find((f) => f.id === i.foodId);
    if (!food) throw Error("This food is not on the selected menu.");
    return {
      food,
      amount: i.amount,
      role: foodRole(food),
      supplemental: !service.foods.some((f) => f.id === food.id),
    };
  });
  return {
    id: [venue.id, service.id, items[0].food.id].join(":"),
    hall: venue.kind === "commons" ? service.name : venue.name,
    hallId: venue.id,
    serviceId: service.id,
    service: service.name,
    meal: input.meal,
    hours: service.hours,
    pod: venue.pod,
    items,
    totals: total(items),
    score: 0,
    notes: [
      ...(items.some((i) => i.supplemental)
        ? ["Includes separately listed salad-bar or daily items."]
        : []),
      ...(items.some((i) => !i.food.nutritionUsable)
        ? [
            "Some published nutrition is incomplete or has a serving mismatch. A dash means the plate total cannot be calculated reliably.",
          ]
        : []),
    ],
    distance: null,
    sourceDate: menu.date,
  };
}

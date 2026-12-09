import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const encode = (s) =>
  "data:text/javascript;base64," + Buffer.from(s).toString("base64");
const compile = (s) =>
  ts.transpileModule(s, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    },
  }).outputText;
const domainUrl = encode(
  compile(
    fs.readFileSync(new URL("../lib/domain.ts", import.meta.url), "utf8"),
  ),
);
const domain = await import(domainUrl);
const snapshot = JSON.parse(
  fs.readFileSync(new URL("../lib/menu.json", import.meta.url), "utf8"),
);
const source = fs
  .readFileSync(new URL("../lib/planner.ts", import.meta.url), "utf8")
  .replace(
    /import snapshot from ["']\.\/menu\.json["'];/,
    `const snapshot=${JSON.stringify(snapshot)};`,
  )
  .replace(/from ["']\.\/domain["']/g, "from " + JSON.stringify(domainUrl));
const { buildPlates, eligible, resolvePlate, nutritionInterests, foodRole } =
  await import(encode(compile(source)));
const { defaults, total, distanceKm, plateInput } = domain;
async function loadModule(name) {
  const s = fs
    .readFileSync(new URL("../lib/" + name + ".ts", import.meta.url), "utf8")
    .replace(/from ["']\.\/domain["']/g, "from " + JSON.stringify(domainUrl));
  return import(encode(compile(s)));
}
assert.equal(defaults.calories, 800);
assert.equal(defaults.protein, 25);
let checked = 0;
for (const meal of ["lunch", "dinner"])
  for (const diet of ["flexible", "vegetarian", "vegan"]) {
    const p = { ...defaults, diet, dislikes: "mushrooms, olives" };
    const plates = buildPlates(p, meal);
    assert(plates.length > 0);
    for (const plate of plates) {
      const venue = snapshot.venues.find((v) => v.id === plate.hallId),
        service = venue.services.find((s) => s.id === plate.serviceId);
      assert(!/pizza/i.test(plate.items[0].food.name));
      assert.equal(foodRole(plate.items[0].food), "Main");
      if (meal === "dinner") assert.equal(venue.kind, "residential");
      if (venue.kind === "residential") assert.equal(service.id, meal);
      for (const item of plate.items) {
        assert(eligible(item.food, p));
        assert(
          !/mushroom|olive/i.test(item.food.name + " " + item.food.ingredients),
        );
        if (diet === "vegan")
          assert(item.food.labels.some((l) => /vegan/i.test(l)));
        if (diet === "vegetarian")
          assert(item.food.labels.some((l) => /vegetarian|vegan/i.test(l)));
        const foods = item.supplemental
          ? venue.services.find((s) => s.id === "salad-bar").foods
          : service.foods;
        assert(foods.some((f) => f.id === item.food.id));
      }
      for (const key of Object.keys(domain.nutrientInfo)) {
        const values = plate.items.map((i) => i.food.nutrition[key]);
        const factor = key === "calories" || key === "sodium" ? 1 : 10;
        const expected = values.some((x) => x === null)
          ? null
          : Math.round(
              plate.items.reduce(
                (sum, i) => sum + i.food.nutrition[key] * i.amount,
                0,
              ) * factor,
            ) / factor;
        assert.equal(plate.totals[key], expected);
      }
      assert.deepEqual(resolvePlate(plateInput(plate)).totals, plate.totals);
      checked++;
    }
  }
const plates = buildPlates(defaults, "dinner"),
  first = plates[0];
const enlarged = first.items.map((i, n) => ({
  ...i,
  amount: n ? i.amount : i.amount + 0.25,
}));
assert(total(enlarged).calories > first.totals.calories);
const unknown = [
  {
    ...first.items[0],
    food: {
      ...first.items[0].food,
      nutrition: { ...first.items[0].food.nutrition, iron: null },
    },
  },
];
assert.equal(total(unknown).iron, null);
assert.equal(
  eligible(
    { ...first.items[0].food, ingredients: "Mushroom powder" },
    { ...defaults, dislikes: "mushrooms" },
  ),
  false,
);
assert.throws(() =>
  resolvePlate({
    ...plateInput(first),
    items: [{ foodId: "fabricated-food", amount: 1 }],
  }),
);
assert.throws(() => resolvePlate({ ...plateInput(first), meal: "lunch" }));
assert.deepEqual(
  new Set(plates.map((p) => p.pod)),
  new Set(["blue", "purple", "orange"]),
);
assert.equal(snapshot.venues.filter((v) => v.lunchType === "greens").length, 5);
assert.equal(snapshot.venues.filter((v) => v.pizza).length, 5);
assert(
  buildPlates({ ...defaults, salad: false }, "dinner").every((p) =>
    p.items.every((i) => !i.supplemental),
  ),
);
const loc = {
  lat: 41.311222,
  lng: -72.928749,
  label: "Sterling Memorial Library",
};
const nearby = buildPlates(defaults, "dinner", "any", {}, loc);
assert(nearby.every((p) => Number.isFinite(p.distance)));
assert.equal(distanceKm(loc, loc), 0);
const wanted = nutritionInterests("More vitamin C and iron, less sodium.");
assert.deepEqual(
  wanted.map((x) => x.key),
  ["vitaminC", "iron", "sodium"],
);
assert.equal(wanted.find((x) => x.key === "sodium").direction, -1);
assert(plates.every((p) => p.items[0].food.nutrition.iron !== null));
const { menuCatalog, validReference, plateInCatalog, nutritionNumbersSupported } =
  await loadModule("chat-context");
const { featuredDessert, availableFavorites } = await loadModule("menu-view");
const split = domain.withMeal(defaults, "lunch", {
  ...domain.mealChoices(defaults, "lunch"),
  calories: 600,
  pods: ["orange"],
  venue: "commons",
});
assert.equal(domain.forMeal(split, "lunch").calories, 600);
assert.equal(domain.forMeal(split, "dinner").calories, 800);
assert.deepEqual(
  new Set(
    buildPlates({ ...defaults, pods: ["blue"] }, "dinner").map((p) => p.pod),
  ),
  new Set(["blue", "purple", "orange"]),
);
const commons = snapshot.venues.find((v) => v.id === "schwarzman-center");
const service = commons.services.find((s) => s.id === "commons");
const catalog = menuCatalog(snapshot, "lunch", commons.id, service.id);
assert.equal(catalog.services.length, 1);
assert.equal(catalog.services[0].foodKeys.length, service.foods.length);
for (const f of service.foods)
  assert(
    validReference(catalog, {
      hallId: commons.id,
      serviceId: service.id,
      foodId: f.id,
    }),
  );
assert(
  !validReference(catalog, {
    hallId: first.hallId,
    serviceId: "commons",
    foodId: service.foods[0].id,
  }),
);
const orange = service.foods.find((f) => f.name === "Orange Chicken");
assert.equal(orange.nutritionUsable, false);
const unknownPlate = resolvePlate({
  hallId: commons.id,
  serviceId: service.id,
  meal: "lunch",
  items: [{ foodId: orange.id, amount: 1 }],
});
assert.equal(unknownPlate.totals.calories, null);
assert(plateInCatalog(catalog, unknownPlate));
assert(!plateInCatalog(catalog, first));
assert(nutritionNumbersSupported('Orange Tofu has 900 kcal.', [{ value: 900 }]));
assert(!nutritionNumbersSupported('This has 123 kcal and 99g protein.', []));
assert(nutritionNumbersSupported('Menus for November 18, 2026.', []));
assert(
  Object.values(catalog.foods)
    .find((f) => f.id === orange.id)
    .nutrition.every((n) => n === null),
);
const daily = snapshot.venues[0].services.find(
  (s) => s.id === "daily-offerings",
);
assert(
  daily.foods
    .filter((f) => featuredDessert(f, "dinner"))
    .some((f) => /trifle/i.test(f.name)),
);
assert(
  !daily.foods
    .filter((f) => featuredDessert(f, "dinner"))
    .some((f) => /ice cream|chocolate syrup|blondie/i.test(f.name)),
);
assert(
  daily.foods
    .filter((f) => featuredDessert(f, "lunch"))
    .some((f) => /blondie/i.test(f.name)),
);
const favorites = availableFavorites(
  snapshot,
  [{ id: "saved-test", plate: first }],
  "dinner",
);
assert(
  favorites.length === 1 &&
    favorites[0].locations.some((l) => l.hallId === first.hallId),
);
assert.equal(
  availableFavorites(
    snapshot,
    [
      {
        id: "saved-test",
        plate: {
          ...first,
          items: [
            {
              ...first.items[0],
              food: { ...first.items[0].food, id: "not-available" },
            },
          ],
        },
      },
    ],
    "dinner",
  ).length,
  0,
);
console.log(
  "Passed Draft 3 regressions: independent meal preferences, soft pod ranking, all Commons dishes visible, unknown totals preserved, venue evidence, meal-specific desserts and saved-favorite availability.",
);
console.log(
  `Passed ${checked} plates: provenance, exclusions, no pizza mains, full nutrient arithmetic, unknown handling, saved-plate reconstruction, pod/lunch classifications, and location distances.`,
);

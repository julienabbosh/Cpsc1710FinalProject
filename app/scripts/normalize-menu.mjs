import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".."),
  old = path.join(root, "data/dinner-2026-11-18-20261118T191526Z"),
  extra = path.join(root, "data/snapshot-2026-11-18-extra");
const schools = JSON.parse(
  fs
    .readFileSync(path.join(old, "locations.json"), "utf8")
    .replace(/^\uFEFF/, ""),
);
const factPath = path.join(root, "research/venue-facts.json"),
  facts = fs.existsSync(factPath)
    ? JSON.parse(fs.readFileSync(factPath, "utf8"))
    : {};
const podGroups = {
  purple: ["branford", "davenport", "jonathan-edwards", "pierson", "saybrook"],
  orange: ["benjamin-franklin", "pauli-murray", "silliman", "timothy-dwight"],
  blue: ["berkeley", "ezra-stiles", "hopper", "morse", "trumbull"],
};
const greens = [
    "davenport",
    "jonathan-edwards",
    "pierson",
    "timothy-dwight",
    "trumbull",
  ],
  pizza = [
    "benjamin-franklin",
    "pauli-murray",
    "berkeley",
    "morse",
    "ezra-stiles",
  ];
const nutritionKeys = {
  calories: "calories",
  protein: "g_protein",
  carbs: "g_carbs",
  fat: "g_fat",
  fiber: "g_fiber",
  sodium: "mg_sodium",
  iron: "mg_iron",
  vitaminC: "mg_vitamin_c",
  vitaminD: "mcg_vitamin_d",
  calcium: "mg_calcium",
  potassium: "mg_potassium",
  vitaminA: "mcg_vitamin_a",
  saturatedFat: "g_saturated_fat",
  transFat: "g_trans_fat",
  cholesterol: "mg_cholesterol",
  sugar: "g_sugar",
  addedSugar: "g_added_sugar",
};
const venues = [];
let counts = { foods: 0, withIron: 0, withC: 0, withD: 0, unknown: 0 };
for (const school of schools) {
  const residential = school.active_menu_types.some((s) => s.slug === "dinner"),
    services = [],
    short = school.slug.replace(/-college$/, "");
  for (const s of school.active_menu_types) {
    const file = [old, extra]
      .map((d) => path.join(d, school.slug + "--" + s.slug + ".json"))
      .find((f) => fs.existsSync(f));
    if (!file) continue;
    const raw = JSON.parse(
        fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
      ),
      day = raw.days?.find((d) => d.date === "2026-11-18");
    const stationNames = Object.fromEntries(
      (day?.menu_items || [])
        .filter((i) => !i.food && i.text && i.station_id)
        .map((i) => [i.station_id, i.text]),
    );
    const foods = (day?.menu_items || [])
      .filter((i) => i.food)
      .map((i) => {
        const f = i.food,
          size = f.serving_size_info || {},
          mismatch =
            i.serving_size_amount != null &&
            Number(i.serving_size_amount) !== Number(size.serving_size_amount),
          rawNutrition = f.rounded_nutrition_info || {},
          usable = !!f.has_nutrition_info && !mismatch;
        const nutrition = Object.fromEntries(
          Object.entries(nutritionKeys).map(([key, source]) => [
            key,
            typeof rawNutrition[source] === "number" &&
            Number.isFinite(rawNutrition[source])
              ? rawNutrition[source]
              : null,
          ]),
        );
        if (
          nutrition.vitaminD === null &&
          typeof rawNutrition.mg_vitamin_d === "number"
        )
          nutrition.vitaminD = rawNutrition.mg_vitamin_d * 1000;
        const labels = (f.icons?.food_icons || [])
          .filter((x) => x.enabled)
          .map((x) => x.name);
        counts.foods++;
        if (nutrition.iron !== null) counts.withIron++;
        if (nutrition.vitaminC !== null) counts.withC++;
        if (nutrition.vitaminD !== null) counts.withD++;
        if (!usable) counts.unknown++;
        return {
          id: String(f.id),
          name: f.name,
          ingredients: f.ingredients || "",
          labels,
          station: stationNames[i.station_id] || "",
          portion:
            [size.serving_size_amount, size.serving_size_unit]
              .filter(Boolean)
              .join(" ") || "1 published serving",
          servingAmount: Number(size.serving_size_amount) || null,
          servingUnit: size.serving_size_unit || "",
          nutrition,
          rawNutrition,
          nutritionUsable: usable,
          nutritionNote: mismatch
            ? "The menu portion differs from this source label; excluded from calculated plates."
            : !f.has_nutrition_info
              ? "No published nutrition label for this item."
              : "",
          sourceImage: f.image_url || null,
          ...Object.fromEntries(
            ["calories", "protein", "carbs", "fat", "fiber", "sodium"].map(
              (k) => [k, usable ? nutrition[k] : null],
            ),
          ),
        };
      });
    const hours = school.operating_days_by_menu_type?.find(
      (x) => x.menu_type_id === s.id,
    );
    services.push({
      id: s.slug,
      name: s.name,
      hours: hours?.wed_enabled
        ? `${hours.wed_start.slice(0, 5)}–${hours.wed_end.slice(0, 5)}`
        : null,
      sourceUrl: `https://yalehospitality.nutrislice.com/menu/${school.slug}/${s.slug}/2026-11-18`,
      foods,
    });
  }
  const fact = Array.isArray(facts.venues)
    ? facts.venues.find((v) => v.id === school.slug)
    : facts[school.slug];
  venues.push({
    id: school.slug,
    name: school.name.replace(" College", ""),
    kind: residential
      ? "residential"
      : school.slug === "schwarzman-center"
        ? "commons"
        : "other",
    address: fact?.address || school.address,
    lat: fact?.lat ?? school.geolocation?.latitude ?? null,
    lng: fact?.lng ?? school.geolocation?.longitude ?? null,
    pod:
      Object.entries(podGroups).find(([, ids]) => ids.includes(short))?.[0] ||
      null,
    lunchType: residential
      ? greens.includes(short)
        ? "greens"
        : "standard"
      : "venue",
    pizza: pizza.includes(short),
    locationNote:
      fact?.locationNote || "Building location; entrances may differ.",
    services,
  });
}
fs.writeFileSync(
  "lib/menu.json",
  JSON.stringify({
    date: "2026-11-18",
    label: "Wednesday, November 18, 2026",
    source: "Yale Hospitality / Nutrislice",
    venues,
  }),
);
console.log(JSON.stringify({ venues: venues.length, ...counts }));

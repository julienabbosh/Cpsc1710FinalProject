export const cuisineOptions = [
  "Mediterranean",
  "Greek",
  "Middle Eastern",
  "Italian",
  "French",
  "American",
  "Southern / BBQ",
  "Mexican",
  "Latin American",
  "Caribbean",
  "Indian",
  "Thai",
  "Vietnamese",
  "Asian",
  "Chinese",
  "Japanese",
  "Korean",
  "African",
  "Comfort food",
] as const;
export const nutrientInfo = {
  calories: { label: "Calories", unit: "kcal" },
  protein: { label: "Protein", unit: "g" },
  carbs: { label: "Carbohydrate", unit: "g" },
  fat: { label: "Total fat", unit: "g" },
  fiber: { label: "Fiber", unit: "g" },
  sodium: { label: "Sodium", unit: "mg" },
  iron: { label: "Iron", unit: "mg" },
  vitaminC: { label: "Vitamin C", unit: "mg" },
  vitaminD: { label: "Vitamin D", unit: "µg" },
  calcium: { label: "Calcium", unit: "mg" },
  potassium: { label: "Potassium", unit: "mg" },
  vitaminA: { label: "Vitamin A", unit: "µg" },
  saturatedFat: { label: "Saturated fat", unit: "g" },
  transFat: { label: "Trans fat", unit: "g" },
  cholesterol: { label: "Cholesterol", unit: "mg" },
  sugar: { label: "Total sugars", unit: "g" },
  addedSugar: { label: "Added sugars", unit: "g" },
} as const;
export type Nutrient = keyof typeof nutrientInfo;
export type Nutrients = Record<Nutrient, number | null>;
export type Food = {
  id: string;
  name: string;
  ingredients: string;
  labels: string[];
  portion: string;
  servingAmount: number | null;
  servingUnit: string;
  station: string;
  nutrition: Nutrients;
  rawNutrition: Record<string, number | null>;
  nutritionUsable: boolean;
  nutritionNote: string;
  sourceImage: string | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  sodium: number | null;
};
export type MealPreferences = {
  diet: string;
  goal: string;
  cuisines: string[];
  venue: string;
  dislikes: string;
  calories: number;
  protein: number;
  nutritionFocus: string;
  salad: boolean;
  pods: string[];
};
export type Profile = MealPreferences & {
  consent: boolean;
  meals?: { lunch: MealPreferences; dinner: MealPreferences };
};
export const defaults: Profile = {
  diet: "flexible",
  goal: "balanced",
  cuisines: [],
  venue: "any",
  dislikes: "",
  calories: 800,
  protein: 25,
  nutritionFocus: "",
  salad: true,
  pods: [],
  consent: false,
};
export function forMeal(profile: Profile, meal: string): Profile {
  return {
    ...profile,
    ...profile.meals?.[meal === "lunch" ? "lunch" : "dinner"],
    consent: profile.consent,
  };
}
export function mealChoices(profile: Profile, meal: string): MealPreferences {
  const { consent, meals, ...choices } = forMeal(profile, meal);
  return { ...choices, pods: choices.pods || [] };
}
export function withMeal(
  profile: Profile,
  meal: "lunch" | "dinner",
  choices: MealPreferences,
): Profile {
  return {
    ...profile,
    meals: {
      lunch: mealChoices(profile, "lunch"),
      dinner: mealChoices(profile, "dinner"),
      [meal]: choices,
    },
  };
}
export const podColleges: Record<string, string> = {
  blue: "Berkeley, Ezra Stiles, Hopper, Morse, Trumbull",
  purple: "Branford, Davenport, Jonathan Edwards, Pierson, Saybrook",
  orange: "Benjamin Franklin, Pauli Murray, Silliman, Timothy Dwight",
};
export type Point = { lat: number; lng: number; label: string };
export type Service = {
  id: string;
  name: string;
  hours: string | null;
  foods: Food[];
  sourceUrl: string;
};
export type Venue = {
  id: string;
  name: string;
  kind: string;
  address: string;
  lat: number | null;
  lng: number | null;
  pod: string | null;
  lunchType: string;
  pizza: boolean;
  locationNote?: string;
  services: Service[];
};
export type Menu = {
  date: string;
  label: string;
  source: string;
  venues: Venue[];
};
export type PlateItem = {
  food: Food;
  amount: number;
  role: string;
  supplemental: boolean;
};
export type Plate = {
  targets?: { calories: number; protein: number };
  id: string;
  hall: string;
  hallId: string;
  serviceId: string;
  service: string;
  meal: "lunch" | "dinner";
  hours: string | null;
  pod: string | null;
  items: PlateItem[];
  totals: Nutrients;
  score: number;
  notes: string[];
  distance: number | null;
  sourceDate: string;
};
export type SavedPlate = {
  id: string;
  plate: Plate;
  createdAt: string;
  updatedAt: string;
};
export function targetFit(
  totals: Pick<Nutrients, "calories" | "protein">,
  targets: { calories: number; protein: number },
) {
  const lower = targets.calories * 0.9,
    upper = targets.calories * 1.1;
  const known = totals.calories !== null && totals.protein !== null;
  const calorieMatch =
    totals.calories !== null &&
    totals.calories >= lower - 0.01 &&
    totals.calories <= upper + 0.01;
  const proteinMatch =
    totals.protein !== null && totals.protein >= targets.protein - 0.01;
  return {
    lower,
    upper,
    known,
    calorieMatch,
    proteinMatch,
    meets: calorieMatch && proteinMatch,
  };
}
export type MealLog = {
  id: string;
  plate: Plate;
  eatenOn: string;
  meal: "lunch" | "dinner";
  createdAt: string;
};
export type Library = {
  saved: SavedPlate[];
  favorites: string[];
  history: MealLog[];
};
export function total(items: PlateItem[]): Nutrients {
  return Object.fromEntries(
    Object.keys(nutrientInfo).map((k) => {
      const key = k as Nutrient;
      if (
        !items.length ||
        items.some(
          (i) => i.food.nutrition[key] === null || !i.food.nutritionUsable,
        )
      )
        return [key, null];
      const n = items.reduce(
        (sum, i) => sum + (i.food.nutrition[key] || 0) * i.amount,
        0,
      );
      return [
        key,
        Math.round(n * (key === "calories" || key === "sodium" ? 1 : 10)) /
          (key === "calories" || key === "sodium" ? 1 : 10),
      ];
    }),
  ) as Nutrients;
}
export function displayNumber(n: number | null, decimals = 0) {
  return n === null
    ? "—"
    : n.toLocaleString(undefined, { maximumFractionDigits: decimals });
}
export function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function plateInput(p: Plate) {
  return {
    hallId: p.hallId,
    serviceId: p.serviceId,
    meal: p.meal,
    items: p.items.map((i) => ({ foodId: i.food.id, amount: i.amount })),
  };
}
export function samePlate(a: Plate, b: Plate) {
  return (
    a.hallId === b.hallId &&
    a.serviceId === b.serviceId &&
    JSON.stringify(a.items.map((i) => [i.food.id, i.amount])) ===
      JSON.stringify(b.items.map((i) => [i.food.id, i.amount]))
  );
}
export function distanceKm(a: Point, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180,
    dlat = (b.lat - a.lat) * rad,
    dlon = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dlon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
export function distanceLabel(km: number | null) {
  return km === null
    ? ""
    : km < 1
      ? `${Math.round((km * 1000) / 10) * 10} m away`
      : `${km.toFixed(1)} km away`;
}

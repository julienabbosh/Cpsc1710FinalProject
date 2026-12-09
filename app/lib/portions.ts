import type { Food } from "./domain";
// Friendly estimates describe the published portion. They do not replace its
// nutrition basis or claim that individual pieces have an exact weight.
export function portionEstimate(f: Food, amount = 1): string {
  const n = f.name.toLowerCase(),
    oz = f.servingUnit.toLowerCase() === "oz" ? f.servingAmount || 0 : 0;
  const fmt = (n: number) => Number(n.toFixed(1)).toString();
  const count = (n: number, singular: string, plural = singular + "s") =>
    `About ${fmt(n * amount)} ${n * amount === 1 ? singular : plural}`;
  if (!f.nutritionUsable && /mismatch|differs|conflict/i.test(f.nutritionNote))
    return `${fmt(amount)} published ${amount === 1 ? "portion" : "portions"} · serving size needs confirmation`;
  if (/pizza/.test(n))
    return count(
      oz ? Math.max(0.5, Math.round((oz / 3.5) * 2) / 2) : 1,
      "slice",
    );
  if (/flank steak/.test(n))
    return count(
      oz ? Math.max(1, Math.round(oz / 0.8)) : 5,
      "slice of steak",
      "slices of steak",
    );
  if (/sandwich|wrap|burger|pita sandwich|monte cristo/.test(n)) {
    const unit = /wrap/.test(n)
      ? "wrap"
      : /burger/.test(n)
        ? "burger"
        : "sandwich";
    return count(1, unit, unit === "sandwich" ? "sandwiches" : unit + "s");
  }
  if (/thigh/.test(n))
    return count(oz ? Math.max(1, Math.round(oz / 3.5)) : 1, "chicken thigh");
  if (/meatball/.test(n))
    return count(oz ? Math.max(2, Math.round(oz / 1.5)) : 4, "meatball");
  if (/falafel/.test(n))
    return count(oz ? Math.max(2, Math.round(oz / 1.2)) : 3, "falafel piece");
  if (/dumpling|pierogi|ravioli/.test(n))
    return count(oz ? Math.max(2, Math.round(oz / 1)) : 4, "piece");
  if (/hard.boiled egg/.test(n))
    return count(oz ? Math.max(1, Math.round(oz / 1.8)) : 1, "egg");
  if (
    /salmon|flounder|fish fillet/.test(n) &&
    !/bowl|sandwich|wrap|flatbread/.test(n)
  )
    return count(1, "fillet");
  if (
    /rice|quinoa|couscous|bulgur|barley|potato|pasta|penne|fettuccini|rigatoni|macaroni/.test(
      n,
    ) &&
    !/bowl|wrap/.test(n)
  )
    return count(
      oz ? Math.max(0.5, Math.round((oz / 3) * 2) / 2) : 1,
      "large serving spoon",
      "large serving spoons",
    );
  if (/soup|stew|stroganoff/.test(n))
    return count(oz ? Math.max(0.5, Math.round((oz / 4) * 2) / 2) : 1, "ladle");
  if (/bowl|poke/.test(n)) return count(1, "bowl");
  if (/greens|lettuce|spring mix/.test(n))
    return count(
      oz ? Math.max(1, Math.round(oz / 1.5)) : 2,
      "handful",
      "handfuls",
    );
  if (/chicken|steak|beef|pork|turkey|tofu|seitan/.test(n))
    return count(
      oz ? Math.max(0.5, Math.round((oz / 4) * 2) / 2) : 1,
      "palm-size portion",
    );
  if (
    /carrot|broccoli|bean|spinach|cabbage|cauliflower|pea|squash|mushroom/.test(
      n,
    )
  )
    return count(
      oz ? Math.max(0.5, Math.round((oz / 3) * 2) / 2) : 1,
      "large serving spoon",
      "large serving spoons",
    );
  if (f.servingUnit && !/oz|g|gram/i.test(f.servingUnit))
    return `${fmt((f.servingAmount || 1) * amount)} ${f.servingUnit}`;
  return count(1, "serving");
}

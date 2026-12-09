import fs from "node:fs";
import { load } from "./load-test-module.mjs";
const { buildPlates } = await load("planner");
const { defaults } = await load("domain");
const cases = [];
for (const meal of ["lunch", "dinner"])
  for (const calories of [400, 600, 800, 1000, 1200])
    for (const protein of [25, 60, 100]) {
      const p = { ...defaults, calories, protein };
      const all = buildPlates(p, meal);
      const top = all[0];
      cases.push({
        meal,
        calories,
        protein,
        actualCalories: top?.totals.calories,
        actualProtein: top?.totals.protein,
        main: top?.items[0].food.name,
        hall: top?.hall,
        meets:
          !!top &&
          Math.abs(top.totals.calories - calories) <= calories * 0.1 &&
          top.totals.protein >= protein,
      });
    }
const report = {
  cases,
  met: cases.filter((c) => c.meets).length,
  total: cases.length,
};
fs.writeFileSync(
  "outputs/draft-5-preferences-" + (process.argv[2] || "after") + ".json",
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report));

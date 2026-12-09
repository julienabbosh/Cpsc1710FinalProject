import assert from "node:assert/strict";
import { load } from "./load-test-module.mjs";
const { buildPlates, resolvePlate, defaults, menu } = await load("planner");
const { targetFit } = await load("domain");
assert(menu.label.includes("FICTIONAL"));
for (const meal of ["lunch", "dinner"]) {
  for (const diet of ["flexible", "vegan"]) {
    const plates = buildPlates({...defaults, diet}, meal, "any", {}, null);
    assert(plates.length, `${meal}/${diet} must produce plates`);
    assert(targetFit(plates[0].totals, defaults).meets, "800 kcal / 25 g target");
    for (const p of plates) {
      const rebuilt = resolvePlate({hallId:p.hallId, serviceId:p.serviceId, meal, items:p.items.map(i => ({foodId:i.food.id, amount:i.amount}))});
      assert.deepEqual(rebuilt.totals, p.totals);
      if (diet === "vegan") assert(p.items.every(i => i.food.labels.includes("Vegan")));
    }
  }
}
assert.throws(() => resolvePlate({hallId:"example-college", serviceId:"dinner", meal:"dinner", items:[{foodId:"invented-unlisted-food", amount:1}]}));
console.log("Public fixture: lunch/dinner targets, vegan exclusions, plate arithmetic and unknown-food rejection passed.");

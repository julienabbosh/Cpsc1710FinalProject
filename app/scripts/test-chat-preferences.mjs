import assert from "node:assert/strict";
import fs from "node:fs";
const base = "http://127.0.0.1:5173";
async function call(action, body) {
  const r = await fetch(base + "/api/" + action, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: "__sites_local_auth=1",
      Origin: base,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(
    r.status,
    200,
    action + ": " + JSON.stringify(data).slice(0, 300),
  );
  return data;
}
const original = (await call("bootstrap")).profile,
  results = [];
const baseChoices = {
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
};
try {
  for (const test of [
    { meal: "lunch", calories: 600, protein: 60 },
    { meal: "dinner", calories: 1000, protein: 60 },
    { meal: "dinner", calories: 800, protein: 25, diet: "vegetarian" },
    {
      meal: "dinner",
      calories: 800,
      protein: 25,
      dislikes: "chicken",
      cuisines: ["Greek"],
    },
  ]) {
    const profile = {
      ...baseChoices,
      consent: true,
      meals: {
        lunch: { ...baseChoices, calories: 600, protein: 60 },
        dinner: { ...baseChoices, calories: 1000, protein: 60 },
      },
    };
    profile.meals[test.meal] = { ...baseChoices, ...test };
    await call("profile", profile);
    const start = Date.now();
    const d = await call("chat", {
      message:
        "Recommend a " +
        test.meal +
        " plate that meets my saved calorie and protein targets. Briefly explain your choice.",
      meal: test.meal,
      hall: "any",
      history: [],
      exclude: [],
    });
    assert(d.plate, "Missing recommended plate");
    assert(
      Math.abs(d.plate.totals.calories - test.calories) <= test.calories * 0.1,
      "Calorie target missed",
    );
    assert(d.plate.totals.protein >= test.protein, "Protein target missed");
    assert.equal(d.plate.targets.calories, test.calories);
    assert.equal(d.plate.targets.protein, test.protein);
    if (test.diet === "vegetarian")
      assert(
        d.plate.items.every((i) =>
          i.food.labels.some((x) => /vegan|vegetarian/i.test(x)),
        ),
      );
    if (test.dislikes)
      assert(
        d.plate.items.every(
          (i) => !/chicken/i.test(i.food.name + " " + i.food.ingredients),
        ),
      );
    const row = {
      ...test,
      actualCalories: d.plate.totals.calories,
      actualProtein: d.plate.totals.protein,
      main: d.plate.items[0].food.name,
      hall: d.plate.hall,
      reply: d.reply,
      elapsedMs: Date.now() - start,
    };
    results.push(row);
    console.log(JSON.stringify(row));
  }
} finally {
  await call("profile", original);
  fs.writeFileSync(
    "outputs/draft-5-live-chat-preferences.json",
    JSON.stringify({ testedAt: new Date().toISOString(), results }, null, 2),
  );
}
console.log(
  "Passed live model preference grounding: independent lunch/dinner calorie and protein targets, vegetarian labels and dislikes.",
);

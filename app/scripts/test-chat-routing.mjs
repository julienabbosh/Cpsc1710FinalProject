import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const cache = new Map();
function moduleUrl(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  let source = fs.readFileSync(file, "utf8");
  source = source.replace(/from ["'](\.\/?[^"']+)["']/g, (_, dep) => {
    const target = path.resolve(path.dirname(file), dep);
    const url = dep.endsWith(".json")
      ? "data:text/javascript;base64," +
        Buffer.from(
          "export default " + fs.readFileSync(target, "utf8"),
        ).toString("base64")
      : moduleUrl(target + ".ts");
    return "from " + JSON.stringify(url);
  });
  const code = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    },
  }).outputText;
  const url =
    "data:text/javascript;base64," + Buffer.from(code).toString("base64");
  cache.set(file, url);
  return url;
}
const { routeChat, menuAnswer } = await import(
  moduleUrl("lib/chat-routing.ts")
);
const { mealVenues, stationFoods, commonsStations } = await import(
  moduleUrl("lib/dining.ts")
);
const { portionEstimate } = await import(moduleUrl("lib/portions.ts"));
const menu = JSON.parse(fs.readFileSync("lib/menu.json"));
const context = {
  hall: "schwarzman-center",
  meal: "dinner",
  location: null,
  history: [],
};
const cases = [
  ["Show me the menu at Saybrook", "saybrook-college", "dinner"],
  ["What is Saybrook serving for lunch?", "saybrook-college", "lunch"],
  ["List the dinner menu at JE", "jonathan-edwards-college", "dinner"],
  ["What’s on the menu at TD?", "timothy-dwight-college", "dinner"],
  [
    "What options are available at Commons for lunch?",
    "schwarzman-center",
    "lunch",
  ],
  ["Show me the menu at West Campus", "west-campus", "dinner"],
];
for (const [message, hall, meal] of cases) {
  const r = routeChat(menu, { ...context, message });
  assert.equal(r.hall, hall, message);
  assert.equal(r.meal, meal);
  assert(r.menuRequest, message);
  const a = menuAnswer(menu, r, message);
  assert(a.reply.length > 30);
}
const say = routeChat(menu, {
  ...context,
  message: "List the Saybrook dinner menu",
});
const answer = menuAnswer(menu, say, "List the Saybrook dinner menu");
for (const f of menu.venues
  .find((v) => v.id === "saybrook-college")
  .services.find((s) => s.id === "dinner").foods)
  assert(answer.reply.includes(f.name), "Missing Saybrook dish: " + f.name);
assert(answer.menuLinks.some((l) => l.hallId === "saybrook-college"));
const lunch = routeChat(menu, {
  ...context,
  message: "List the Commons lunch menu",
});
const commons = menu.venues
  .find((v) => v.id === "schwarzman-center")
  .services.find((s) => s.id === "commons");
const ca = menuAnswer(menu, lunch, "List the Commons lunch menu");
for (const f of commons.foods)
  assert(ca.reply.includes(f.name), "Missing Commons dish " + f.name);
assert(
  !ca.reply.includes("IVY Hot Chicken Sandwich"),
  "Commons must not mix in Ivy",
);
const two = routeChat(menu, {
  ...context,
  message: "Show the Saybrook and Berkeley dinner menus",
});
assert.equal(two.hallIds.length, 2);
assert(menuAnswer(menu, two, "").reply.includes("Berkeley"));
const follow = routeChat(menu, {
  ...context,
  message: "What about Saybrook?",
  history: [{ role: "user", content: "Show the Commons lunch menu" }],
});
assert(follow.menuRequest);
const crossMeal=routeChat(menu,{...context,meal:'lunch',message:'What about JE?',history:[{role:'user',content:'Show the Saybrook dinner menu'}]});
assert.equal(crossMeal.meal,'dinner');
const lotus=routeChat(menu,{...context,meal:'lunch',hall:'saybrook-college',message:'What options are available at LOTUS?'});
assert.equal(lotus.hall,'schwarzman-center');assert.equal(lotus.outlet,'commons');
const lotusAnswer=menuAnswer(menu,lotus,'What options are available at LOTUS?').reply;
assert(lotusAnswer.includes('Orange Chicken'));assert(!lotusAnswer.includes('Rotisserie Chicken'));
const salad=routeChat(menu,{...context,message:'Show the Saybrook salad bar menu'});
const saladAnswer=menuAnswer(menu,salad,'Show the Saybrook salad bar menu').reply;
assert(saladAnswer.includes('Salad Bar Greens'));assert(!saladAnswer.includes('Chermoula Salmon'));
const loc = routeChat(menu, {
  ...context,
  message: "I’m near Sterling. Where should I eat?",
});
assert.equal(loc.location.label, "Sterling Memorial Library");
assert.equal(loc.hall, "any");
assert(
  !routeChat(menu, {
    ...context,
    message: "Recommend a high protein dinner at Saybrook",
  }).menuRequest,
);
assert.equal(mealVenues(menu, "dinner").length, 14);
assert(mealVenues(menu, "dinner").every((v) => v.kind === "residential"));
assert(mealVenues(menu, "lunch").some((v) => v.id === "schwarzman-center"));
for (const s of commonsStations.filter((s) => s !== "VEGAN"))
  assert(stationFoods(commons.foods, s).length, s);
assert(
  stationFoods(commons.foods, "VEGAN").every(
    (f) => f.labels.some((l) => /^vegan$/i.test(l)) || /vegan/i.test(f.name),
  ),
);
const steak = menu.venues
  .flatMap((v) => v.services.flatMap((s) => s.foods))
  .find((f) => /flank steak/i.test(f.name));
assert(steak);
assert(/slices of steak/.test(portionEstimate(steak)));
assert(!/palm/.test(portionEstimate(steak)));
console.log(
  "Passed chat routing regressions: selected-hall independence, complete Saybrook/Commons answers, two-hall queries, follow-up, landmarks, dinner venues, stations and steak portions.",
);

const uncertainServing=menu.venues.find(v=>v.id==="schwarzman-center").services.find(s=>s.id==="commons").foods.find(f=>f.id==="2307949");
assert(portionEstimate(uncertainServing).includes("serving size needs confirmation"));
assert(!portionEstimate(uncertainServing).includes("palm"));

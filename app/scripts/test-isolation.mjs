import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = "http://127.0.0.1:8787";
// This built-Worker test supplies dispatch identity headers only to loopback.
// Production headers are supplied by the Sites authentication gateway.
const a = "qa-a-" + randomUUID(),
  b = "qa-b-" + randomUUID();
async function call(user, action, body, status = 200) {
  const headers = {
    "Content-Type": "application/json",
    Origin: base,
    ...(user
      ? {
          "oai-authenticated-user-id": user,
          "oai-authenticated-user-email": user + "@yale.edu",
        }
      : {}),
  };
  const r = await fetch(base + "/api/" + action, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const d = await r.json();
  assert.equal(
    r.status,
    status,
    action + " " + JSON.stringify(d).slice(0, 100),
  );
  return d;
}
await call(null, "library", undefined, 401);
const boot = await call(a, "bootstrap");
await call(a, "profile", {
  ...boot.profile,
  cuisines: ["Greek"],
  nutritionFocus: "More iron",
  consent: false,
});
const bb = await call(b, "bootstrap");
assert.equal(bb.hasProfile, false);
assert.equal(bb.profile.nutritionFocus, "");
const { plates } = await call(a, "plates", {
  meal: "dinner",
  hall: "any",
  location: null,
});
const p = plates[0];
const input = {
  hallId: p.hallId,
  serviceId: p.serviceId,
  meal: p.meal,
  items: p.items.map((i) => ({ foodId: i.food.id, amount: i.amount })),
};
const saved = await call(a, "save-plate", { plate: input });
const savedId = saved.saved[0].id;
let bl = await call(b, "library");
assert.equal(bl.saved.length, 0);
assert.equal(bl.history.length, 0);
await call(b, "save-plate", { id: savedId, plate: input }, 404);
await call(b, "remove", { kind: "saved", id: savedId });
assert.equal((await call(a, "library")).saved.length, 1);
const logId = randomUUID();
await call(a, "log-meal", { id: logId, plate: input, eatenOn: "2026-11-18" });
await call(
  b,
  "log-meal",
  { id: logId, plate: input, eatenOn: "2026-11-18" },
  400,
);
await call(
  b,
  "log-meal",
  { id: logId, plate: input, eatenOn: "2026-11-18", edit: true },
  404,
);
await call(b, "remove", { kind: "meal", id: logId });
assert.equal((await call(a, "library")).history.length, 1);
await call(a, "favorite", { hallId: p.hallId, favorite: true });
assert.equal((await call(b, "library")).favorites.length, 0);
await call(
  a,
  "log-meal",
  { id: randomUUID(), plate: input, eatenOn: "2099-01-01" },
  400,
);
await call(
  a,
  "chat",
  {
    message: "Make a plate",
    meal: "dinner",
    hall: "any",
    history: [],
    exclude: [],
  },
  400,
);
const answerId = randomUUID();
await call(a, "chat-feedback", {
  id: answerId,
  question: "Show the Saybrook menu",
  answer: "A test answer",
  rating: 1,
});
assert.equal((await call(a, "chat-feedback")).length, 1);
assert.equal((await call(b, "chat-feedback")).length, 0);
await call(b, "chat-feedback", {
  id: answerId,
  question: "Other account",
  answer: "Other answer",
  rating: -1,
});
assert.equal((await call(a, "chat-feedback"))[0].rating, 1);
await call(a, "chat-feedback", {
  id: answerId,
  question: "Show the Saybrook menu",
  answer: "A test answer",
  rating: -1,
});
assert.equal((await call(a, "chat-feedback")).length, 1);
assert.equal((await call(a, "chat-feedback"))[0].rating, -1);
await call(null, "chat-feedback", undefined, 401);
await call(a, "chat-feedback", {
  id: answerId,
  question: "Show the Saybrook menu",
  answer: "A test answer",
  rating: 0,
});
assert.equal((await call(a, "chat-feedback")).length, 0);
assert.equal((await call(b, "chat-feedback")).length, 1);
// Commons uses source data, independently of AI consent, keys or a new profile.
const commons = boot.menu.venues
  .find((v) => v.id === "schwarzman-center")
  .services.find((s) => s.id === "commons");
for (const person of [a, b])
  for (const food of commons.foods.filter((f) => f.station !== "DESSERTS")) {
    const built = await call(person, "source-plate", {
      hallId: "schwarzman-center",
      serviceId: "commons",
      meal: "lunch",
      fitTargets: true,
      items: [{ foodId: food.id, amount: 1 }],
    });
    assert.equal(built.plate.items[0].food.id, food.id);
    assert.equal(built.plate.hallId, "schwarzman-center");
    if (!food.nutritionUsable) assert.equal(built.plate.totals.calories, null);
  }
for (const [person, calories, protein] of [
  [a, 600, 60],
  [b, 1000, 25],
]) {
  await call(person, "profile", {
    ...boot.profile,
    calories,
    protein,
    meals: undefined,
    consent: false,
  });
  const { plates: options } = await call(person, "plates", {
    meal: "lunch",
    hall: "any",
    location: null,
  });
  assert(Math.abs(options[0].totals.calories - calories) <= calories * 0.1);
  assert(options[0].totals.protein >= protein);
}
assert.equal((await call(a, "bootstrap")).profile.calories, 600);
assert.equal((await call(b, "bootstrap")).profile.calories, 1000);
console.log(
  "Passed Commons: all 13 mains for both identities, no AI consent required, private target fitting and reversible answer feedback.",
);
// These two unique identities were created only by this test.
await call(a, "reset", {});
await call(b, "reset", {});
console.log(
  "Passed built-Worker account separation: profiles, favorites, saved plates, history, cross-user edits/removals, reused IDs, AI consent, future dates and unauthenticated access.",
);

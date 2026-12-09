import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = "http://127.0.0.1:5173",
  headers = {
    "Content-Type": "application/json",
    Cookie: "__sites_local_auth=1",
    Origin: base,
  };
async function call(action, body, status = 200) {
  const r = await fetch(base + "/api/" + action, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const d = await r.json();
  assert.equal(
    r.status,
    status,
    action + ": " + JSON.stringify(d).slice(0, 120),
  );
  return d;
}
for (const action of ["bootstrap", "library"]) {
  const r = await fetch(base + "/api/" + action);
  assert.equal(r.status, 401);
}
const before = await call("library"),
  { plates } = await call("plates", {
    meal: "dinner",
    hall: "any",
    location: null,
  });
const plate = plates[0];
assert(plate);
const input = (p) => ({
  hallId: p.hallId,
  serviceId: p.serviceId,
  meal: p.meal,
  items: p.items.map((i) => ({ foodId: i.food.id, amount: i.amount })),
});
const initial = await call("save-plate", { plate: input(plate) });
const saved = initial.saved.find(
  (s) => !before.saved.some((b) => b.id === s.id),
);
assert(saved);
assert.equal(
  initial.history.length,
  before.history.length,
  "Saving must not log consumption",
);
const edited = input(plate);
edited.items[0].amount += 0.25;
const updated = await call("save-plate", { id: saved.id, plate: edited });
const changed = updated.saved.find((x) => x.id === saved.id);
assert(changed.plate.totals.calories > saved.plate.totals.calories);
const logId = randomUUID(),
  eatenOn = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
let logs = await call("log-meal", { id: logId, plate: edited, eatenOn });
assert.equal(logs.history.filter((x) => x.id === logId).length, 1);
logs = await call("log-meal", { id: logId, plate: edited, eatenOn });
assert.equal(
  logs.history.filter((x) => x.id === logId).length,
  1,
  "Retry must not duplicate meal",
);
logs = await call("log-meal", {
  id: logId,
  plate: input(plate),
  eatenOn: "2026-11-18",
  edit: true,
});
assert.equal(logs.history.find((x) => x.id === logId).eatenOn, "2026-11-18");
assert.equal(
  logs.history.find((x) => x.id === logId).plate.totals.calories,
  plate.totals.calories,
);
await call("save-plate", { id: randomUUID(), plate: input(plate) }, 404);
await call(
  "log-meal",
  { id: randomUUID(), plate: input(plate), eatenOn: "2026-02-30" },
  400,
);
await call(
  "save-plate",
  {
    plate: {
      ...input(plate),
      items: [{ foodId: plate.items[0].food.id, amount: -2 }],
    },
  },
  400,
);
const otherOrigin = await fetch(base + "/api/save-plate", {
  method: "POST",
  headers: { ...headers, Origin: "https://example.invalid" },
  body: JSON.stringify({ plate: input(plate) }),
});
assert.equal(otherOrigin.status, 403);
// Remove only records created by this test; existing user/demo data is untouched.
await call("remove", { kind: "saved", id: saved.id });
await call("remove", { kind: "meal", id: logId });
const after = await call("library");
assert.equal(after.saved.length, before.saved.length);
assert.equal(after.history.length, before.history.length);
console.log(
  "Passed local API checks: auth, source-derived totals, save/edit/unsave, separate consumption, idempotent meal confirmation, date/portion edits, missing IDs, invalid inputs and cross-origin rejection.",
);

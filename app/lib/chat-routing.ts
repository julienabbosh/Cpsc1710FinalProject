import type { Menu, Point } from "./domain";
import { featuredDessert } from "./menu-view";
import { stationFoods } from "./dining";
import places from "./locations.json";
import { simpleFoodRequest } from "./meal-request";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text: string, s: string) =>
  new RegExp("\\b" + escape(s) + "\\b", "i").test(text);
const aliases: Record<string, string[]> = {
  "jonathan-edwards-college": ["JE", "Jonathan Edwards"],
  "timothy-dwight-college": ["TD", "Timothy Dwight"],
  "benjamin-franklin-college": ["Franklin", "BF"],
  "pauli-murray-college": ["Murray", "PM"],
  "schwarzman-center": ["Commons", "Schwarzman", "Ivy", "Elm", "The Well"],
  "school-of-management": ["SOM", "Charley's", "Charley’s"],
  "west-campus": ["West Campus"],
  divinity: ["Divinity", "Refectory"],
  steep: ["Steep"],
};
export function routeChat(
  menu: Menu,
  input: {
    message: string;
    meal: "lunch" | "dinner";
    hall: string;
    location?: Point | null;
    history?: { role: string; content: string }[];
  },
) {
  const text = input.message;
  const prior =
    [...(input.history || [])].reverse().find((m) => m.role === "user")
      ?.content || "";
  const followup = /^(?:and|what about|how about)\b/i.test(text);
  const mealText = /\b(?:dinner|lunch)\b/i.test(text)
    ? text
    : followup
      ? prior
      : "";
  const meal = /\bdinner\b/i.test(mealText)
    ? "dinner"
    : /\blunch\b/i.test(mealText)
      ? "lunch"
      : input.meal;
  const mentioned = menu.venues.filter((v) =>
    [v.name, ...(aliases[v.id] || [])].some((a) => has(text, a)),
  );
  const locating =
    /\b(?:i(?:’|'| a)?m|i am|we are|we['’]re|starting|coming|currently)\s+(?:on|at|near|outside|by|from)\b|^(?:on|near|outside|at|by|from)\s/i.test(
      text,
    ) ||
    (simpleFoodRequest(text) &&
      places.landmarks.some((p) =>
        p.aliases.some((a) =>
          new RegExp(
            `\\b(?:on|at|near|outside|by|from)\\s+${escape(a)}\\b`,
            "i",
          ).test(text),
        ),
      ));
  let location = input.location || null;
  if (locating) {
    const landmark = places.landmarks.find((v) =>
      v.aliases.some((a) => has(text, a)),
    );
    const v = mentioned[0];
    if (landmark)
      location = { label: landmark.name, lat: landmark.lat, lng: landmark.lng };
    else if (v && v.lat !== null && v.lng !== null)
      location = { label: v.name, lat: v.lat, lng: v.lng };
  }
  const browseAll =
    /elsewhere|another (?:pod|hall|location)|different (?:pod|hall|location)|all (?:halls|colleges|locations)|across campus/i.test(
      text,
    );
  const stationMention = [
    "STEAM",
    "LOTUS",
    "ROSTIR",
    "PASTA E BASTA",
    "NORI",
  ].some((s) => has(text, s));
  const hall =
    locating || browseAll || mentioned.length > 1
      ? "any"
      : mentioned[0]?.id || (stationMention ? "schwarzman-center" : input.hall);
  const outlet = !locating
    ? menu.venues
        .filter((v) => v.kind === "commons")
        .flatMap((v) => v.services)
        .find(
          (s) => has(text, s.name) || (stationMention && s.id === "commons"),
        )?.id
    : undefined;
  const asksMenu =
    /\bmenus?\b|\boptions\b|\blist\b.*(?:dishes|food)|what.*(?:serving|available|offerings)|what(?:’s|'s| is) (?:at|for|on|there)/i.test(
      text,
    );
  const followupMenu =
    /^(?:and|what about|how about)\b/i.test(text) &&
    /menu|serving|available|options/i.test(prior);
  const wantsAdvice =
    /recommend|should i|best|build|choose|pick|suggest|most protein|highest|healthiest|compare/i.test(
      text,
    );
  return {
    meal,
    hall,
    location,
    outlet,
    hallIds: locating ? [] : mentioned.map((v) => v.id),
    menuRequest:
      (asksMenu ||
        followupMenu ||
        (/\bshow\b/i.test(text) && mentioned.length > 0)) &&
      !wantsAdvice,
  };
}
export type ChatRoute = ReturnType<typeof routeChat>;
export function menuAnswer(menu: Menu, route: ChatRoute, message: string) {
  const ids = route.hallIds.length
    ? route.hallIds
    : route.hall !== "any"
      ? [route.hall]
      : [];
  if (!ids.length)
    return {
      reply:
        "Which dining hall’s menu would you like to see? You can name a college, Commons, or another lunch spot.",
      menuLinks: [],
    };
  const venues = menu.venues.filter((v) => ids.includes(v.id));
  const requestedStation = [
    "STEAM",
    "LOTUS",
    "ROSTIR",
    "PASTA E BASTA",
    "NORI",
  ].filter((s) => has(message, s));
  const vegan = /\bvegan\b/i.test(message);
  const salad = /salad[ -]bar/i.test(message);
  const daily = /everyday extras|daily offerings/i.test(message);
  const everything =
    /everything|every (?:dish|item)|including.*(?:salad|extras)/i.test(message);
  const parts = venues.map((v) => {
    const services = v.services.filter((s) =>
      v.kind === "residential"
        ? (salad || daily) && !everything
          ? s.id === (salad ? "salad-bar" : "daily-offerings")
          : s.id === route.meal ||
            (everything && ["salad-bar", "daily-offerings"].includes(s.id))
        : route.meal === "lunch" && (!route.outlet || s.id === route.outlet),
    );
    if (!services.some((s) => s.foods.length))
      return `${v.name}: no ${route.meal} menu is included for ${menu.date}. ${v.kind !== "residential" ? "Its menus are available under Lunch." : "Try another college."}`;
    const lines = services.flatMap((s) => {
      let foods = s.foods;
      if (requestedStation.length)
        foods = foods.filter((f) => requestedStation.includes(f.station));
      if (vegan) foods = stationFoods(foods, "VEGAN");
      const groups = Map.groupBy(foods, (f) => f.station || s.name);
      return [...groups].map(
        ([station, fs]) =>
          `${station}: ${[...new Set(fs.map((f) => f.name))].join("; ")}.`,
      );
    });
    if (v.kind === "residential" && !salad && !daily && !everything) {
      const desserts =
        v.services
          .find((s) => s.id === "daily-offerings")
          ?.foods.filter((f) => featuredDessert(f, route.meal)) || [];
      if (desserts.length)
        lines.push(
          "Dessert: " +
            [...new Set(desserts.map((f) => f.name))].join("; ") +
            ".",
        );
      lines.push("Open the full menu below for salad-bar and everyday extras.");
    }
    return `${route.outlet === "commons" ? "Commons" : v.name} · ${route.meal}\n${lines.join("\n\n") || "No dishes match that station or label in this menu."}`;
  });
  return {
    reply: `Menus for ${menu.date}.\n\n${parts.join("\n\n")}`,
    menuLinks: venues.map((v) => ({
      hallId: v.id,
      meal: route.meal,
      label: `View ${v.name} menu`,
    })),
  };
}

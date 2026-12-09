"use client";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  SlidersHorizontal,
  LogOut,
  LoaderCircle,
  LocateFixed,
  Search,
  ExternalLink,
  CalendarDays,
  X,
  Utensils,
  ChevronDown,
  Sun,
  Moon,
  Square,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import {
  defaults,
  forMeal,
  total,
  plateInput,
  samePlate,
  localDate,
  displayNumber,
  distanceLabel,
  distanceKm,
  type Profile,
  type Plate,
  type Food,
  type Menu,
  type Point,
  type Library,
  type MealLog,
  type Venue,
} from "../lib/domain";
import {
  Dialog,
  PlateCard,
  DishPhoto,
  VenueTags,
  NutritionLabel,
  MacroRow,
  PortionRows,
  LocationPicker,
  photoCredits,
} from "./components";
import Preferences from "./preferences";
import { BiteMark, TypedGreeting } from "./brand";
import CommonsMenu from "./commons-menu";
import { mealVenues, servesMeal, disclaimer } from "../lib/dining";
import MenuService from "./menu-service";
import { availableFavorites } from "../lib/menu-view";
import places from "../lib/locations.json";
import venuePhotos from "../public/venues/manifest.json";
const emptyLibrary: Library = { saved: [], favorites: [], history: [] };
type Context = {
  meal: "lunch" | "dinner";
  hall: string;
  location: Point | null;
};
type MenuLink = { hallId: string; meal: "lunch" | "dinner"; label: string };
type Message = {
  role: "user" | "assistant";
  content: string;
  id?: string;
  rating?: number;
  question?: string;
  error?: boolean;
  menuLinks?: MenuLink[];
};
type Bootstrap = {
  name: string;
  profile: Profile;
  hasProfile: boolean;
  menu: Menu;
  aiReady: boolean;
  library: Library;
};
type ChatResult = {
  menuLinks?: MenuLink[];
  responseId?: string;
  reply: string;
  plate: Plate | null;
  plates?: Plate[];
  meal?: "lunch" | "dinner";
  hall?: string;
  location: Point | null;
};
async function api<T>(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    "/api/" + path,
    body === undefined
      ? { signal: signal || AbortSignal.timeout(15000) }
      : {
          signal: signal || AbortSignal.timeout(15000),
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error(
      "Your session may have expired. Refresh and sign in again, then retry your request.",
    );
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw Error(data.error || "Please try again.");
  return data;
}
export default function Experience({ signedIn }: { signedIn: boolean }) {
  const [profile, setProfile] = useState<Profile>(defaults),
    [menu, setMenu] = useState<Menu | null>(null),
    [name, setName] = useState("friend"),
    [view, setView] = useState<"welcome" | "discover" | "menus" | "personal">(
      "welcome",
    ),
    [hasProfile, setHasProfile] = useState(false),
    [chatReviews, setChatReviews] = useState<
      { id: string; question: string; answer: string; rating: number }[]
    >([]);
  const [context, setContext] = useState<Context>({
      meal: "dinner",
      hall: "any",
      location: null,
    }),
    [plates, setPlates] = useState<Plate[]>([]),
    [selected, setSelected] = useState<Plate | null>(null),
    [library, setLibrary] = useState<Library>(emptyLibrary);
  const [messages, setMessages] = useState<Message[]>([]),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [saving, setSaving] = useState(false),
    [loading, setLoading] = useState(signedIn),
    [loadingPlates, setLoadingPlates] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [aiReady, setAiReady] = useState(false);
  const [buildingId, setBuildingId] = useState<string | null>(null),
    [buildError, setBuildError] = useState(""),
    [plateReveal, setPlateReveal] = useState(0),
    [feedbackBusy, setFeedbackBusy] = useState<string | null>(null),
    [mealSuccess, setMealSuccess] = useState<{
      name: string;
      edit: boolean;
    } | null>(null);
  const [preferences, setPreferences] = useState(false),
    [locationOpen, setLocationOpen] = useState(false),
    [locationSearch, setLocationSearch] = useState(""),
    [locating, setLocating] = useState(false),
    [foodDetail, setFoodDetail] = useState<Food | null>(null),
    [foodSource, setFoodSource] = useState<string | undefined>(),
    [credits, setCredits] = useState(false),
    [podInfo, setPodInfo] = useState(false);
  const [menuSearch, setMenuSearch] = useState(""),
    [podFilter, setPodFilter] = useState("any"),
    [editingSaved, setEditingSaved] = useState<string | null>(null),
    [logDraft, setLogDraft] = useState<{
      id: string;
      plate: Plate;
      eatenOn: string;
      edit: boolean;
    } | null>(null),
    [personalTab, setPersonalTab] = useState<
      "saved" | "history" | "favorites" | "feedback"
    >("saved");
  const chatRef = useRef<HTMLDivElement>(null),
    request = useRef(0),
    chatRequest = useRef(0),
    chatAbort = useRef<AbortController | null>(null);
  const commonsAbort = useRef<AbortController | null>(null);
  async function loadPlates(ctx: Context, keepId?: string) {
    const seq = ++request.current;
    setLoadingPlates(true);
    try {
      const d = await api<{ plates: Plate[] }>("plates", ctx);
      if (seq === request.current) {
        setPlates(d.plates);
        setSelected(
          d.plates.find((p) => p.id === keepId) || d.plates[0] || null,
        );
        setEditingSaved(null);
      }
    } catch (e) {
      if (seq === request.current) setError((e as Error).message);
    } finally {
      if (seq === request.current) setLoadingPlates(false);
    }
  }
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    api<Bootstrap>("bootstrap")
      .then((d) => {
        if (!active) return;
        setName(d.name);
        setProfile(d.profile);
        setMenu(d.menu);
        setLibrary(d.library);
        setAiReady(d.aiReady);
        setHasProfile(d.hasProfile);
        loadPlates(context);
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [signedIn]);
  useEffect(() => {
    if (chatRef.current)
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, busy]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (!plateReveal || view !== "discover") return;
    const frame = requestAnimationFrame(() => {
      const card = document.getElementById("your-plate");
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [plateReveal, view]);
  function stopChat(showMessage = true) {
    if (!chatAbort.current) return;
    chatRequest.current++;
    chatAbort.current.abort();
    chatAbort.current = null;
    setBusy(false);
    if (showMessage)
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "Request stopped. You can send a new message whenever you’re ready.",
        },
      ]);
  }
  useEffect(
    () => () => {
      chatAbort.current?.abort();
      commonsAbort.current?.abort();
    },
    [],
  );
  function changeContext(next: Context) {
    stopChat();
    commonsAbort.current?.abort();
    setBuildingId(null);
    setBuildError("");
    if (
      menu &&
      next.hall !== "any" &&
      !mealVenues(menu, next.meal).some((v) => v.id === next.hall)
    )
      next = { ...next, hall: "any" };
    setContext(next);
    setSelected(null);
    setPlates([]);
    setError("");
    loadPlates(next);
  }
  function changePlate(p: Plate) {
    setSelected(p);
    setError("");
  }
  async function savePreferences(p: Profile) {
    setSaving(true);
    setError("");
    try {
      const d = await api<{ profile: Profile }>("profile", p);
      setProfile(d.profile);
      setHasProfile(true);
      setPreferences(false);
      await loadPlates(context);
      setNotice("Preferences saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function ask(text = input) {
    if (!text.trim() || busy || !profile.consent) return;
    setError("");
    setInput("");
    const history = messages.filter((m) => !m.error);
    setMessages((m) => [...m, { role: "user", content: text }]);
    setBusy(true);
    const seq = ++chatRequest.current;
    const controller = new AbortController();
    chatAbort.current = controller;
    const timer = setTimeout(() => controller.abort("timeout"), 55000);
    try {
      const d = await api<ChatResult>(
        "chat",
        {
          ...context,
          message: text,
          history: history
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content.slice(0, 3000) })),
          currentPlateId: selected?.id,
          exclude:
            /another|different|swap/i.test(text) && selected
              ? [selected.id]
              : [],
        },
        controller.signal,
      );
      if (seq !== chatRequest.current) return;
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: d.reply,
          id: d.responseId || crypto.randomUUID(),
          question: text,
          menuLinks: d.menuLinks,
        },
      ]);
      if (d.plate) {
        ++request.current;
        const next = {
          meal: d.meal || context.meal,
          hall: d.plate.hallId,
          location: d.location,
        };
        setContext(next);
        if (d.plates) setPlates(d.plates);
        setSelected(d.plate);
        setEditingSaved(null);
        setView("discover");
      }
    } catch (e) {
      if (seq !== chatRequest.current) return;
      const content = controller.signal.aborted
        ? "The reply took too long. Try again, or ask for a named hall’s menu to read directly from the menu data."
        : (e as Error).message;
      setMessages((m) => [
        ...m,
        { role: "assistant", content, error: true, question: text },
      ]);
    } finally {
      clearTimeout(timer);
      if (seq === chatRequest.current) {
        setBusy(false);
        chatAbort.current = null;
      }
    }
  }
  async function rateMessage(message: Message, rating: number) {
    if (!message.id || !message.question || feedbackBusy) return;
    const nextRating = message.rating === rating ? 0 : rating;
    setFeedbackBusy(message.id);
    try {
      await api("chat-feedback", {
        id: message.id,
        question: message.question,
        answer: message.content,
        rating: nextRating,
      });
      setMessages((ms) =>
        ms.map((m) => (m.id === message.id ? { ...m, rating: nextRating } : m)),
      );
      setChatReviews((rows) =>
        rows.filter((r) => !r.id.endsWith(":" + message.id)),
      );
      setNotice(
        nextRating
          ? "Feedback saved. Review it in My table."
          : "Feedback removed.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setFeedbackBusy(null);
    }
  }
  function enterMeal(meal: "lunch" | "dinner") {
    changeContext({ ...context, meal, hall: "any" });
    setMessages([]);
    setView("discover");
    if (!hasProfile) setPreferences(true);
  }
  function openMenu(link: MenuLink) {
    changeContext({ ...context, meal: link.meal, hall: link.hallId });
    setMenuSearch("");
    setPodFilter("any");
    setView("menus");
  }
  async function chooseCommons(food: Food) {
    stopChat();
    commonsAbort.current?.abort();
    const controller = new AbortController();
    commonsAbort.current = controller;
    const timer = setTimeout(() => controller.abort("timeout"), 15000);
    const seq = ++request.current;
    setBuildingId(food.id);
    setBuildError("");
    setError("");
    try {
      const d = await api<{ plate: Plate }>(
        "source-plate",
        {
          fitTargets: true,
          hallId: "schwarzman-center",
          serviceId: "commons",
          meal: "lunch",
          items: [{ foodId: food.id, amount: 1 }],
        },
        controller.signal,
      );
      if (seq !== request.current) return;
      setSelected(d.plate);
      setLoadingPlates(false);
      setEditingSaved(null);
      setContext({ ...context, meal: "lunch", hall: "schwarzman-center" });
      setView("discover");
      setPlateReveal((n) => n + 1);
      setNotice(food.name + " is on your plate. Adjust portions below.");
    } catch (e) {
      if (seq !== request.current) return;
      const message = controller.signal.aborted
        ? "Building this plate took too long. Please try again."
        : (e as Error).message;
      setBuildError(message);
      setError(message);
    } finally {
      clearTimeout(timer);
      if (commonsAbort.current === controller) {
        commonsAbort.current = null;
        setBuildingId(null);
      }
    }
  }
  const venue = menu?.venues.find((v) => v.id === selected?.hallId),
    savedRecord = selected
      ? library.saved.find((s) => samePlate(s.plate, selected))
      : undefined;
  async function savePlate() {
    if (!selected || saving) return;
    setSaving(true);
    setError("");
    try {
      if (editingSaved) {
        setLibrary(
          await api<Library>("save-plate", {
            id: editingSaved,
            plate: plateInput(selected),
          }),
        );
        setEditingSaved(null);
        setNotice("Saved plate updated.");
      } else if (savedRecord) {
        setLibrary(
          await api<Library>("remove", { kind: "saved", id: savedRecord.id }),
        );
        setNotice("Plate unsaved.");
      } else {
        setLibrary(
          await api<Library>("save-plate", { plate: plateInput(selected) }),
        );
        setNotice("Plate saved to My table.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function favorite(hallId: string) {
    try {
      const isFavorite = library.favorites.includes(hallId);
      setLibrary(
        await api<Library>("favorite", { hallId, favorite: !isFavorite }),
      );
      setNotice(
        isFavorite
          ? "Dining hall removed from favorites."
          : "Dining hall favorited.",
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function another() {
    let options = plates;
    if (context.hall !== "any") {
      const next = { ...context, hall: "any" };
      setContext(next);
      const d = await api<{ plates: Plate[] }>("plates", next);
      options = d.plates;
      setPlates(options);
    }
    const pods = ["blue", "purple", "orange"];
    let next: Plate | undefined;
    if (selected?.pod) {
      const start = pods.indexOf(selected.pod);
      for (let n = 1; n < 3; n++) {
        next = options.find(
          (p) =>
            p.pod === pods[(start + n) % 3] &&
            p.items[0].food.id !== selected.items[0].food.id,
        );
        if (next) break;
      }
    } else
      next = options.find(
        (p) =>
          p.hallId !== selected?.hallId &&
          p.items[0].food.id !== selected?.items[0].food.id,
      );
    if (next) {
      setSelected(next);
      setEditingSaved(null);
      setNotice(
        next.pod
          ? `A different menu from the ${next.pod} pod.`
          : "A different dining location.",
      );
    } else
      setNotice(
        "No different pod fits these preferences in this snapshot. Try adjusting your preferences.",
      );
  }
  function openSaved(id: string) {
    stopChat();
    ++request.current;
    const s = library.saved.find((x) => x.id === id);
    if (!s) return;
    setSelected(s.plate);
    setContext({ ...context, meal: s.plate.meal, hall: s.plate.hallId });
    setEditingSaved(id);
    setView("discover");
    setNotice("Edit portions, then choose Update saved plate.");
  }
  async function remove(kind: "saved" | "meal", id: string) {
    if (
      kind === "meal" &&
      !window.confirm("Remove this meal from your history?")
    )
      return;
    try {
      setLibrary(await api<Library>("remove", { kind, id }));
      setNotice(kind === "saved" ? "Plate unsaved." : "Meal removed.");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function confirmMeal() {
    if (!logDraft) return;
    setSaving(true);
    setError("");
    try {
      setLibrary(
        await api<Library>("log-meal", {
          id: logDraft.id,
          plate: plateInput(logDraft.plate),
          eatenOn: logDraft.eatenOn,
          edit: logDraft.edit,
        }),
      );
      setLogDraft(null);
      setMealSuccess({
        name: logDraft.plate.items[0].food.name,
        edit: logDraft.edit,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function locate() {
    if (!navigator.geolocation) {
      setError("Device location is unavailable. Choose a landmark instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const point = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          label: "Your current location",
        };
        setLocationOpen(false);
        setLocating(false);
        changeContext({ ...context, location: point });
      },
      () => {
        setLocating(false);
        setError(
          "Location access was unavailable. You can choose a campus landmark instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 },
    );
  }
  const activeProfile = forMeal(profile, context.meal);
  const favoriteMatches = menu
    ? [
        ...availableFavorites(menu, library.saved, context.meal),
        ...(view === "welcome"
          ? availableFavorites(
              menu,
              library.saved,
              context.meal === "lunch" ? "dinner" : "lunch",
            )
          : []),
      ]
    : [];
  const sideFoods =
    venue && selected
      ? Array.from(
          new Map(
            venue.services
              .filter(
                (s) =>
                  s.id === selected.serviceId ||
                  ["salad-bar", "daily-offerings"].includes(s.id),
              )
              .flatMap((s) => s.foods)
              .filter(
                (f) =>
                  f.nutritionUsable &&
                  f.calories !== null &&
                  f.protein !== null &&
                  f.carbs !== null &&
                  f.fat !== null &&
                  !selected.items.some((i) => i.food.id === f.id) &&
                  (activeProfile.diet === "vegan"
                    ? f.labels.some((x) => /vegan/i.test(x))
                    : activeProfile.diet === "vegetarian"
                      ? f.labels.some((x) => /vegan|vegetarian/i.test(x))
                      : true) &&
                  !activeProfile.dislikes
                    .split(/[,;\n]/)
                    .map((s) => s.trim().toLowerCase().replace(/s$/, ""))
                    .filter(Boolean)
                    .some((s) =>
                      (f.name + " " + f.ingredients).toLowerCase().includes(s),
                    ),
              )
              .map((f) => [f.id, f]),
          ).values(),
        ).sort(
          (a, b) =>
            Number(/pizza/i.test(b.name)) - Number(/pizza/i.test(a.name)),
        )
      : [];
  const nearest = [...plates]
    .filter((p) => p.distance !== null)
    .sort((a, b) => a.distance! - b.distance!)[0];
  const today = localDate(),
    weekStartDate = new Date(today + "T12:00:00");
  weekStartDate.setDate(weekStartDate.getDate() - 6);
  const weekStart = `${weekStartDate.getFullYear()}-${String(weekStartDate.getMonth() + 1).padStart(2, "0")}-${String(weekStartDate.getDate()).padStart(2, "0")}`;
  const weekly = library.history.filter(
      (m) => m.eatenOn >= weekStart && m.eatenOn <= today,
    ),
    avg = (key: "calories" | "protein") => {
      const known = weekly.filter((m) => m.plate.totals[key] !== null);
      return known.length
        ? known.reduce((n, m) => n + m.plate.totals[key]!, 0) / known.length
        : null;
    };
  const diningVenues = menu ? mealVenues(menu, context.meal) : [];
  const shownVenues =
    diningVenues.filter(
      (v) =>
        (context.hall === "any" || v.id === context.hall) &&
        (podFilter === "any" || v.pod === podFilter),
    ) || [];
  function showFood(food: Food, sourceUrl?: string) {
    setFoodDetail(food);
    setFoodSource(sourceUrl);
  }
  function plateFoodSource(plate: Plate, food: Food) {
    const item = plate.items.find((i) => i.food.id === food.id);
    return menu?.venues
      .find((v) => v.id === plate.hallId)
      ?.services.find(
        (s) =>
          (item?.supplemental
            ? ["salad-bar", "daily-offerings"].includes(s.id)
            : s.id === plate.serviceId) &&
          s.foods.some((f) => f.id === food.id),
      )?.sourceUrl;
  }
  return (
    <div className="site-shell">
      <header className="site-header">
        <a
          className="wordmark"
          href="/"
          onClick={(e) => {
            if (signedIn) {
              e.preventDefault();
              stopChat();
              setView("welcome");
            }
          }}
        >
          <BiteMark />
          <span className="wordmark-text">
            Yale’s <span>Next Bite</span>
            <small>A student dining project</small>
          </span>
        </a>
        {signedIn && (
          <nav aria-label="Main navigation">
            <button
              className={view === "welcome" ? "active" : ""}
              onClick={() => {
                stopChat();
                setView("welcome");
              }}
            >
              Home
            </button>
            <button
              className={view === "discover" ? "active" : ""}
              onClick={() => setView("discover")}
            >
              Your next bite
            </button>
            <button
              className={view === "menus" ? "active" : ""}
              onClick={() => {
                stopChat();
                setView("menus");
              }}
            >
              Menus & places
            </button>
            <button
              className={view === "personal" ? "active" : ""}
              onClick={() => {
                stopChat();
                setView("personal");
              }}
            >
              My table
            </button>
          </nav>
        )}
        <div className="header-actions">
          {signedIn ? (
            <>
              <button
                className="icon-button"
                aria-label="Preferences"
                title="Preferences"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setPreferences(true);
                }}
              >
                <SlidersHorizontal size={20} />
              </button>
              <a
                className="icon-button"
                href="/signout-with-chatgpt?return_to=/"
                target="_top"
                aria-label="Sign out"
              >
                <LogOut size={18} />
              </a>
            </>
          ) : (
            <a
              className="button primary"
              href="/signin-with-chatgpt?return_to=/"
              target="_top"
            >
              Sign in
            </a>
          )}
        </div>
      </header>
      {!signedIn ? (
        <main className="landing">
          <div className="landing-copy">
            <span className="overline">Good food. A little closer.</span>
            <h1>
              What will your
              <br />
              next bite be?
            </h1>
            <p>
              Find a dining hall, put a plate together, and make Yale’s menus
              work for you.
            </p>
            <a
              className="button primary"
              href="/signin-with-chatgpt?return_to=/"
              target="_top"
            >
              Find my next bite
            </a>
            <p className="fineprint">
              Sign in with your @yale.edu ChatGPT account · Fictional test menu — not Yale offerings
            </p>
          </div>
          <div className="landing-note">
            <span>Made for the way you eat.</span>
            <p>
              Your favorite flavors. The places near you. A meal you can make
              your own.
            </p>
          </div>
        </main>
      ) : (
        <>
          <div className="snapshot-bar">
            <span>
              <CalendarDays size={15} />
              November 18, 2026 menus
            </span>

            <button onClick={() => setPodInfo(true)}>
              About the dining pods
            </button>
          </div>
          <main className="workspace" key={view + ":" + context.meal}>
            {error && (
              <div className="alert" role="alert">
                {error}
                <button aria-label="Dismiss error" onClick={() => setError("")}>
                  <X size={17} />
                </button>
              </div>
            )}
            {notice && (
              <div className="toast" role="status">
                <Check size={16} />
                {notice}
              </div>
            )}
            {loading ? (
              <div className="loading">
                <LoaderCircle className="spin" />
                Opening your table…
              </div>
            ) : (
              <>
                {view === "welcome" && (
                  <section className="welcome-page">
                    <div className="welcome-orbit">
                      <BiteMark hero />
                    </div>
                    <span className="overline">A good meal starts here.</span>
                    <h1>
                      <span>Welcome to</span>Yale’s Next Bite
                    </h1>
                    <p className="welcome-line">
                      <TypedGreeting />
                    </p>
                    <div className="welcome-meals">
                      <button
                        className="welcome-meal lunch-entry"
                        onClick={() => enterMeal("lunch")}
                      >
                        <Sun />
                        <span>
                          <strong>Lunch</strong>
                          <small>A little midday inspiration.</small>
                        </span>
                        <span className="meal-entry-label">Explore lunch</span>
                      </button>
                      <button
                        className="welcome-meal dinner-entry"
                        onClick={() => enterMeal("dinner")}
                      >
                        <Moon />
                        <span>
                          <strong>Dinner</strong>
                          <small>Make the evening your own.</small>
                        </span>
                        <span className="meal-entry-label">Explore dinner</span>
                      </button>
                    </div>
                    <button
                      className="welcome-preferences text-button"
                      onClick={() => setPreferences(true)}
                    >
                      <SlidersHorizontal size={18} />
                      {hasProfile
                        ? "Update your preferences"
                        : "Set your food preferences"}
                    </button>
                    <p className="welcome-footnote">
                      Your tastes. Your goals. Your next favorite meal.
                    </p>
                    {favoriteMatches.length > 0 && (
                      <div className="welcome-favorites">
                        <Bookmark size={18} />
                        <div>
                          <strong>A favorite is on the menu</strong>
                          {favoriteMatches.slice(0, 3).map((f) => (
                            <p key={f.savedId}>
                              {f.name} · {f.meal}
                              <button
                                className="text-button"
                                onClick={() =>
                                  openMenu({
                                    hallId: f.locations[0].hallId,
                                    meal: f.meal,
                                    label: "",
                                  })
                                }
                              >
                                See where
                              </button>
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                )}
                {view === "discover" && (
                  <>
                    <div className="page-heading">
                      <div>
                        <span className="overline">
                          <TypedGreeting phrase={`Hello, ${name}.`} />
                        </span>
                        <h1>
                          <TypedGreeting />
                        </h1>
                        <p>
                          Start with a craving, a place, or something you’d like
                          more of.
                        </p>
                      </div>
                      <div className="meal-toggle" aria-label="Choose a meal">
                        {(["lunch", "dinner"] as const).map((m) => (
                          <button
                            key={m}
                            className={context.meal === m ? "active" : ""}
                            aria-pressed={context.meal === m}
                            disabled={busy}
                            onClick={() => {
                              changeContext({ ...context, meal: m });
                              setMessages([]);
                            }}
                          >
                            {m === "lunch" ? "Lunch" : "Dinner"}
                          </button>
                        ))}
                      </div>
                    </div>
                    {favoriteMatches.length > 0 && (
                      <section
                        className="favorite-reminder"
                        aria-label="Saved favorites on this menu"
                      >
                        <div>
                          <Bookmark size={19} />
                          <h2>
                            {menu?.date === localDate()
                              ? "A favorite is back today"
                              : "Your favorites on this menu"}
                          </h2>
                        </div>
                        {favoriteMatches.slice(0, 3).map((match) => (
                          <div className="favorite-match" key={match.savedId}>
                            <p>
                              <strong>{match.name}</strong> is on the{" "}
                              {match.meal} menu at{" "}
                              {match.locations.map((l) => l.name).join(", ")}.
                            </p>
                            <button
                              className="text-button"
                              onClick={() => {
                                const option = plates.find(
                                  (p) =>
                                    p.meal === match.meal &&
                                    p.items[0].food.id === match.foodId,
                                );
                                if (option) {
                                  setSelected(option);
                                  setEditingSaved(null);
                                } else {
                                  setContext({
                                    ...context,
                                    meal: match.meal,
                                    hall: match.locations[0].hallId,
                                  });
                                  setView("menus");
                                  setMenuSearch(match.name);
                                }
                              }}
                            >
                              Take a look
                            </button>
                          </div>
                        ))}
                      </section>
                    )}
                    <div className="discovery-controls">
                      <button
                        className="location-trigger dining-control"
                        onClick={() => {
                          setError("");
                          setLocationOpen(true);
                        }}
                        disabled={busy}
                      >
                        <MapPin size={17} />
                        <span>
                          {context.location
                            ? context.location.label
                            : "Where are you starting from?"}
                        </span>
                        <ChevronDown size={17} className="control-chevron" />
                      </button>
                      {menu && (
                        <LocationPicker
                          venues={diningVenues}
                          meal={context.meal}
                          value={context.hall}
                          onChange={(hall) =>
                            changeContext({ ...context, hall })
                          }
                        />
                      )}
                    </div>
                    {context.meal === "lunch" &&
                      context.hall === "schwarzman-center" &&
                      menu && (
                        <CommonsMenu
                          compact
                          service={
                            menu.venues
                              .find((v) => v.id === "schwarzman-center")!
                              .services.find((s) => s.id === "commons")!
                          }
                          onChoose={chooseCommons}
                          buildingId={buildingId}
                          error={buildError}
                          onFood={(f) =>
                            showFood(
                              f,
                              menu.venues
                                .find((v) => v.id === "schwarzman-center")!
                                .services.find((s) => s.id === "commons")!
                                .sourceUrl,
                            )
                          }
                        />
                      )}
                    <div className="discovery-layout">
                      <section className="conversation">
                        <div className="conversation-title">
                          <h2>What sounds good?</h2>
                          <span>GPT-6 Luna</span>
                        </div>
                        <div
                          className="chat-history"
                          ref={chatRef}
                          aria-live="polite"
                        >
                          {messages.length === 0 ? (
                            <div className="chat-welcome">
                              <p>
                                Tell me what you’re in the mood for.
                                <br />
                                We’ll take it from there.
                              </p>
                              <span>
                                I can compare menus, find a nearby hall, or help
                                you build a plate around your goals.
                              </span>
                              <div className="prompt-ideas">
                                {[
                                  "I’m near Sterling. Where should I eat?",
                                  "Find me a protein-rich dinner",
                                  "Something vegetarian with more iron",
                                ].map((s) => (
                                  <button
                                    key={s}
                                    disabled={
                                      busy || !aiReady || !profile.consent
                                    }
                                    onClick={() => ask(s)}
                                  >
                                    {s}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            messages.map((m, i) => (
                              <div key={i} className={"message " + m.role}>
                                <span>
                                  {m.role === "user" ? "You" : "Next Bite"}
                                </span>
                                <p>{m.content}</p>
                                {m.menuLinks?.map((link) => (
                                  <button
                                    className="text-button chat-menu-link"
                                    key={link.hallId}
                                    onClick={() => openMenu(link)}
                                  >
                                    {link.label}
                                  </button>
                                ))}
                                {m.error && (
                                  <button
                                    className="button secondary retry-chat"
                                    disabled={busy}
                                    onClick={() => ask(m.question)}
                                  >
                                    Try again
                                  </button>
                                )}
                                {m.id && (
                                  <div
                                    className="answer-feedback"
                                    aria-label="Rate this answer"
                                  >
                                    <button
                                      aria-label="Helpful answer"
                                      aria-pressed={m.rating === 1}
                                      disabled={feedbackBusy === m.id}
                                      onClick={() => rateMessage(m, 1)}
                                    >
                                      <ThumbsUp size={14} />
                                      Helpful
                                    </button>
                                    <button
                                      aria-label="Not helpful answer"
                                      aria-pressed={m.rating === -1}
                                      disabled={feedbackBusy === m.id}
                                      onClick={() => rateMessage(m, -1)}
                                    >
                                      <ThumbsDown size={14} />
                                      Not helpful
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                          {busy && (
                            <div className="thinking">
                              <LoaderCircle className="spin" size={16} />
                              Checking the menu and your options…
                              <button
                                type="button"
                                className="stop-chat"
                                onClick={() => stopChat()}
                              >
                                <Square size={12} fill="currentColor" />
                                Stop
                              </button>
                            </div>
                          )}
                        </div>
                        <form
                          className="chat-compose"
                          onSubmit={(e) => {
                            e.preventDefault();
                            ask();
                          }}
                        >
                          <textarea
                            aria-label="Message your dining companion"
                            placeholder={
                              profile.consent
                                ? "What are you in the mood for?"
                                : "Enable the conversation in Preferences"
                            }
                            value={input}
                            maxLength={1500}
                            rows={3}
                            disabled={busy || !aiReady || !profile.consent}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                ask();
                              }
                            }}
                          />
                          <button
                            className="send-button"
                            aria-label="Send message"
                            disabled={
                              busy ||
                              !input.trim() ||
                              !aiReady ||
                              !profile.consent
                            }
                          >
                            <Send size={19} />
                          </button>
                        </form>
                        {!profile.consent ? (
                          <button
                            className="text-button enable-chat"
                            onClick={() => setPreferences(true)}
                          >
                            Enable the conversation
                          </button>
                        ) : null}
                        <div className="your-preferences">
                          <SlidersHorizontal size={16} />
                          <span>
                            {activeProfile.calories} kcal ·{" "}
                            {activeProfile.protein}g protein per meal
                            {activeProfile.nutritionFocus
                              ? " · " + activeProfile.nutritionFocus
                              : ""}
                          </span>
                          <button onClick={() => setPreferences(true)}>
                            Edit
                          </button>
                        </div>
                        <div className="other-menus">
                          <a className="mobile-plate-link" href="#your-plate">
                            See my plate
                          </a>
                          <div className="section-heading">
                            <h3>A different menu</h3>
                            <span>Compare across pods</span>
                          </div>
                          {["blue", "purple", "orange"]
                            .filter((p) => p !== selected?.pod)
                            .map((pod) => plates.find((p) => p.pod === pod))
                            .filter((p): p is Plate => !!p)
                            .map((p) => (
                              <button
                                key={p.id}
                                className="pod-alternative"
                                onClick={() => {
                                  setSelected(p);
                                  setEditingSaved(null);
                                }}
                              >
                                <DishPhoto food={p.items[0].food} small />
                                <span>
                                  <span className={"tag pod-" + p.pod}>
                                    {p.pod} pod
                                  </span>
                                  <strong>{p.items[0].food.name}</strong>
                                  <small>
                                    {p.hall} ·{" "}
                                    {displayNumber(p.totals.calories)} kcal ·{" "}
                                    {displayNumber(p.totals.protein)}g protein
                                  </small>
                                </span>
                              </button>
                            ))}
                        </div>
                      </section>
                      <aside
                        className="plate-column"
                        id="your-plate"
                        tabIndex={-1}
                        aria-label="Your selected plate"
                      >
                        {selected && venue ? (
                          <PlateCard
                            plate={selected}
                            targets={activeProfile}
                            venue={venue}
                            onChange={changePlate}
                            onFood={(food) =>
                              showFood(food, plateFoodSource(selected, food))
                            }
                            onSave={savePlate}
                            saved={!!savedRecord}
                            editing={!!editingSaved}
                            onLog={() => {
                              setError("");
                              setLogDraft({
                                id: crypto.randomUUID(),
                                plate: structuredClone(selected),
                                eatenOn: localDate(),
                                edit: false,
                              });
                            }}
                            onAnother={() =>
                              another().catch((e) => setError(e.message))
                            }
                            onFavorite={() => favorite(venue.id)}
                            favorite={library.favorites.includes(venue.id)}
                            sideFoods={sideFoods}
                            closest={
                              !!context.location &&
                              selected.hallId === nearest?.hallId
                            }
                            busy={saving}
                          />
                        ) : loadingPlates ? (
                          <div className="empty-state" role="status">
                            <LoaderCircle className="spin" />
                            <p>Matching this meal to your preferences…</p>
                          </div>
                        ) : (
                          <div className="empty-state">
                            <Utensils />
                            <h2>Let’s widen the menu.</h2>
                            <p>
                              No plate with a complete serving label fits these
                              choices. Try another location, meal, or
                              preference.
                            </p>
                            <button
                              className="button secondary"
                              onClick={() => setPreferences(true)}
                            >
                              Adjust preferences
                            </button>
                          </div>
                        )}
                      </aside>
                    </div>
                  </>
                )}
                {view === "menus" && (
                  <>
                    <div className="page-heading">
                      <div>
                        <span className="overline">
                          <TypedGreeting phrase="Know your places." />
                        </span>
                        <h1>
                          <TypedGreeting phrase="Menus & places" />
                        </h1>
                        <p>
                          Browse the whole menu, right down to the published
                          nutrition label.
                        </p>
                      </div>
                    </div>
                    <div className="menu-controls">
                      <label className="search-field">
                        <Search size={18} />
                        <input
                          aria-label="Search menus"
                          placeholder="Find a dish or ingredient"
                          value={menuSearch}
                          onChange={(e) => setMenuSearch(e.target.value)}
                        />
                      </label>
                      <div className="meal-toggle">
                        {(["lunch", "dinner"] as const).map((m) => (
                          <button
                            key={m}
                            className={context.meal === m ? "active" : ""}
                            onClick={() =>
                              changeContext({ ...context, meal: m })
                            }
                          >
                            {m === "lunch" ? "Lunch" : "Dinner"}
                          </button>
                        ))}
                      </div>
                      {menu && (
                        <LocationPicker
                          venues={diningVenues}
                          meal={context.meal}
                          value={context.hall}
                          onChange={(hall) =>
                            changeContext({ ...context, hall })
                          }
                        />
                      )}
                    </div>
                    <div className="pod-filters">
                      <button
                        className={podFilter === "any" ? "active" : ""}
                        onClick={() => setPodFilter("any")}
                      >
                        All pods & venues
                      </button>
                      {["blue", "purple", "orange"].map((p) => (
                        <button
                          className={
                            "pod-" + p + (podFilter === p ? " active" : "")
                          }
                          key={p}
                          onClick={() => setPodFilter(p)}
                        >
                          {p} pod
                        </button>
                      ))}
                      <button
                        className="text-button"
                        onClick={() => setPodInfo(true)}
                      >
                        How pods work
                      </button>
                    </div>
                    <div className="venue-list">
                      {shownVenues.map((v) => {
                        const services = v.services.filter((s) =>
                          v.kind === "residential"
                            ? s.id === context.meal ||
                              ["salad-bar", "daily-offerings"].includes(s.id)
                            : context.meal === "lunch",
                        );
                        const matches = services.reduce(
                          (n, s) =>
                            n +
                            s.foods.filter((f) =>
                              (f.name + " " + f.ingredients)
                                .toLowerCase()
                                .includes(menuSearch.toLowerCase()),
                            ).length,
                          0,
                        );
                        if (menuSearch && !matches) return null;
                        const venuePhoto = (
                          venuePhotos as Record<
                            string,
                            {
                              src: string;
                              alt: string;
                              credit: string;
                              sourceUrl: string;
                            }
                          >
                        )[v.id];
                        return (
                          <details
                            className="venue-menu"
                            key={v.id}
                            open={menuSearch ? true : undefined}
                          >
                            <summary>
                              {venuePhoto && (
                                <img
                                  className="venue-photo"
                                  src={venuePhoto.src}
                                  alt={venuePhoto.alt}
                                  loading="lazy"
                                />
                              )}
                              <div className="venue-title">
                                <h2>{v.name}</h2>
                                <VenueTags venue={v} meal={context.meal} />
                              </div>
                              <span>
                                {matches} dishes <ChevronDown size={18} />
                              </span>
                            </summary>
                            <div className="venue-body">
                              {v.kind === "commons" &&
                                context.meal === "lunch" && (
                                  <CommonsMenu
                                    service={
                                      v.services.find(
                                        (s) => s.id === "commons",
                                      )!
                                    }
                                    onChoose={chooseCommons}
                                    buildingId={buildingId}
                                    error={buildError}
                                    onFood={(f) =>
                                      showFood(
                                        f,
                                        v.services.find(
                                          (s) => s.id === "commons",
                                        )!.sourceUrl,
                                      )
                                    }
                                    search={menuSearch}
                                  />
                                )}
                              {venuePhoto && (
                                <p className="venue-credit">
                                  Photo:{" "}
                                  <a
                                    href={venuePhoto.sourceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {venuePhoto.credit}
                                  </a>
                                </p>
                              )}
                              <div className="venue-address">
                                <div>
                                  <MapPin size={16} />
                                  {v.address}
                                  {context.location &&
                                    v.lat !== null &&
                                    v.lng !== null && (
                                      <span>
                                        {" "}
                                        ·{" "}
                                        {distanceLabel(
                                          distanceKm(context.location, {
                                            lat: v.lat,
                                            lng: v.lng,
                                          }),
                                        )}{" "}
                                        (straight line)
                                      </span>
                                    )}
                                </div>
                                <button
                                  className={
                                    "text-button " +
                                    (library.favorites.includes(v.id)
                                      ? "is-favorite"
                                      : "")
                                  }
                                  onClick={() => favorite(v.id)}
                                >
                                  <Heart
                                    size={15}
                                    fill={
                                      library.favorites.includes(v.id)
                                        ? "currentColor"
                                        : "none"
                                    }
                                  />
                                  {library.favorites.includes(v.id)
                                    ? "Unfavorite"
                                    : "Favorite"}
                                </button>
                                <a
                                  className="text-link"
                                  target="_blank"
                                  rel="noreferrer"
                                  href={
                                    "https://www.google.com/maps/search/?api=1&query=" +
                                    encodeURIComponent(v.address)
                                  }
                                >
                                  Map <ExternalLink size={13} />
                                </a>
                              </div>
                              {!services.length && (
                                <p>
                                  No {context.meal} service was published in
                                  this snapshot.
                                </p>
                              )}
                              {services
                                .filter((s) => s.id !== "commons")
                                .map((s) => (
                                  <MenuService
                                    key={s.id}
                                    service={s}
                                    meal={context.meal}
                                    search={menuSearch}
                                    onFood={showFood}
                                  />
                                ))}
                            </div>
                          </details>
                        );
                      })}
                    </div>
                  </>
                )}
                {view === "personal" && (
                  <>
                    <div className="page-heading">
                      <div>
                        <span className="overline">
                          <TypedGreeting phrase="A place for your favorites." />
                        </span>
                        <h1>
                          <TypedGreeting phrase="My table" />
                        </h1>
                        <p>
                          Keep a good plate for later, or look back at meals
                          you’ve eaten.
                        </p>
                      </div>
                      <button
                        className="button secondary"
                        onClick={() => setPreferences(true)}
                      >
                        <SlidersHorizontal size={16} />
                        Preferences
                      </button>
                    </div>
                    <section className="weekly-summary">
                      <div>
                        <span>Last 7 days</span>
                        <h2>Your meals, at a glance.</h2>
                        <p>
                          Only meals you explicitly confirmed. Averages use
                          meals with published values; missing nutrition is
                          excluded. These describe recorded meals, not your full
                          daily intake.
                        </p>
                      </div>
                      <div className="week-metric">
                        <b>{weekly.length}</b>
                        <span>meals recorded</span>
                      </div>
                      <div className="week-metric">
                        <b>{displayNumber(avg("calories"))}</b>
                        <span>average kcal / meal</span>
                      </div>
                      <div className="week-metric">
                        <b>
                          {displayNumber(avg("protein"), 1)}
                          <small>g</small>
                        </b>
                        <span>average protein / meal</span>
                      </div>
                    </section>
                    <div className="personal-tabs">
                      {(
                        ["saved", "history", "favorites", "feedback"] as const
                      ).map((t) => (
                        <button
                          key={t}
                          className={personalTab === t ? "active" : ""}
                          onClick={() => {
                            setPersonalTab(t);
                            if (t === "feedback")
                              api<typeof chatReviews>("chat-feedback")
                                .then(setChatReviews)
                                .catch((e) => setError(e.message));
                          }}
                        >
                          {t === "saved"
                            ? `Saved plates (${library.saved.length})`
                            : t === "history"
                              ? "Meal history"
                              : t === "favorites"
                                ? `Favorite places (${library.favorites.length})`
                                : "Chat feedback"}
                        </button>
                      ))}
                    </div>
                    {personalTab === "saved" ? (
                      library.saved.length ? (
                        <div className="saved-grid">
                          {library.saved.map((s) => (
                            <article className="saved-card" key={s.id}>
                              <DishPhoto food={s.plate.items[0].food} />
                              <div>
                                <span className="overline">
                                  {s.plate.hall} · {s.plate.meal}
                                </span>
                                <h2>{s.plate.items[0].food.name}</h2>
                                <MacroRow plate={s.plate} />
                                <div className="card-actions">
                                  <button
                                    className="button secondary"
                                    onClick={() => openSaved(s.id)}
                                  >
                                    View & edit
                                  </button>
                                  <button
                                    className="text-button"
                                    onClick={() => remove("saved", s.id)}
                                  >
                                    Unsave
                                  </button>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      ) : (
                        <div className="empty-state">
                          <Bookmark />
                          <h2>A good plate is worth keeping.</h2>
                          <p>
                            Save a plate from Your next bite, then come back to
                            edit it here.
                          </p>
                        </div>
                      )
                    ) : personalTab === "history" ? (
                      library.history.length ? (
                        <div className="history-list">
                          {library.history.map((m) => (
                            <article className="history-row" key={m.id}>
                              <div className="history-date">
                                <CalendarDays size={18} />
                                <span>
                                  {new Date(
                                    m.eatenOn + "T12:00:00",
                                  ).toLocaleDateString(undefined, {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                                <small>{m.plate.meal}</small>
                              </div>
                              <div>
                                <h3>{m.plate.items[0].food.name}</h3>
                                <p>
                                  {m.plate.hall} ·{" "}
                                  {displayNumber(m.plate.totals.calories)} kcal
                                  · {displayNumber(m.plate.totals.protein, 1)}g
                                  protein
                                </p>
                                <small>Menu source: {m.plate.sourceDate}</small>
                              </div>
                              <div className="card-actions">
                                <button
                                  className="text-button"
                                  onClick={() =>
                                    setLogDraft({
                                      id: m.id,
                                      plate: structuredClone(m.plate),
                                      eatenOn: m.eatenOn,
                                      edit: true,
                                    })
                                  }
                                >
                                  Edit
                                </button>
                                <button
                                  className="text-button"
                                  onClick={() => remove("meal", m.id)}
                                >
                                  Remove
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      ) : (
                        <div className="empty-state">
                          <CalendarDays />
                          <h2>Your history starts with a meal.</h2>
                          <p>
                            Use “I ate this” on a plate to confirm the portions
                            and date.
                          </p>
                        </div>
                      )
                    ) : personalTab === "feedback" ? (
                      <section className="chat-review">
                        <h2>Your answer feedback</h2>
                        <p>
                          Review answers you rated. These examples help us
                          improve prompts and tests; they do not automatically
                          train the model.
                        </p>
                        <button
                          className="button secondary"
                          disabled={!chatReviews.length}
                          onClick={() => {
                            const blob = new Blob(
                              [JSON.stringify(chatReviews, null, 2)],
                              { type: "application/json" },
                            );
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = "next-bite-chat-feedback.json";
                            a.click();
                            setTimeout(() => URL.revokeObjectURL(url), 1000);
                          }}
                        >
                          Download my feedback
                        </button>
                        {chatReviews.map((r) => (
                          <article key={r.id}>
                            <span>
                              {r.rating === 1 ? "Helpful" : "Needs improvement"}
                            </span>
                            <h3>{r.question}</h3>
                            <p>{r.answer}</p>
                          </article>
                        ))}
                        {!chatReviews.length && (
                          <p>
                            No feedback yet. Rate an answer in chat to save it
                            here.
                          </p>
                        )}
                      </section>
                    ) : (
                      <div className="favorites-grid">
                        {menu?.venues
                          .filter((v) => library.favorites.includes(v.id))
                          .map((v) => (
                            <article className="favorite-card" key={v.id}>
                              <h2>{v.name}</h2>
                              <VenueTags venue={v} />
                              <p>{v.address}</p>
                              <div className="card-actions">
                                <button
                                  className="button secondary"
                                  onClick={() => {
                                    setView("menus");
                                    setPodFilter("any");
                                    changeContext({
                                      ...context,
                                      hall: v.id,
                                      meal: servesMeal(v, context.meal)
                                        ? context.meal
                                        : "lunch",
                                    });
                                  }}
                                >
                                  Browse menu
                                </button>
                                <button
                                  className="text-button"
                                  onClick={() => favorite(v.id)}
                                >
                                  Unfavorite
                                </button>
                              </div>
                            </article>
                          ))}
                        {!library.favorites.length && (
                          <div className="empty-state">
                            <Heart />
                            <h2>Your regular spots belong here.</h2>
                            <p>
                              Tap the heart on a dining hall to keep it close.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </main>
        </>
      )}
      <footer className="site-footer">
        <div className="footer-brand">
          <BiteMark />
          <strong>Yale’s Next Bite</strong>
          <button className="text-button" onClick={() => setCredits(true)}>
            Photo & design credits
          </button>
        </div>
        <p className="product-disclaimer">{disclaimer}</p>
        <a href="https://hospitality.yale.edu" target="_blank" rel="noreferrer">
          Yale Hospitality’s official platforms
        </a>
        <small>
          Drafted by Codex (OpenAI), based on the direction of Julien Abbosh.
        </small>
      </footer>
      {preferences && (
        <Preferences
          profile={profile}
          initialMeal={context.meal}
          onSave={savePreferences}
          onClose={() => setPreferences(false)}
          busy={saving}
          error={error}
        />
      )}
      {locationOpen && (
        <Dialog
          title="Where are you starting from?"
          onClose={() => setLocationOpen(false)}
        >
          <p className="muted">
            Pick a landmark, or use your device location. It stays out of your
            saved profile.
          </p>
          <input
            className="location-search"
            aria-label="Search campus landmarks"
            placeholder="Sterling, Bass, Science Hill…"
            value={locationSearch}
            onChange={(e) => setLocationSearch(e.target.value)}
          />
          <div className="landmark-list">
            {[
              ...places.landmarks.map((p) => ({
                id: p.id,
                label: p.name,
                lat: p.lat,
                lng: p.lng,
              })),
              ...(menu?.venues
                .filter((v) => v.lat !== null && v.lng !== null)
                .map((v) => ({
                  id: v.id,
                  label: v.name,
                  lat: v.lat!,
                  lng: v.lng!,
                })) || []),
            ]
              .filter((p) =>
                p.label.toLowerCase().includes(locationSearch.toLowerCase()),
              )
              .map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    changeContext({
                      ...context,
                      location: { label: p.label, lat: p.lat, lng: p.lng },
                    });
                    setLocationOpen(false);
                  }}
                >
                  <MapPin size={16} />
                  {p.label}
                </button>
              ))}
          </div>
          <button
            className="button primary device-location"
            onClick={locate}
            disabled={locating}
          >
            <LocateFixed size={17} />
            {locating ? "Finding your location…" : "Use my location"}
          </button>
          <p className="fineprint">
            We compare approximate straight-line distances to campus buildings.
            These aren’t walking routes. Device coordinates are used by this
            site for this visit; only the place label and approximate distances
            are supplied to the model.
          </p>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          {context.location && (
            <button
              className="text-button"
              onClick={() => {
                changeContext({ ...context, location: null });
                setLocationOpen(false);
              }}
            >
              Clear my starting point
            </button>
          )}
        </Dialog>
      )}
      {foodDetail && (
        <NutritionLabel
          food={foodDetail}
          sourceUrl={foodSource}
          onClose={() => setFoodDetail(null)}
        />
      )}
      {mealSuccess && (
        <Dialog
          title={mealSuccess.edit ? "Meal updated" : "Meal recorded"}
          onClose={() => setMealSuccess(null)}
        >
          <div className="meal-success" role="status">
            <div className="success-seal">
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="29" />
                <path d="m18 32 9 9 19-20" />
              </svg>
            </div>
            <h3>Added to your story.</h3>
            <p>{mealSuccess.name}</p>
            <p>Your portions are saved in My table.</p>
            <div className="success-actions">
              <button
                className="button secondary"
                onClick={() => {
                  setMealSuccess(null);
                  setView("personal");
                  setPersonalTab("history");
                }}
              >
                View meal history
              </button>
              <button
                className="button primary"
                onClick={() => setMealSuccess(null)}
              >
                Done
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {logDraft && (
        <Dialog
          title={
            logDraft.edit
              ? "Edit your recorded meal"
              : "Did this make it onto your plate?"
          }
          onClose={() => {
            if (!saving) setLogDraft(null);
          }}
        >
          <p className="muted">
            Confirm what you actually ate. You can adjust each portion first.
          </p>
          <label className="field">
            Date eaten
            <input
              type="date"
              value={logDraft.eatenOn}
              max={today}
              onChange={(e) =>
                setLogDraft({ ...logDraft, eatenOn: e.target.value })
              }
            />
          </label>
          <p className="log-menu-date">
            {logDraft.plate.hall} · {logDraft.plate.meal} · menu from{" "}
            {logDraft.plate.sourceDate}
          </p>
          <PortionRows
            plate={logDraft.plate}
            onChange={(plate) => setLogDraft({ ...logDraft, plate })}
            onFood={(food) =>
              showFood(food, plateFoodSource(logDraft.plate, food))
            }
          />
          <MacroRow plate={logDraft.plate} />
          <p className="fineprint">
            The menu date and the date you ate are recorded separately.
            Nutrition is an estimate of the portions you confirm.
          </p>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="text-button"
              onClick={() => setLogDraft(null)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              className="button primary"
              disabled={saving || !logDraft.eatenOn || logDraft.eatenOn > today}
              onClick={confirmMeal}
            >
              {saving
                ? "Saving…"
                : logDraft.edit
                  ? "Save changes"
                  : "Confirm I ate this"}
            </button>
          </div>
        </Dialog>
      )}
      {podInfo && (
        <Dialog
          title="A different pod, a different menu"
          onClose={() => setPodInfo(false)}
        >
          <p>
            A pod is a group of residential dining halls that follows the same
            menu cycle. Yale has three pods, each on a different week of a
            four-week rotation. Choosing another color is a useful way to find a
            different dinner.
          </p>
          {["blue", "purple", "orange"].map((p) => (
            <section className="pod-explanation" key={p}>
              <span className={"tag pod-" + p}>{p} pod</span>
              <p>
                {menu?.venues
                  .filter((v) => v.pod === p)
                  .map((v) => v.name)
                  .join(" · ")}
              </p>
            </section>
          ))}
          <p>
            For example, Branford and Saybrook share the purple rotation. To
            explore another menu, try a blue or orange pod. Individual specials,
            pizza and wok stations can still differ between halls.
          </p>
          <p>
            Weekday Greens, Grains & Grill lunch: Davenport, Jonathan Edwards,
            Pierson, Timothy Dwight and Trumbull. The other residential colleges
            serve the standard lunch rotation. Menus and individual offerings
            can still vary.
          </p>
          <a
            className="text-link"
            href="https://hospitality.yale.edu/about/food-philosophy/menu-rotations"
            target="_blank"
            rel="noreferrer"
          >
            Yale’s menu rotations <ExternalLink size={14} />
          </a>
        </Dialog>
      )}
      {credits && (
        <Dialog
          title="Photo & design credits"
          onClose={() => setCredits(false)}
          wide
        >
          <p>
            Dish photographs are illustrations of similar food, not photographs
            of Yale’s actual serving. Each photograph retains its original
            license; images may be cropped for display.
          </p>
          <p className="fineprint">
            YaleNew typeface used for this Yale student project under Yale
            Identity’s Yale-community policy. Arial provides the sans-serif
            companion. Yale blue: #00356b.
          </p>
          <div className="photo-credits">
            {photoCredits.map((p, i) => (
              <div key={p.src + "-" + i}>
                <strong>{p.dishName}</strong>
                <span>
                  {p.authorUrl ? (
                    <a href={p.authorUrl} target="_blank" rel="noreferrer">
                      {p.author}
                    </a>
                  ) : (
                    p.author
                  )}{" "}
                  ·{" "}
                  <a href={p.licenseUrl} target="_blank" rel="noreferrer">
                    {p.license}
                  </a>{" "}
                  ·{" "}
                  <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                    Source
                  </a>
                </span>
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}

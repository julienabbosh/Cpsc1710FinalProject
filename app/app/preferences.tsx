"use client";
import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { Dialog } from "./components";
import {
  cuisineOptions,
  forMeal,
  mealChoices,
  withMeal,
  podColleges,
  type Profile,
  type MealPreferences,
} from "../lib/domain";
export default function Preferences({
  profile,
  initialMeal,
  onSave,
  onClose,
  busy,
  error,
}: {
  profile: Profile;
  initialMeal: "lunch" | "dinner";
  onSave: (p: Profile) => void;
  onClose: () => void;
  busy: boolean;
  error: string;
}) {
  const [allDraft, setDraft] = useState(profile),
    [meal, setMeal] = useState(initialMeal),
    [step, setStep] = useState(0);
  const draft = forMeal(allDraft, meal);
  const change = <K extends keyof MealPreferences | "consent">(
    k: K,
    v: Profile[K],
  ) =>
    setDraft(
      k === "consent"
        ? { ...allDraft, consent: v as boolean }
        : withMeal(allDraft, meal, { ...mealChoices(allDraft, meal), [k]: v }),
    );
  return (
    <Dialog
      title={
        [
          "A little about your taste",
          "What makes a good meal?",
          "Your dining day",
        ][step]
      }
      onClose={onClose}
    >
      <div className="preference-meals" aria-label="Preferences for">
        {(["lunch", "dinner"] as const).map((m) => (
          <button
            key={m}
            aria-pressed={meal === m}
            className={meal === m ? "active" : ""}
            onClick={() => setMeal(m)}
          >
            {m === "lunch" ? "Lunch" : "Dinner"}
          </button>
        ))}
      </div>
      <p className="hint">
        Your usual {meal} choices. These help us suggest a meal; you can ask for
        something different.
      </p>
      <p className="muted">{step + 1} of 3 · Change these whenever you like.</p>
      <div className="form-progress">
        {[0, 1, 2].map((i) => (
          <span key={i} className={step >= i ? "filled" : ""} />
        ))}
      </div>
      {step === 0 ? (
        <>
          <fieldset>
            <legend>How do you like to eat?</legend>
            <div className="choice-grid">
              {[
                ["flexible", "A bit of everything"],
                ["meat", "Meat & fish"],
                ["vegetarian", "Vegetarian"],
                ["vegan", "Vegan"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  className={draft.diet === id ? "chosen" : ""}
                  aria-pressed={draft.diet === id}
                  onClick={() => change("diet", id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Flavors & cuisines you enjoy</legend>
            <p className="hint">Choose as many as you like.</p>
            <div className="chips">
              {cuisineOptions.map((c) => (
                <button
                  key={c}
                  className={draft.cuisines.includes(c) ? "chosen" : ""}
                  aria-pressed={draft.cuisines.includes(c)}
                  onClick={() =>
                    change(
                      "cuisines",
                      draft.cuisines.includes(c)
                        ? draft.cuisines.filter((x) => x !== c)
                        : [...draft.cuisines, c],
                    )
                  }
                >
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="field">
            Ingredients you prefer to skip
            <input
              value={draft.dislikes}
              onChange={(e) => change("dislikes", e.target.value)}
              placeholder="Mushrooms, olives…"
              maxLength={300}
            />
            <small>Separate ingredients with commas.</small>
          </label>
        </>
      ) : step === 1 ? (
        <>
          <fieldset>
            <legend>Your main priority</legend>
            <div className="choice-grid">
              {[
                ["balanced", "A balanced plate"],
                ["protein", "More protein"],
                ["lighter", "Something lighter"],
                ["plant", "More plants"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  className={draft.goal === id ? "chosen" : ""}
                  aria-pressed={draft.goal === id}
                  onClick={() => change("goal", id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="target-grid">
            {(["calories", "protein"] as const).map((k) => (
              <label className="field" key={k}>
                {k === "calories"
                  ? "Calories per meal"
                  : "Minimum protein per meal"}
                <div className="target-stepper">
                  <button
                    aria-label={"Decrease " + k}
                    onClick={() =>
                      change(
                        k,
                        Math.max(
                          k === "calories" ? 200 : 5,
                          draft[k] - (k === "calories" ? 50 : 5),
                        ),
                      )
                    }
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    aria-label={
                      k === "calories" ? "Calorie target" : "Protein target"
                    }
                    type="number"
                    min={k === "calories" ? 200 : 5}
                    max={k === "calories" ? 1800 : 180}
                    step={k === "calories" ? 50 : 5}
                    value={draft[k]}
                    onChange={(e) => change(k, Number(e.target.value))}
                  />
                  <button
                    aria-label={"Increase " + k}
                    onClick={() =>
                      change(
                        k,
                        Math.min(
                          k === "calories" ? 1800 : 180,
                          draft[k] + (k === "calories" ? 50 : 5),
                        ),
                      )
                    }
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <small>
                  {k === "calories" ? "kcal" : "grams"} · a starting point you
                  can adjust
                </small>
              </label>
            ))}
          </div>
          <label className="field">
            Anything else you want from your food?
            <textarea
              rows={3}
              maxLength={500}
              value={draft.nutritionFocus}
              onChange={(e) => change("nutritionFocus", e.target.value)}
              placeholder="I want to maximize protein, get more vitamin C and iron, and keep sodium lower."
            />
          </label>
          <div className="chips small-chips">
            {[
              "More vitamin C",
              "More iron",
              "More vitamin D",
              "More fiber",
              "Less sodium",
            ].map((s) => (
              <button
                key={s}
                onClick={() =>
                  change(
                    "nutritionFocus",
                    [draft.nutritionFocus, s].filter(Boolean).join(". "),
                  )
                }
              >
                {s}
              </button>
            ))}
          </div>
          <p className="hint">
            We aim within 10% of your calorie target and at least your protein
            minimum. We use published nutrients when available, and leave
            missing values unknown.
          </p>
        </>
      ) : (
        <>
          <fieldset>
            <legend>Your usual kind of dining</legend>
            <div className="choice-grid">
              {[
                ["any", "Anywhere on campus"],
                ["residential", "Residential colleges"],
                ["commons", "Commons"],
                ["grab", "Grab-and-go"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  className={draft.venue === id ? "chosen" : ""}
                  aria-pressed={draft.venue === id}
                  onClick={() => change("venue", id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Residential pods you tend to visit</legend>
            <p className="hint">
              Choose any you like, or leave all open. We’ll still compare the
              other pods.
            </p>
            <div className="pod-preferences">
              {Object.entries(podColleges).map(([pod, colleges]) => (
                <button
                  key={pod}
                  className={
                    "pod-choice pod-" +
                    pod +
                    (draft.pods?.includes(pod) ? " chosen" : "")
                  }
                  aria-pressed={draft.pods?.includes(pod) || false}
                  onClick={() =>
                    change(
                      "pods",
                      draft.pods?.includes(pod)
                        ? draft.pods.filter((x) => x !== pod)
                        : [...(draft.pods || []), pod],
                    )
                  }
                >
                  <strong>{pod[0].toUpperCase() + pod.slice(1)} pod</strong>
                  <small>{colleges}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <label className="check-row">
            <input
              type="checkbox"
              checked={draft.salad}
              onChange={(e) => change("salad", e.target.checked)}
            />
            <span>
              Include salad-bar options
              <small>
                These are separately listed; availability can vary by meal.
              </small>
            </span>
          </label>
          <label className="check-row ai-consent">
            <input
              type="checkbox"
              checked={draft.consent}
              onChange={(e) => change("consent", e.target.checked)}
            />
            <span>
              Enable the dining conversation
              <small>
                Selected preferences, menu choices and messages go to OpenRouter
                and its model provider. Your account name and email aren’t
                included. Only answers you rate are saved to your feedback list;
                providers may retain requests.
              </small>
            </span>
          </label>
          <p className="hint">
            Your profile, saved plates and confirmed meals are private to your
            account.
          </p>
          <button
            className="text-button"
            onClick={() =>
              setDraft(
                withMeal(
                  allDraft,
                  meal === "lunch" ? "dinner" : "lunch",
                  mealChoices(allDraft, meal),
                ),
              )
            }
          >
            Use these choices for {meal === "lunch" ? "dinner" : "lunch"} too
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button
          className="text-button"
          onClick={() => (step ? setStep(step - 1) : onClose())}
          disabled={busy}
        >
          {step ? "Back" : "Later"}
        </button>
        {step < 2 ? (
          <button className="button primary" onClick={() => setStep(step + 1)}>
            Continue
          </button>
        ) : (
          <button
            className="button primary"
            disabled={busy}
            onClick={() => onSave(allDraft)}
          >
            {busy ? "Saving…" : "Find my next bite"}
          </button>
        )}
      </div>
    </Dialog>
  );
}

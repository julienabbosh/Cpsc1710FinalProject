import { z } from "zod";
import { cuisineOptions } from "./domain";
const mealPreferencesSchema = z.object({
  diet: z.enum(["flexible", "meat", "vegetarian", "vegan"]),
  goal: z.enum(["balanced", "protein", "lighter", "plant"]),
  cuisines: z.array(z.enum(cuisineOptions)).max(cuisineOptions.length),
  venue: z.enum(["any", "residential", "commons", "grab"]),
  dislikes: z.string().max(300),
  calories: z.number().min(200).max(1800),
  protein: z.number().min(5).max(180),
  nutritionFocus: z.string().max(500).default(""),
  salad: z.boolean(),
  pods: z
    .array(z.enum(["blue", "purple", "orange"]))
    .max(3)
    .default([]),
});
export const profileSchema = mealPreferencesSchema.extend({
  consent: z.boolean(),
  meals: z
    .object({ lunch: mealPreferencesSchema, dinner: mealPreferencesSchema })
    .optional(),
});
export const pointSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    label: z.string().max(100),
  })
  .nullable()
  .optional();
export const chatSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  meal: z.enum(["lunch", "dinner"]),
  hall: z.string().max(100),
  location: pointSchema,
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(3000),
      }),
    )
    .max(6)
    .default([]),
  exclude: z.array(z.string().max(200)).max(20).default([]),
  currentPlateId: z.string().max(200).optional(),
});
export const plateInputSchema = z
  .object({
    hallId: z.string().max(100),
    serviceId: z.string().max(100),
    meal: z.enum(["lunch", "dinner"]),
    items: z
      .array(
        z.object({
          foodId: z.string().max(100),
          amount: z.number().min(0.125).max(5),
        }),
      )
      .min(1)
      .max(12),
  })
  .refine(
    (p) => new Set(p.items.map((i) => i.foodId)).size === p.items.length,
    "Duplicate foods",
  );
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => {
    const x = new Date(d + "T12:00:00Z");
    return !Number.isNaN(+x) && x.toISOString().slice(0, 10) === d;
  }, "Invalid date");

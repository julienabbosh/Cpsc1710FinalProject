import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey(),
  data: text("data").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  plateId: text("plate_id").notNull(),
  rating: integer("rating").notNull(),
  createdAt: text("created_at").notNull(),
});
export const usage = sqliteTable("usage", {
  id: text("id").primaryKey(),
  calls: integer("calls").notNull().default(0),
});
export const chatFeedback = sqliteTable("chat_feedback", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  rating: integer("rating").notNull(),
  createdAt: text("created_at").notNull(),
});
export const savedPlates = sqliteTable("saved_plates", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  data: text("data").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export const favorites = sqliteTable("favorites", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  hallId: text("hall_id").notNull(),
});
export const mealLogs = sqliteTable("meal_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  data: text("data").notNull(),
  eatenOn: text("eaten_on").notNull(),
  createdAt: text("created_at").notNull(),
});

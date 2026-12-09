CREATE TABLE `chat_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`rating` integer NOT NULL,
	`created_at` text NOT NULL
);

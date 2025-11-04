-- Add CASCADE DELETE to foreign keys for room management
-- SQLite doesn't support ALTER FOREIGN KEY, so we need to recreate tables

-- Step 1: Recreate room_cards table with CASCADE DELETE
PRAGMA foreign_keys=OFF;
--> statement-breakpoint
CREATE TABLE `room_cards_new` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`room_id` text NOT NULL,
	`card_id` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `room_cards_new` SELECT * FROM `room_cards`;
--> statement-breakpoint
DROP TABLE `room_cards`;
--> statement-breakpoint
ALTER TABLE `room_cards_new` RENAME TO `room_cards`;
--> statement-breakpoint

-- Step 2: Recreate games table with CASCADE DELETE
CREATE TABLE `games_new` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`selected_card_id` integer NOT NULL,
	`politician_player_id` text,
	`detective_player_ids` text NOT NULL,
	`questions_count` integer DEFAULT 0 NOT NULL,
	`result` text,
	`guessed_card_id` integer,
	`started_at` integer DEFAULT (unixepoch()) NOT NULL,
	`finished_at` integer,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`selected_card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`guessed_card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `games_new` SELECT * FROM `games`;
--> statement-breakpoint
DROP TABLE `games`;
--> statement-breakpoint
ALTER TABLE `games_new` RENAME TO `games`;
--> statement-breakpoint

-- Step 3: Recreate questions table with CASCADE DELETE
CREATE TABLE `questions_new` (
	`id` text PRIMARY KEY NOT NULL,
	`game_id` text NOT NULL,
	`question_number` integer NOT NULL,
	`question_text` text NOT NULL,
	`asker_player_id` text NOT NULL,
	`answer` text,
	`answered_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `questions_new` SELECT * FROM `questions`;
--> statement-breakpoint
DROP TABLE `questions`;
--> statement-breakpoint
ALTER TABLE `questions_new` RENAME TO `questions`;
--> statement-breakpoint

-- Step 4: Recreate player_sessions table with CASCADE DELETE
CREATE TABLE `player_sessions_new` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text,
	`user_id` text,
	`display_name` text NOT NULL,
	`role` text,
	`is_host` integer DEFAULT false NOT NULL,
	`is_connected` integer DEFAULT true NOT NULL,
	`connected_at` integer DEFAULT (unixepoch()) NOT NULL,
	`disconnected_at` integer,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `player_sessions_new` SELECT * FROM `player_sessions`;
--> statement-breakpoint
DROP TABLE `player_sessions`;
--> statement-breakpoint
ALTER TABLE `player_sessions_new` RENAME TO `player_sessions`;
--> statement-breakpoint
PRAGMA foreign_keys=ON;

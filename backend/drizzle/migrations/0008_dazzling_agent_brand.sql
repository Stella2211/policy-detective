DROP TABLE `games`;--> statement-breakpoint
DROP TABLE `questions`;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_player_sessions` (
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
INSERT INTO `__new_player_sessions`("id", "room_id", "user_id", "display_name", "role", "is_host", "is_connected", "connected_at", "disconnected_at") SELECT "id", "room_id", "user_id", "display_name", "role", "is_host", "is_connected", "connected_at", "disconnected_at" FROM `player_sessions`;--> statement-breakpoint
DROP TABLE `player_sessions`;--> statement-breakpoint
ALTER TABLE `__new_player_sessions` RENAME TO `player_sessions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_room_cards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`room_id` text NOT NULL,
	`card_id` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_room_cards`("id", "room_id", "card_id", "created_at") SELECT "id", "room_id", "card_id", "created_at" FROM `room_cards`;--> statement-breakpoint
DROP TABLE `room_cards`;--> statement-breakpoint
ALTER TABLE `__new_room_cards` RENAME TO `room_cards`;
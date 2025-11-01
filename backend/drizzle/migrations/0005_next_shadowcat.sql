-- Add host_player_id column to rooms table
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`host_player_id` text,
	`is_public` integer DEFAULT true NOT NULL,
	`password` text,
	`max_players` integer DEFAULT 3 NOT NULL,
	`status` text DEFAULT 'matching' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`closed_at` integer
);
--> statement-breakpoint
INSERT INTO `__new_rooms`("id", "name", "is_public", "password", "max_players", "status", "created_at", "closed_at") SELECT "id", "name", "is_public", "password", "max_players", "status", "created_at", "closed_at" FROM `rooms`;--> statement-breakpoint
DROP TABLE `rooms`;--> statement-breakpoint
ALTER TABLE `__new_rooms` RENAME TO `rooms`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint

-- Add is_host column to player_sessions table
ALTER TABLE `player_sessions` ADD `is_host` integer DEFAULT false NOT NULL;
CREATE TABLE `devotionals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`publish_date` text NOT NULL,
	`title` text NOT NULL,
	`scripture_reference` text NOT NULL,
	`scripture_text` text,
	`body` text NOT NULL,
	`prayer` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `devotionals_publish_date_unique` ON `devotionals` (`publish_date`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL
);

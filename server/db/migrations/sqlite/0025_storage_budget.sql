CREATE TABLE `storage_budget` (
	`id` integer PRIMARY KEY NOT NULL,
	`day` integer NOT NULL,
	`class_a` integer NOT NULL,
	`class_b` integer NOT NULL,
	`uploaded` integer NOT NULL
);
--> statement-breakpoint
-- Reserve 250 MB for pre-existing objects. Never re-seed on startup.
INSERT INTO storage_budget VALUES (1, 0, 0, 0, 250000000);

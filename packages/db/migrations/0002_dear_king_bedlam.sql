CREATE TABLE `store_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`store_name` text NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`payment_provider` text DEFAULT 'manual' NOT NULL,
	`setup_completed_at` integer,
	`metadata` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);

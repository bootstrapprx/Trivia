ALTER TABLE `users` ADD `termsStatus` enum('pending','accepted') DEFAULT 'pending' NOT NULL;
--> statement-breakpoint
ALTER TABLE `users` ADD `termsVersion` varchar(32);
--> statement-breakpoint
ALTER TABLE `users` ADD `termsAcceptedAt` timestamp NULL;
--> statement-breakpoint
UPDATE `users` SET `termsStatus` = 'accepted', `termsVersion` = '2026-12-01', `termsAcceptedAt` = COALESCE(`createdAt`, CURRENT_TIMESTAMP) WHERE `termsStatus` = 'pending';

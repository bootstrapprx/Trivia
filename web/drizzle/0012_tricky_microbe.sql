CREATE TABLE `admin_permissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`canImportContent` int NOT NULL DEFAULT 0,
	`canModerateFeed` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `admin_permissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_permissions_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `share_card_comments` ADD `parentId` int;--> statement-breakpoint
ALTER TABLE `share_card_comments` ADD `mentions` text;--> statement-breakpoint
CREATE INDEX `admin_permissions_user_idx` ON `admin_permissions` (`userId`);--> statement-breakpoint
CREATE INDEX `share_card_comments_parent_idx` ON `share_card_comments` (`parentId`);
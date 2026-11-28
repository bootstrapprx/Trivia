CREATE TABLE `share_cards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`format` enum('story','linkedin','whatsapp','twitter') NOT NULL,
	`theme` enum('editorial','celebratory','minimal','achievement','ranking','seasonal') NOT NULL,
	`primaryColor` varchar(7) NOT NULL,
	`accentColor` varchar(7) NOT NULL,
	`customMessage` varchar(180) NOT NULL,
	`score` int NOT NULL DEFAULT 0,
	`correct` int NOT NULL DEFAULT 0,
	`total` int NOT NULL DEFAULT 0,
	`streak` int NOT NULL DEFAULT 0,
	`imageData` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `share_cards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `share_cards_user_idx` ON `share_cards` (`userId`);--> statement-breakpoint
CREATE INDEX `share_cards_created_idx` ON `share_cards` (`createdAt`);
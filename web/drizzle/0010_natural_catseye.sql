CREATE TABLE `share_card_posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`shareCardId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`format` enum('story','linkedin','whatsapp','twitter') NOT NULL,
	`theme` enum('editorial','celebratory','minimal','achievement','ranking','seasonal') NOT NULL,
	`imageData` text NOT NULL,
	`score` int NOT NULL DEFAULT 0,
	`streak` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `share_card_posts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `share_card_reactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`type` enum('like','celebrate') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `share_card_reactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `share_card_posts_created_idx` ON `share_card_posts` (`createdAt`);--> statement-breakpoint
CREATE INDEX `share_card_posts_user_idx` ON `share_card_posts` (`userId`);--> statement-breakpoint
CREATE INDEX `share_card_reactions_post_idx` ON `share_card_reactions` (`postId`);--> statement-breakpoint
CREATE INDEX `share_card_reactions_user_idx` ON `share_card_reactions` (`userId`);
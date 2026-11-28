CREATE TABLE `community_replies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`body` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `community_replies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `community_replies_post_idx` ON `community_replies` (`postId`);--> statement-breakpoint
CREATE INDEX `community_replies_user_idx` ON `community_replies` (`userId`);
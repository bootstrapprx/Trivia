CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`actorId` int,
	`postId` int,
	`type` enum('reaction','comment','report','moderation') NOT NULL,
	`message` varchar(240) NOT NULL,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `share_card_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`body` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `share_card_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `share_card_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`reporterId` int NOT NULL,
	`reason` varchar(180) NOT NULL,
	`status` enum('pending','reviewed','removed','dismissed') NOT NULL DEFAULT 'pending',
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `share_card_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `notifications_user_idx` ON `notifications` (`userId`);--> statement-breakpoint
CREATE INDEX `notifications_created_idx` ON `notifications` (`createdAt`);--> statement-breakpoint
CREATE INDEX `share_card_comments_post_idx` ON `share_card_comments` (`postId`);--> statement-breakpoint
CREATE INDEX `share_card_comments_user_idx` ON `share_card_comments` (`userId`);--> statement-breakpoint
CREATE INDEX `share_card_reports_post_idx` ON `share_card_reports` (`postId`);--> statement-breakpoint
CREATE INDEX `share_card_reports_status_idx` ON `share_card_reports` (`status`);
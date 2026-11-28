CREATE TABLE `attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`correct` int NOT NULL,
	`total` int NOT NULL,
	`minutes` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `modules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trackId` int NOT NULL,
	`subjectId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`type` varchar(40) NOT NULL,
	`durationMinutes` int NOT NULL,
	`orderIndex` int NOT NULL,
	`videoUrl` text,
	CONSTRAINT `modules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subjectId` int NOT NULL,
	`topic` varchar(180) NOT NULL,
	`difficulty` enum('Básica','Intermediária','Avançada') NOT NULL,
	`prompt` text NOT NULL,
	`options` text NOT NULL,
	`answerIndex` int NOT NULL,
	`explanation` text NOT NULL,
	CONSTRAINT `questions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `review_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`questionId` int NOT NULL,
	`status` enum('open','done') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `review_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(140) NOT NULL,
	`slug` varchar(140) NOT NULL,
	CONSTRAINT `subjects_id` PRIMARY KEY(`id`),
	CONSTRAINT `subjects_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `tracks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(180) NOT NULL,
	`exam` varchar(120) NOT NULL,
	`description` text,
	CONSTRAINT `tracks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `attempts_user_idx` ON `attempts` (`userId`);--> statement-breakpoint
CREATE INDEX `modules_track_idx` ON `modules` (`trackId`);--> statement-breakpoint
CREATE INDEX `questions_subject_idx` ON `questions` (`subjectId`);--> statement-breakpoint
CREATE INDEX `review_user_idx` ON `review_items` (`userId`);
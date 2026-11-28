CREATE TABLE `question_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`questionId` int NOT NULL,
	`body` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `question_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_goals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`goalDate` varchar(10) NOT NULL,
	`title` varchar(180) NOT NULL,
	`minutes` int NOT NULL DEFAULT 25,
	`completed` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_goals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `review_items` ADD `isFavorite` int DEFAULT 1 NOT NULL;--> statement-breakpoint
CREATE INDEX `comments_question_idx` ON `question_comments` (`questionId`);--> statement-breakpoint
CREATE INDEX `study_goals_user_idx` ON `study_goals` (`userId`);
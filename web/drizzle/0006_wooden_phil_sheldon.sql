CREATE TABLE `study_summaries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subjectId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`fileKey` text NOT NULL,
	`fileUrl` text NOT NULL,
	`fileSize` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_summaries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `study_summaries_user_idx` ON `study_summaries` (`userId`);--> statement-breakpoint
CREATE INDEX `study_summaries_subject_idx` ON `study_summaries` (`subjectId`);
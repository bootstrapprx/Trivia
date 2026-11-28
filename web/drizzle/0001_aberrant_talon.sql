CREATE TABLE `study_reminders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`kind` enum('resume_track','mock_exam') NOT NULL,
	`title` varchar(180) NOT NULL,
	`cron` varchar(64) NOT NULL,
	`scheduleCronTaskUid` varchar(65),
	`enabled` int NOT NULL DEFAULT 1,
	`nextExecutionAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_reminders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `study_reminders_user_idx` ON `study_reminders` (`userId`);--> statement-breakpoint
CREATE INDEX `study_reminders_task_uid_idx` ON `study_reminders` (`scheduleCronTaskUid`);
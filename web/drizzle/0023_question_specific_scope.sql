ALTER TABLE `questions` ADD `organization` varchar(160);--> statement-breakpoint
ALTER TABLE `questions` ADD `isSpecific` int DEFAULT 0 NOT NULL;
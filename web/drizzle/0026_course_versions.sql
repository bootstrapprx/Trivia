ALTER TABLE `tracks` ADD `courseThemeId` varchar(140);--> statement-breakpoint
ALTER TABLE `tracks` ADD `courseThemeTitle` varchar(180);--> statement-breakpoint
ALTER TABLE `tracks` ADD `courseDepth` enum('mais','180','360');--> statement-breakpoint
ALTER TABLE `tracks` ADD `catalogVisible` int DEFAULT 1 NOT NULL;

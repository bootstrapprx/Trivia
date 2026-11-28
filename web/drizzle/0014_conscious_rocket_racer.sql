ALTER TABLE `study_goals` ADD `moduleId` int;--> statement-breakpoint
CREATE INDEX `study_goals_module_idx` ON `study_goals` (`moduleId`);
ALTER TABLE `attempts` ADD `layer` enum('180','trivia','360') DEFAULT '360' NOT NULL;--> statement-breakpoint
ALTER TABLE `study_goals` ADD `layer` enum('180','trivia','360') DEFAULT '360' NOT NULL;--> statement-breakpoint
ALTER TABLE `tracks` ADD `layer` enum('180','trivia','360') DEFAULT '360' NOT NULL;--> statement-breakpoint
CREATE INDEX `attempts_layer_idx` ON `attempts` (`layer`);--> statement-breakpoint
CREATE INDEX `study_goals_layer_idx` ON `study_goals` (`layer`);
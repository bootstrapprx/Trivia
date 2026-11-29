ALTER TABLE `attempts` MODIFY COLUMN `layer` enum('trivia','180','360') NOT NULL DEFAULT 'trivia';--> statement-breakpoint
ALTER TABLE `study_goals` MODIFY COLUMN `layer` enum('trivia','180','360') NOT NULL DEFAULT 'trivia';--> statement-breakpoint
ALTER TABLE `tracks` MODIFY COLUMN `layer` enum('trivia','180','360') NOT NULL DEFAULT 'trivia';--> statement-breakpoint
ALTER TABLE `modules` ADD `source` varchar(32);--> statement-breakpoint
ALTER TABLE `modules` ADD `sourceId` varchar(140);--> statement-breakpoint
ALTER TABLE `questions` ADD `source` varchar(32);--> statement-breakpoint
ALTER TABLE `questions` ADD `sourceId` varchar(140);--> statement-breakpoint
ALTER TABLE `tracks` ADD `source` varchar(32);--> statement-breakpoint
ALTER TABLE `tracks` ADD `sourceId` varchar(140);--> statement-breakpoint
CREATE INDEX `modules_source_idx` ON `modules` (`source`,`sourceId`);--> statement-breakpoint
CREATE INDEX `questions_source_idx` ON `questions` (`source`,`sourceId`);--> statement-breakpoint
UPDATE `tracks` SET `layer` = CASE WHEN `layer` = '180' THEN 'trivia' WHEN `layer` = 'trivia' THEN '180' ELSE `layer` END;--> statement-breakpoint
UPDATE `attempts` SET `layer` = CASE WHEN `layer` = '180' THEN 'trivia' WHEN `layer` = 'trivia' THEN '180' ELSE `layer` END;--> statement-breakpoint
UPDATE `study_goals` SET `layer` = CASE WHEN `layer` = '180' THEN 'trivia' WHEN `layer` = 'trivia' THEN '180' ELSE `layer` END;--> statement-breakpoint
UPDATE `layer_alert_preferences` SET `layer` = CASE WHEN `layer` = '180' THEN 'trivia' WHEN `layer` = 'trivia' THEN '180' ELSE `layer` END;--> statement-breakpoint
UPDATE `tracks` SET `title` = 'Trivia · Fundamentos para começar', `description` = 'Camada base para conteúdo estruturado, aulas e hábito de estudo.' WHERE `layer` = 'trivia' AND `title` = 'Base 180 · Fundamentos para começar';--> statement-breakpoint
UPDATE `tracks` SET `title` = '180 · Sprint de questões TCU', `description` = 'Camada de prática para questões, revisão e ritmo de prova.' WHERE `layer` = '180' AND `title` = 'Trivia · Sprint de questões TCU';--> statement-breakpoint

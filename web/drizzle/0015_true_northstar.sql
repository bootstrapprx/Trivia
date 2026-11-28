ALTER TABLE `notifications` MODIFY COLUMN `type` enum('reaction','comment','report','moderation','layer_progress') NOT NULL;--> statement-breakpoint
ALTER TABLE `study_goals` ADD `activityType` enum('aula','revisao','questoes') DEFAULT 'aula' NOT NULL;

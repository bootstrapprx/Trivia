ALTER TABLE `users` MODIFY COLUMN `role` enum('user','professor','admin') NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `question_comments` ADD `isPinned` int DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE TABLE `professor_materials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`authorId` int,
	`subjectId` int,
	`layer` enum('trivia','180','360') NOT NULL DEFAULT 'trivia',
	`kind` enum('apostila','resumo','aviso','video') NOT NULL DEFAULT 'apostila',
	`title` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`contentUrl` text,
	`pinned` int NOT NULL DEFAULT 0,
	`source` varchar(32),
	`sourceId` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `professor_materials_id` PRIMARY KEY(`id`)
);--> statement-breakpoint
CREATE INDEX `prof_materials_author_idx` ON `professor_materials` (`authorId`);--> statement-breakpoint
CREATE INDEX `prof_materials_layer_idx` ON `professor_materials` (`layer`);--> statement-breakpoint
CREATE INDEX `prof_materials_source_idx` ON `professor_materials` (`source`,`sourceId`);

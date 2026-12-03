CREATE TABLE IF NOT EXISTS `support_tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`name` varchar(140) NOT NULL,
	`email` varchar(320) NOT NULL,
	`category` enum('acesso','conteudo','tecnico','privacidade','outro') NOT NULL DEFAULT 'outro',
	`subject` varchar(180) NOT NULL,
	`message` text NOT NULL,
	`platform` enum('web','mobile') NOT NULL DEFAULT 'web',
	`status` enum('open','in_progress','resolved') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `support_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `support_tickets_user_idx` ON `support_tickets` (`userId`);
--> statement-breakpoint
CREATE INDEX `support_tickets_status_idx` ON `support_tickets` (`status`);

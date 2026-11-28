CREATE TABLE `layer_alert_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`layer` enum('180','trivia','360') NOT NULL,
	`enabled` int NOT NULL DEFAULT 1,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `layer_alert_preferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `layer_alert_preferences_user_layer_unique` UNIQUE(`userId`,`layer`)
);
--> statement-breakpoint
CREATE INDEX `layer_alert_preferences_user_idx` ON `layer_alert_preferences` (`userId`);
-- CreateTable
CREATE TABLE `OrderStatusHistory` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `orderId` INT NOT NULL,
    `fromStatus` INT NOT NULL,
    `toStatus` INT NOT NULL,
    `event` VARCHAR(191) NOT NULL,
    `operatorId` INT NULL,
    `operatorType` VARCHAR(191) NOT NULL DEFAULT 'system',
    `reason` VARCHAR(191) NULL,
    `metadata` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `OrderStatusHistory_orderId_idx`(`orderId`),
    INDEX `OrderStatusHistory_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Add columns to Order table
ALTER TABLE `Order` ADD COLUMN `lastStatusChange` DATETIME(3) NULL;
ALTER TABLE `Order` ADD COLUMN `statusVersion` INT NOT NULL DEFAULT 0;

-- Add foreign key constraint
ALTER TABLE `OrderStatusHistory` ADD CONSTRAINT `OrderStatusHistory_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
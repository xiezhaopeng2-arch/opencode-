-- AlterTable
ALTER TABLE `orders` ADD COLUMN `timeout_at` DATETIME NULL,
    ADD COLUMN `timeout_status` VARCHAR(20) NULL DEFAULT 'pending';

-- CreateTable
CREATE TABLE `order_timeout_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `order_id` INTEGER NOT NULL,
    `order_no` VARCHAR(50) NOT NULL,
    `user_id` INTEGER NOT NULL,
    `timeout_at` DATETIME NOT NULL,
    `cancelled_at` DATETIME NOT NULL,
    `reason` VARCHAR(255) NULL DEFAULT '超时自动取消',
    `inventory_restored` BOOLEAN NULL DEFAULT false,
    `coupon_restored` BOOLEAN NULL DEFAULT false,
    `details` TEXT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `order_timeout_logs_order_id_idx`(`order_id`),
    INDEX `order_timeout_logs_timeout_at_idx`(`timeout_at`),
    INDEX `order_timeout_logs_cancelled_at_idx`(`cancelled_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 添加索引以提高查询性能
CREATE INDEX `orders_timeout_status_idx` ON `orders`(`timeout_status`);
CREATE INDEX `orders_status_timeout_at_idx` ON `orders`(`status`, `timeout_at`);
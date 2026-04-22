-- 优惠券叠加规则优化迁移脚本
-- 创建时间: 2026-04-21

-- 1. 修改CouponTemplate表，添加新人券和领取限制字段
ALTER TABLE `CouponTemplate` 
ADD COLUMN `isNewUserCoupon` BOOLEAN NOT NULL DEFAULT false COMMENT '是否为新人券',
ADD COLUMN `weeklyLimit` INT NOT NULL DEFAULT 0 COMMENT '每周领取限制（0表示无限制）',
ADD COLUMN `dailyLimit` INT NOT NULL DEFAULT 0 COMMENT '每日领取限制（0表示无限制）',
ADD COLUMN `totalLimit` INT NOT NULL DEFAULT 0 COMMENT '总领取限制（0表示无限制）';

-- 2. 修改UserCoupon表，添加领取周数和日期字段
ALTER TABLE `UserCoupon` 
ADD COLUMN `acquiredWeek` INT NOT NULL DEFAULT 0 COMMENT '领取时的周数（用于每周限制）',
ADD COLUMN `acquiredDay` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '领取时的日期（用于每日限制）';

-- 3. 创建CouponLimitConfig表（优惠券领取限制配置表）
CREATE TABLE `CouponLimitConfig` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `templateId` INT NOT NULL,
  `weeklyLimit` INT NOT NULL DEFAULT 0 COMMENT '每周领取限制',
  `dailyLimit` INT NOT NULL DEFAULT 0 COMMENT '每日领取限制',
  `totalLimit` INT NOT NULL DEFAULT 0 COMMENT '总领取限制',
  `resetDay` INT NOT NULL DEFAULT 1 COMMENT '每周重置日（1-7，1表示周一）',
  `resetHour` INT NOT NULL DEFAULT 0 COMMENT '重置小时（0-23）',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `CouponLimitConfig_templateId_key` (`templateId`),
  CONSTRAINT `CouponLimitConfig_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `CouponTemplate` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 4. 为UserCoupon表添加索引
CREATE INDEX `UserCoupon_acquiredWeek_idx` ON `UserCoupon`(`acquiredWeek`);
CREATE INDEX `UserCoupon_acquiredDay_idx` ON `UserCoupon`(`acquiredDay`);

-- 5. 为CouponTemplate表添加索引
CREATE INDEX `CouponTemplate_isNewUserCoupon_idx` ON `CouponTemplate`(`isNewUserCoupon`);

-- 6. 插入示例数据（可选）
-- 插入一个新人券模板示例
INSERT INTO `CouponTemplate` (
  `name`, 
  `type`, 
  `value`, 
  `minAmount`, 
  `totalCount`, 
  `usedCount`, 
  `startTime`, 
  `endTime`, 
  `status`, 
  `isNewUserCoupon`, 
  `weeklyLimit`, 
  `dailyLimit`, 
  `totalLimit`
) VALUES (
  '新人专享优惠券',
  'fixed',
  20.00,
  100.00,
  1000,
  0,
  '2026-04-21 00:00:00',
  '2026-12-31 23:59:59',
  'active',
  true,
  0,
  0,
  1
);

-- 插入领取限制配置示例
INSERT INTO `CouponLimitConfig` (
  `templateId`,
  `weeklyLimit`,
  `dailyLimit`,
  `totalLimit`,
  `resetDay`,
  `resetHour`,
  `updatedAt`
) VALUES (
  (SELECT `id` FROM `CouponTemplate` WHERE `name` = '新人专享优惠券' LIMIT 1),
  0,
  0,
  1,
  1,
  0,
  CURRENT_TIMESTAMP(3)
);
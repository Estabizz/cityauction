-- Institution (bank / NBFC / ARC / HFC) sign-up portal.
-- Additive only: creates one new table; no existing table or row is changed.
-- Run once in phpMyAdmin (SQL tab) on u523915308_cityauction BEFORE deploying
-- the code that uses it. Safe to re-run (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS `institution_members` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `organizationId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
    `designation` VARCHAR(191) NOT NULL,
    `branchName` VARCHAR(191) NULL,
    `branchIfsc` VARCHAR(191) NULL,
    `registrationNumber` VARCHAR(191) NULL,
    `city` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `reviewNote` TEXT NULL,
    `reviewedById` VARCHAR(191) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `institution_members_userId_key`(`userId`),
    INDEX `institution_members_organizationId_idx`(`organizationId`),
    INDEX `institution_members_status_idx`(`status`),
    CONSTRAINT `institution_members_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `institution_members_organizationId_fkey` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

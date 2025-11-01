-- 認証コードテーブルにexpiresAtカラムを追加
-- 既存のauth_codesテーブルを削除して再作成（SQLiteのALTER TABLEの制限のため）

-- 一時テーブルに既存データをバックアップ
CREATE TABLE auth_codes_backup AS SELECT * FROM auth_codes;

-- 既存のテーブルを削除
DROP TABLE auth_codes;

-- 新しいスキーマでテーブルを再作成
CREATE TABLE `auth_codes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`is_used` integer DEFAULT false NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);

-- UNIQUE制約を追加
CREATE UNIQUE INDEX `auth_codes_code_unique` ON `auth_codes` (`code`);

-- バックアップテーブルを削除（既存データは破棄）
DROP TABLE auth_codes_backup;

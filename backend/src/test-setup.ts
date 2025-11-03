import { env } from "cloudflare:test"

/**
 * テスト用のD1データベースにマイグレーションを適用する
 */
export async function applyMigrations(db = env.policy_detective_db) {
  // 全てのマイグレーションSQLを順番に実行（改行を含まない1行の文字列として定義）
  const statements = [
    // 0000_first_lady_vermin.sql - 基本テーブル
    "CREATE TABLE IF NOT EXISTS admin_logs (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, action text NOT NULL, details text, ip_address text, user_agent text, created_at integer DEFAULT (unixepoch()) NOT NULL);",
    "CREATE TABLE IF NOT EXISTS cards (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, title text NOT NULL, description text NOT NULL, image_url text, is_active integer DEFAULT true NOT NULL, created_at integer DEFAULT (unixepoch()) NOT NULL, updated_at integer DEFAULT (unixepoch()) NOT NULL);",
    "CREATE TABLE IF NOT EXISTS rooms (id text PRIMARY KEY NOT NULL, name text NOT NULL, is_public integer DEFAULT true NOT NULL, password text, max_players integer DEFAULT 3 NOT NULL, status text DEFAULT 'waiting' NOT NULL, created_at integer DEFAULT (unixepoch()) NOT NULL, closed_at integer);",
    "CREATE TABLE IF NOT EXISTS games (id text PRIMARY KEY NOT NULL, room_id text NOT NULL, selected_card_id integer NOT NULL, politician_player_id text, detective_player_ids text NOT NULL, questions_count integer DEFAULT 0 NOT NULL, result text, guessed_card_id integer, started_at integer DEFAULT (unixepoch()) NOT NULL, finished_at integer, FOREIGN KEY (room_id) REFERENCES rooms(id) ON UPDATE no action ON DELETE no action, FOREIGN KEY (selected_card_id) REFERENCES cards(id) ON UPDATE no action ON DELETE no action, FOREIGN KEY (guessed_card_id) REFERENCES cards(id) ON UPDATE no action ON DELETE no action);",
    "CREATE TABLE IF NOT EXISTS player_sessions (id text PRIMARY KEY NOT NULL, room_id text, display_name text NOT NULL, role text, is_connected integer DEFAULT true NOT NULL, connected_at integer DEFAULT (unixepoch()) NOT NULL, disconnected_at integer, FOREIGN KEY (room_id) REFERENCES rooms(id) ON UPDATE no action ON DELETE no action);",
    "CREATE TABLE IF NOT EXISTS questions (id text PRIMARY KEY NOT NULL, game_id text NOT NULL, question_number integer NOT NULL, question_text text NOT NULL, asker_player_id text NOT NULL, answer text, answered_at integer, created_at integer DEFAULT (unixepoch()) NOT NULL, FOREIGN KEY (game_id) REFERENCES games(id) ON UPDATE no action ON DELETE no action);",
    // 0001_burly_lifeguard.sql - room_cards テーブル
    "CREATE TABLE IF NOT EXISTS room_cards (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, room_id text NOT NULL, card_id integer NOT NULL, created_at integer DEFAULT (unixepoch()) NOT NULL, FOREIGN KEY (room_id) REFERENCES rooms(id) ON UPDATE no action ON DELETE cascade, FOREIGN KEY (card_id) REFERENCES cards(id) ON UPDATE no action ON DELETE cascade);",
    // 0002_woozy_chameleon.sql - rooms テーブルの更新
    "ALTER TABLE rooms ADD COLUMN host_player_id text;",
    // 0003_add_auth_codes.sql - auth_codes テーブル
    "CREATE TABLE IF NOT EXISTS auth_codes (id integer PRIMARY KEY AUTOINCREMENT NOT NULL, code text NOT NULL, expires_at integer NOT NULL, created_at integer DEFAULT (unixepoch()) NOT NULL);",
    "CREATE UNIQUE INDEX IF NOT EXISTS auth_codes_code_unique ON auth_codes (code);",
    // 0003_add_user_id.sql - player_sessions テーブルの更新
    "ALTER TABLE player_sessions ADD COLUMN user_id text;",
    // 0004_update_auth_codes_for_jwt.sql - auth_codes テーブルの更新
    "ALTER TABLE auth_codes ADD COLUMN is_used integer DEFAULT false NOT NULL;",
    "ALTER TABLE auth_codes ADD COLUMN used_at integer;",
    // 0005_next_shadowcat.sql - cards テーブルの更新
    "ALTER TABLE cards ADD COLUMN image_key text;",
  ]

  for (const statement of statements) {
    try {
      await db.exec(statement)
    } catch (error) {
      // テーブルやカラムが既に存在する場合のエラーは無視
      const errorMessage =
        error instanceof Error ? error.message : String(error)
      if (
        !errorMessage.includes("already exists") &&
        !errorMessage.includes("duplicate column")
      ) {
        console.error("Failed to execute migration:", statement)
        console.error(error)
        throw error
      }
    }
  }
}

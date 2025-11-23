import { sql } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"
import type { PlayerRole } from "../types/websocket"

/**
 * カード情報テーブル
 * ゲームで使用する政策カードの情報を管理
 */
export const cards = sqliteTable("cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(), // カードのタイトル
  description: text("description").notNull(), // カードの説明
  imageUrl: text("image_url"), // 旧: カード画像のURL（非推奨、移行期間中のみ）
  imageKey: text("image_key"), // R2のファイルキー（例: cards/abc123.jpg）
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true), // 有効/無効
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})

/**
 * ゲームルームテーブル
 * プレイヤーが集まるゲームルームを管理
 */
export const rooms = sqliteTable("rooms", {
  id: text("id").primaryKey(), // UUID
  name: text("name").notNull(), // ルーム名
  hostPlayerId: text("host_player_id"), // ホスト（政治家）プレイヤーのユーザーID
  isPublic: integer("is_public", { mode: "boolean" }).notNull().default(true), // 公開/非公開
  password: text("password"), // パスワード（非公開の場合）
  maxPlayers: integer("max_players").notNull().default(3), // 最大プレイヤー数（探偵役）
  status: text("status").notNull().default("matching"), // matching, card_selecting, questioning, playing, finished, matching_failed
  isAiGame: integer("is_ai_game", { mode: "boolean" }).notNull().default(false), // AI対戦フラグ
  result: text("result"), // detective_win, politician_win
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  closedAt: integer("closed_at", { mode: "timestamp" }),
})

/**
 * 部屋カード中間テーブル
 * 各部屋で使用する11枚のカードを管理
 */
export const roomCards = sqliteTable("room_cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  roomId: text("room_id")
    .notNull()
    .references(() => rooms.id, { onDelete: "cascade" }),
  cardId: integer("card_id")
    .notNull()
    .references(() => cards.id),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})

/**
 * プレイヤーセッションテーブル
 * WebSocket接続中のプレイヤー情報を管理
 */
export const playerSessions = sqliteTable("player_sessions", {
  id: text("id").primaryKey(), // UUID（セッションID）
  roomId: text("room_id").references(() => rooms.id, { onDelete: "cascade" }),
  userId: text("user_id"), // ユーザーの永続的なID（localStorage保存）
  displayName: text("display_name").notNull(), // 表示名
  role: text("role").$type<PlayerRole>(), // politician, detective
  isHost: integer("is_host", { mode: "boolean" }).notNull().default(false), // ホスト（部屋作成者）フラグ
  isConnected: integer("is_connected", { mode: "boolean" })
    .notNull()
    .default(true),
  connectedAt: integer("connected_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  disconnectedAt: integer("disconnected_at", { mode: "timestamp" }),
})

/**
 * 管理画面アクセスログテーブル
 * 管理画面へのアクセス履歴を記録
 */
export const adminLogs = sqliteTable("admin_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  action: text("action").notNull(), // login, create_card, update_card, delete_card, etc.
  details: text("details"), // JSON形式の詳細情報
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})

/**
 * 管理画面認証コードテーブル
 * Discord webhook経由で送信される認証コードを管理
 */
export const authCodes = sqliteTable("auth_codes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(), // 8桁の認証コード（英大文字+数字）
  isUsed: integer("is_used", { mode: "boolean" }).notNull().default(false), // 使用済みフラグ
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(), // 有効期限（15分）
  usedAt: integer("used_at", { mode: "timestamp" }), // 使用日時
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})

/**
 * チャットメッセージテーブル
 * ゲーム中のテキストチャットログを管理
 */
export const chatMessages = sqliteTable("chat_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  roomId: text("room_id")
    .notNull()
    .references(() => rooms.id, { onDelete: "cascade" }),
  playerId: text("player_id").notNull(), // 送信プレイヤーのセッションID
  displayName: text("display_name").notNull(), // 送信プレイヤーの表示名
  role: text("role").$type<PlayerRole>().notNull(), // 送信時の役職（politician, detective）
  message: text("message").notNull(), // チャットメッセージ本文
  ipAddress: text("ip_address"), // 送信元IPアドレス（警察等の捜査協力用）
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})

/**
 * 設定テーブル
 * アプリケーションのグローバル設定を管理
 */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(), // 設定キー（例: card_frame_image_key）
  value: text("value"), // 設定値（JSON文字列も可）
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
})

import { sql } from "drizzle-orm"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"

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
 * ゲーム記録テーブル
 * 各ゲームの詳細情報と結果を記録
 */
export const games = sqliteTable("games", {
  id: text("id").primaryKey(), // UUID
  roomId: text("room_id")
    .notNull()
    .references(() => rooms.id, { onDelete: "cascade" }),
  selectedCardId: integer("selected_card_id")
    .notNull()
    .references(() => cards.id), // 政治家が選んだカード
  politicianPlayerId: text("politician_player_id"), // 政治家役のプレイヤーID
  detectivePlayerIds: text("detective_player_ids").notNull(), // 探偵役のプレイヤーID（JSON配列）
  questionsCount: integer("questions_count").notNull().default(0), // 質問回数
  result: text("result"), // detective_win, politician_win
  guessedCardId: integer("guessed_card_id").references(() => cards.id), // 探偵が推理したカード
  startedAt: integer("started_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  finishedAt: integer("finished_at", { mode: "timestamp" }),
})

/**
 * 質問・回答履歴テーブル
 * ゲーム中の質問と回答を記録
 */
export const questions = sqliteTable("questions", {
  id: text("id").primaryKey(), // UUID
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  questionNumber: integer("question_number").notNull(), // 1, 2, 3
  questionText: text("question_text").notNull(), // 質問内容
  askerPlayerId: text("asker_player_id").notNull(), // 質問者のプレイヤーID
  answer: text("answer"), // yes, probably_yes, probably_no, no
  answeredAt: integer("answered_at", { mode: "timestamp" }),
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
  role: text("role"), // politician, detective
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

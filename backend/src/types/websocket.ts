/**
 * WebSocketメッセージの型定義
 */

export type PlayerRole = "politician" | "detective"

export type MessageType =
  | "join" // プレイヤーがルームに参加
  | "leave" // プレイヤーがルームから退出
  | "player_joined" // 他のプレイヤーが参加した通知
  | "player_left" // 他のプレイヤーが退出した通知
  | "role_assigned" // 役割が割り当てられた通知
  | "start_matching_end" // マッチング終了リクエスト（政治家のみ）
  | "matching_ended" // マッチング終了通知
  | "matching_failed" // マッチング失敗通知
  | "waiting_card_selection" // カード選択待ち通知
  | "game_started" // ゲーム開始通知
  | "card_selected" // 政治家がカードを選択
  | "question" // 探偵が質問を送信
  | "answer" // 政治家が回答を送信
  | "guess" // 探偵が推理を実行
  | "game_finished" // ゲーム終了通知
  | "chat_message" // チャットメッセージ送信
  | "error" // エラー通知
  | "players_update" // プレイヤーリスト更新
  | "disconnect_timer_started" // 切断タイマー開始通知
  | "disconnect_timer_canceled" // 切断タイマーキャンセル通知
  | "room_converted_to_ai" // AI対戦モードへの変換通知

/**
 * プレイヤー情報
 */
export interface PlayerInfo {
  id: string
  displayName: string
  role: PlayerRole
  isHost: boolean // ホスト（部屋作成者、政治家）フラグ
  isConnected: boolean
}

/**
 * 質問情報
 */
export interface QuestionInfo {
  id: string
  questionNumber: number
  questionText: string
  askerPlayerId: string
  askerDisplayName: string
  answer?: "yes" | "probably_yes" | "probably_no" | "no"
  answeredAt?: string
}

/**
 * ゲーム状態
 */
export interface GameState {
  gameId: string
  status:
    | "matching"
    | "card_selecting"
    | "questioning"
    | "playing"
    | "finished"
    | "matching_failed"
  politicianPlayerId?: string
  detectivePlayerIds: string[]
  selectedCardId?: number
  questionsCount: number
  questions: QuestionInfo[]
  result?: "detective_win" | "politician_win"
  guessedCardId?: number
}

/**
 * 参加メッセージ
 */
export interface JoinMessage {
  type: "join"
  userId: string // ユーザーの永続的なID（localStorage保存）
  displayName: string
}

/**
 * 退出メッセージ
 */
export interface LeaveMessage {
  type: "leave"
}

/**
 * カード選択メッセージ
 */
export interface CardSelectedMessage {
  type: "card_selected"
  cardId: number
}

/**
 * 質問メッセージ
 */
export interface QuestionMessage {
  type: "question"
  questionText: string
}

/**
 * 回答メッセージ
 */
export interface AnswerMessage {
  type: "answer"
  questionId: string
  answer: "yes" | "probably_yes" | "probably_no" | "no"
}

/**
 * 推理メッセージ
 */
export interface GuessMessage {
  type: "guess"
  cardId: number
}

/**
 * マッチング終了リクエストメッセージ
 */
export interface StartMatchingEndMessage {
  type: "start_matching_end"
}

/**
 * チャットメッセージ
 */
export interface ChatMessage {
  type: "chat_message"
  message: string
}

/**
 * クライアントから送信されるメッセージ
 */
export type ClientMessage =
  | JoinMessage
  | LeaveMessage
  | StartMatchingEndMessage
  | CardSelectedMessage
  | QuestionMessage
  | AnswerMessage
  | GuessMessage
  | ChatMessage

/**
 * プレイヤー参加通知
 */
export interface PlayerJoinedNotification {
  type: "player_joined"
  player: PlayerInfo
}

/**
 * プレイヤー退出通知
 */
export interface PlayerLeftNotification {
  type: "player_left"
  playerId: string
}

/**
 * 役割割り当て通知
 */
export interface RoleAssignedNotification {
  type: "role_assigned"
  role: PlayerRole
}

/**
 * ゲーム開始通知
 */
export interface GameStartedNotification {
  type: "game_started"
  gameState: GameState
}

/**
 * カード選択通知
 */
export interface CardSelectedNotification {
  type: "card_selected"
  // カードIDは政治家以外には送信しない
}

/**
 * 質問通知
 */
export interface QuestionNotification {
  type: "question"
  question: QuestionInfo
}

/**
 * 回答通知
 */
export interface AnswerNotification {
  type: "answer"
  questionId: string
  answer: "yes" | "probably_yes" | "probably_no" | "no"
}

/**
 * ゲーム終了通知
 */
export interface GameFinishedNotification {
  type: "game_finished"
  result: "detective_win" | "politician_win"
  selectedCardId: number
  guessedCardId?: number
}

/**
 * エラー通知
 */
export interface ErrorNotification {
  type: "error"
  message: string
}

/**
 * プレイヤーリスト更新通知
 */
export interface PlayersUpdateNotification {
  type: "players_update"
  players: PlayerInfo[]
  gameState: GameState
}

/**
 * マッチング終了通知
 */
export interface MatchingEndedNotification {
  type: "matching_ended"
}

/**
 * カード選択待ち通知
 */
export interface WaitingCardSelectionNotification {
  type: "waiting_card_selection"
  message: string
}

/**
 * 切断タイマー開始通知
 */
export interface DisconnectTimerStartedNotification {
  type: "disconnect_timer_started"
  role: "politician" | "detective"
  waitTimeSeconds: number
}

/**
 * 切断タイマーキャンセル通知
 */
export interface DisconnectTimerCanceledNotification {
  type: "disconnect_timer_canceled"
}

/**
 * AI対戦モードへの変換通知
 */
export interface RoomConvertedToAiNotification {
  type: "room_converted_to_ai"
  addedRole: "politician" | "detective"
}

/**
 * マッチング失敗通知
 */
export interface MatchingFailedNotification {
  type: "matching_failed"
  reason: string
}

/**
 * チャットメッセージ通知
 */
export interface ChatMessageNotification {
  type: "chat_message"
  id: number
  playerId: string
  displayName: string
  role: PlayerRole
  message: string
  createdAt: Date
}

/**
 * サーバーからクライアントに送信されるメッセージ
 */
export type ServerMessage =
  | PlayerJoinedNotification
  | PlayerLeftNotification
  | RoleAssignedNotification
  | MatchingEndedNotification
  | MatchingFailedNotification
  | WaitingCardSelectionNotification
  | GameStartedNotification
  | CardSelectedNotification
  | QuestionNotification
  | AnswerNotification
  | GameFinishedNotification
  | ChatMessageNotification
  | ErrorNotification
  | PlayersUpdateNotification
  | DisconnectTimerStartedNotification
  | DisconnectTimerCanceledNotification
  | RoomConvertedToAiNotification

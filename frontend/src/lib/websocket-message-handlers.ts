import type {
  ServerMessage,
  GameState,
  PlayerInfo,
  PlayerRole,
} from "../types/websocket"

export interface MessageHandlerContext {
  setMyRole: (role: PlayerRole) => void
  setPlayers: (players: PlayerInfo[]) => void
  setGameState: (
    state: GameState | null | ((prev: GameState | null) => GameState | null),
  ) => void
  setConnectionError: (error: string | null) => void
  myPlayerIdRef: React.MutableRefObject<string | null>
  setMyPlayerId: (id: string | null) => void
  displayNameRef: React.MutableRefObject<string>
  onMatchingFailed?: (reason: string) => void
  onModerationError?: (message: string) => void
  onRoomConvertedToAi?: (addedRole: "politician" | "detective") => void
}

/**
 * WebSocketメッセージを処理
 */
export function handleWebSocketMessage(
  message: ServerMessage,
  context: MessageHandlerContext,
): void {
  switch (message.type) {
    case "role_assigned":
      handleRoleAssigned(message, context)
      break

    case "player_joined":
      // players_updateで完全なリストが送られてくるため、ここでは何もしない
      break

    case "player_left":
      // players_updateで完全なリストが送られてくるため、ここでは何もしない
      break

    case "players_update":
      handlePlayersUpdate(message, context)
      break

    case "matching_ended":
      handleMatchingEnded(context)
      break

    case "matching_failed":
      handleMatchingFailed(message, context)
      break

    case "waiting_card_selection":
      // カード選択待ち通知（特に何もしない、ゲーム状態は players_update で更新される）
      break

    case "game_started":
      handleGameStarted(message, context)
      break

    case "card_selected":
      handleCardSelected(context)
      break

    case "question":
      handleQuestion(message, context)
      break

    case "answer":
      handleAnswer(message, context)
      break

    case "game_finished":
      handleGameFinished(message, context)
      break

    case "error":
      handleError(message, context)
      break

    case "room_converted_to_ai":
      handleRoomConvertedToAi(message, context)
      break
  }
}

/**
 * 役割割り当て通知
 */
function handleRoleAssigned(
  message: Extract<ServerMessage, { type: "role_assigned" }>,
  context: MessageHandlerContext,
): void {
  context.setMyRole(message.role)
}

/**
 * プレイヤーリスト更新
 */
function handlePlayersUpdate(
  message: Extract<ServerMessage, { type: "players_update" }>,
  context: MessageHandlerContext,
): void {
  context.setPlayers(message.players)
  context.setGameState(message.gameState)

  // 自分のIDと役割を特定
  if (!context.myPlayerIdRef.current) {
    const me = message.players.find(
      (p) => p.displayName === context.displayNameRef.current,
    )
    if (me) {
      context.myPlayerIdRef.current = me.id
      context.setMyPlayerId(me.id)
      context.setMyRole(me.role)
    }
  } else {
    // IDが既に設定されている場合でも、役割を更新
    const me = message.players.find(
      (p) => p.id === context.myPlayerIdRef.current,
    )
    if (me) {
      context.setMyRole(me.role)
    }
  }
}

/**
 * マッチング終了通知
 */
function handleMatchingEnded(context: MessageHandlerContext): void {
  context.setGameState((prevState) => {
    if (prevState) {
      return {
        ...prevState,
        status: "card_selecting",
      }
    }
    return prevState
  })
}

/**
 * マッチング失敗通知
 */
function handleMatchingFailed(
  message: Extract<ServerMessage, { type: "matching_failed" }>,
  context: MessageHandlerContext,
): void {
  // エラーメッセージを表示
  context.setConnectionError(message.reason)

  // ゲーム状態をmatching_failedに更新
  context.setGameState((prevState) => {
    if (prevState) {
      return {
        ...prevState,
        status: "matching_failed",
      }
    }
    return prevState
  })

  // コールバックが設定されている場合は実行
  if (context.onMatchingFailed) {
    context.onMatchingFailed(message.reason)
  }
}

/**
 * ゲーム開始通知
 */
function handleGameStarted(
  message: Extract<ServerMessage, { type: "game_started" }>,
  context: MessageHandlerContext,
): void {
  context.setGameState(message.gameState)
}

/**
 * カード選択通知
 */
function handleCardSelected(context: MessageHandlerContext): void {
  context.setGameState((prevState) => {
    if (prevState) {
      return {
        ...prevState,
        status: "questioning",
      }
    }
    return prevState
  })
}

/**
 * 質問追加通知
 */
function handleQuestion(
  message: Extract<ServerMessage, { type: "question" }>,
  context: MessageHandlerContext,
): void {
  context.setGameState((prevState) => {
    if (prevState) {
      return {
        ...prevState,
        questions: [...prevState.questions, message.question],
        questionsCount: prevState.questionsCount + 1,
      }
    }
    return prevState
  })
}

/**
 * 回答更新通知
 */
function handleAnswer(
  message: Extract<ServerMessage, { type: "answer" }>,
  context: MessageHandlerContext,
): void {
  context.setGameState((prevState) => {
    if (prevState) {
      return {
        ...prevState,
        questions: prevState.questions.map((q) =>
          q.id === message.questionId
            ? {
                ...q,
                answer: message.answer,
                answeredAt: new Date().toISOString(),
              }
            : q,
        ),
      }
    }
    return prevState
  })
}

/**
 * ゲーム終了通知
 */
function handleGameFinished(
  message: Extract<ServerMessage, { type: "game_finished" }>,
  context: MessageHandlerContext,
): void {
  context.setGameState((prevState) => {
    if (prevState) {
      return {
        ...prevState,
        status: "finished",
        result: message.result,
        selectedCardId: message.selectedCardId,
        guessedCardId: message.guessedCardId,
      }
    }
    return prevState
  })
}

/**
 * エラー通知
 */
function handleError(
  message: Extract<ServerMessage, { type: "error" }>,
  context: MessageHandlerContext,
): void {
  // 検閲エラーの判定（特定のキーワードを含む場合）
  const isModerationError =
    message.message.includes("センシティブ") ||
    message.message.includes("スパム") ||
    message.message.includes("カードに関する直接的")

  if (isModerationError && context.onModerationError) {
    // 検閲エラーの場合は専用のコールバックを呼び出す
    context.onModerationError(message.message)
  } else {
    // それ以外のエラーは接続エラーとして表示
    context.setConnectionError(message.message)
  }
}

/**
 * AI対戦モードへの変換通知
 */
function handleRoomConvertedToAi(
  message: Extract<ServerMessage, { type: "room_converted_to_ai" }>,
  context: MessageHandlerContext,
): void {
  if (context.onRoomConvertedToAi) {
    context.onRoomConvertedToAi(message.addedRole)
  }
}

import type { NavigateOptions } from "@tanstack/react-router"
import { client } from "./client"

/**
 * 政治家として部屋を作成
 */
export async function createPoliticianRoom(
  userId: string,
  displayName: string,
  withPassword: boolean,
  isAiMode: boolean,
): Promise<{ id: string; password: string | null }> {
  const response = await client.rooms.$post({
    json: {
      hostPlayerId: userId,
      displayName: displayName.trim(),
      withPassword: isAiMode ? false : withPassword,
      isAiGame: isAiMode,
      hostRole: "politician",
    },
  })

  if (!response.ok) {
    throw new Error("部屋の作成に失敗しました")
  }

  return await response.json()
}

/**
 * AI対戦モード：探偵として部屋を作成
 */
export async function createAiDetectiveRoom(
  userId: string,
  displayName: string,
): Promise<{ id: string }> {
  const response = await client.rooms.$post({
    json: {
      hostPlayerId: userId,
      displayName: displayName.trim(),
      withPassword: false,
      isAiGame: true,
      hostRole: "detective",
    },
  })

  if (!response.ok) {
    throw new Error("AI対戦ルームの作成に失敗しました")
  }

  return await response.json()
}

/**
 * ランダムマッチング
 */
export async function joinRandomMatch(
  userId: string,
  displayName: string,
): Promise<{ roomId: string } | { waitingRoom: true }> {
  try {
    const response = await client.rooms["random-match"].$post({
      json: {
        displayName: displayName.trim(),
        userId: userId,
      },
    })

    const statusCode: number = response.status

    if (statusCode === 404) {
      return { waitingRoom: true }
    }

    if (!response.ok) {
      throw new Error("マッチングに失敗しました")
    }

    const session = await response.json()
    return { roomId: session.roomId }
  } catch (err) {
    if (err instanceof Error && err.message.includes("利用可能なルーム")) {
      return { waitingRoom: true }
    }
    throw err
  }
}

/**
 * パスワード入力で参加
 */
export async function joinByPassword(
  displayName: string,
  password: string,
): Promise<{ roomId: string }> {
  const response = await client.rooms["join-by-password"].$post({
    json: {
      displayName: displayName.trim(),
      password: password.trim().toUpperCase(),
    },
  })

  if (!response.ok) {
    throw new Error("部屋への参加に失敗しました")
  }

  const session = await response.json()
  return { roomId: session.roomId }
}

/**
 * ナビゲーション先を生成
 */
export function getRoomNavigateOptions(
  roomId: string,
  displayName: string,
  password?: string | null,
  isNewRoom?: boolean,
): NavigateOptions {
  return {
    to: "/rooms/$id",
    params: { id: roomId },
    search: {
      password: password ?? undefined,
      isNewRoom: isNewRoom,
      displayName: displayName.trim(),
    },
  }
}

/**
 * 待機画面へのナビゲーション先を生成
 */
export function getWaitingNavigateOptions(
  displayName: string,
  userId: string,
): NavigateOptions {
  return {
    to: "/waiting",
    search: {
      displayName: displayName.trim(),
      userId: userId,
    },
  }
}

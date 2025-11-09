import { useState, useCallback, useEffect } from "react"
import { useNavigate } from "@tanstack/react-router"
import { getUserId } from "../lib/userId"
import { getDisplayName, saveDisplayName } from "../lib/displayName"
import {
  createPoliticianRoom,
  createAiDetectiveRoom,
  joinRandomMatch,
  joinByPassword,
  getRoomNavigateOptions,
  getWaitingNavigateOptions,
} from "../lib/room-actions"

type Role = "politician" | "detective"
type DetectiveMode = "random" | "password"

export interface UseRoleSelectionReturn {
  displayName: string
  setDisplayName: (name: string) => void
  role: Role | null
  setRole: (role: Role | null) => void
  withPassword: boolean
  setWithPassword: (value: boolean) => void
  detectiveMode: DetectiveMode
  setDetectiveMode: (mode: DetectiveMode) => void
  password: string
  setPassword: (password: string) => void
  isAiMode: boolean
  setIsAiMode: (value: boolean) => void
  isLoading: boolean
  error: string
  handleSubmit: () => Promise<void>
}

export function useRoleSelection(
  initialAiMode = false,
): UseRoleSelectionReturn {
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(() => getDisplayName())
  const [role, setRole] = useState<Role | null>(null)
  const [withPassword, setWithPassword] = useState(false)
  const [detectiveMode, setDetectiveMode] = useState<DetectiveMode>("random")
  const [password, setPassword] = useState("")
  const [isAiMode, setIsAiMode] = useState(initialAiMode)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // initialAiModeが変わった時にisAiModeを更新
  useEffect(() => {
    setIsAiMode(initialAiMode)
  }, [initialAiMode])

  const handleSubmit = useCallback(async () => {
    if (!displayName.trim()) {
      setError("表示名を入力してください")
      return
    }

    if (!role) {
      setError("役職を選択してください")
      return
    }

    if (
      role === "detective" &&
      detectiveMode === "password" &&
      !password.trim()
    ) {
      setError("パスワードを入力してください")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      // displayNameをLocalStorageに保存
      saveDisplayName(displayName)

      const userId = getUserId()

      if (role === "politician") {
        const room = await createPoliticianRoom(
          userId,
          displayName,
          withPassword,
          isAiMode,
        )
        navigate(getRoomNavigateOptions(room.id, room.password, true))
      } else if (isAiMode) {
        const room = await createAiDetectiveRoom(userId, displayName)
        navigate(getRoomNavigateOptions(room.id, null, true))
      } else if (detectiveMode === "random") {
        const result = await joinRandomMatch(userId, displayName)
        if ("waitingRoom" in result) {
          navigate(getWaitingNavigateOptions(userId))
        } else {
          navigate(getRoomNavigateOptions(result.roomId))
        }
      } else {
        const result = await joinByPassword(displayName, password)
        navigate(getRoomNavigateOptions(result.roomId))
      }
    } catch (err) {
      console.error("Error:", err)
      setError(err instanceof Error ? err.message : "エラーが発生しました")
    } finally {
      setIsLoading(false)
    }
  }, [
    displayName,
    role,
    withPassword,
    detectiveMode,
    password,
    isAiMode,
    navigate,
  ])

  return {
    displayName,
    setDisplayName,
    role,
    setRole,
    withPassword,
    setWithPassword,
    detectiveMode,
    setDetectiveMode,
    password,
    setPassword,
    isAiMode,
    setIsAiMode,
    isLoading,
    error,
    handleSubmit,
  }
}

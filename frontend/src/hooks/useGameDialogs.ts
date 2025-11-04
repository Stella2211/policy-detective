import { useState, useRef, useEffect, useCallback } from "react"
import type { GameState } from "../types/websocket"

export interface UseGameDialogsReturn {
  // カード選択ダイアログ
  showCardSelectDialog: boolean
  selectedCardForAction: number | null
  handleCardSelectOpen: (cardId: number) => void
  handleCardSelectConfirm: (selectCard: (cardId: number) => void) => void
  handleCardSelectCancel: () => void

  // 推理ダイアログ
  showGuessDialog: boolean
  handleGuessOpen: (cardId: number) => void
  handleGuessConfirm: (guessCard: (cardId: number) => void) => void
  handleGuessCancel: () => void

  // ゲーム結果
  showGameResult: boolean
  handleCloseResult: () => void
}

export function useGameDialogs(
  gameState: GameState | null,
): UseGameDialogsReturn {
  const [showCardSelectDialog, setShowCardSelectDialog] = useState(false)
  const [showGuessDialog, setShowGuessDialog] = useState(false)
  const [selectedCardForAction, setSelectedCardForAction] = useState<
    number | null
  >(null)
  const [showGameResult, setShowGameResult] = useState(false)

  const resultDismissed = useRef(false)

  // カード選択ダイアログ
  const handleCardSelectOpen = useCallback((cardId: number) => {
    setSelectedCardForAction(cardId)
    setShowCardSelectDialog(true)
  }, [])

  const handleCardSelectConfirm = useCallback(
    (selectCard: (cardId: number) => void) => {
      if (selectedCardForAction !== null) {
        selectCard(selectedCardForAction)
        setShowCardSelectDialog(false)
        setSelectedCardForAction(null)
      }
    },
    [selectedCardForAction],
  )

  const handleCardSelectCancel = useCallback(() => {
    setShowCardSelectDialog(false)
    setSelectedCardForAction(null)
  }, [])

  // 推理ダイアログ
  const handleGuessOpen = useCallback((cardId: number) => {
    setSelectedCardForAction(cardId)
    setShowGuessDialog(true)
  }, [])

  const handleGuessConfirm = useCallback(
    (guessCard: (cardId: number) => void) => {
      if (selectedCardForAction !== null) {
        guessCard(selectedCardForAction)
        setShowGuessDialog(false)
        setSelectedCardForAction(null)
      }
    },
    [selectedCardForAction],
  )

  const handleGuessCancel = useCallback(() => {
    setShowGuessDialog(false)
    setSelectedCardForAction(null)
  }, [])

  // ゲーム結果
  const handleCloseResult = useCallback(() => {
    setShowGameResult(false)
    resultDismissed.current = true
  }, [])

  // ゲームステータスが finished になったらリザルトを表示
  useEffect(() => {
    if (
      gameState?.status === "finished" &&
      !showGameResult &&
      !resultDismissed.current
    ) {
      setShowGameResult(true)
    }
  }, [gameState?.status, showGameResult])

  return {
    showCardSelectDialog,
    selectedCardForAction,
    handleCardSelectOpen,
    handleCardSelectConfirm,
    handleCardSelectCancel,
    showGuessDialog,
    handleGuessOpen,
    handleGuessConfirm,
    handleGuessCancel,
    showGameResult,
    handleCloseResult,
  }
}

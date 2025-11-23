import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { QuestionInfo } from "../../types/websocket"
import { QuestionDialog } from "./QuestionDialog"

describe("QuestionDialog", () => {
  const mockQuestion: QuestionInfo = {
    id: "question-1",
    questionNumber: 1,
    questionText: "これは環境政策ですか？",
    askerPlayerId: "player-1",
    askerDisplayName: "探偵A",
  }

  const mockOnAnswer = vi.fn()
  const mockOnClose = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("未回答の質問がある場合、ダイアログを自動で開く", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText("新しい質問が届きました")).toBeInTheDocument()
    })

    expect(screen.getByText(mockQuestion.questionText)).toBeInTheDocument()
    expect(
      screen.getByText(`${mockQuestion.askerDisplayName}さんからの質問`),
    ).toBeInTheDocument()
  })

  it("質問がnullの場合、何もレンダリングしない", () => {
    const { container } = render(
      <QuestionDialog
        question={null}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    expect(container.firstChild).toBeNull()
  })

  it("回答済みの質問の場合、ダイアログを開かない", () => {
    const answeredQuestion: QuestionInfo = {
      ...mockQuestion,
      answer: "yes",
      answeredAt: new Date().toISOString(),
    }

    render(
      <QuestionDialog
        question={answeredQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    expect(screen.queryByText("新しい質問が届きました")).not.toBeInTheDocument()
  })

  it("「はい」ボタンをクリックすると、onAnswerが呼ばれる", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText("新しい質問が届きました")).toBeInTheDocument()
    })

    const yesButton = screen.getByText("はい")
    fireEvent.click(yesButton)

    expect(mockOnAnswer).toHaveBeenCalledWith(mockQuestion.id, "yes")
    expect(mockOnClose).toHaveBeenCalled()
  })

  it("「部分的にそう」ボタンをクリックすると、onAnswerが呼ばれる", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText("新しい質問が届きました")).toBeInTheDocument()
    })

    const probablyYesButton = screen.getByText("部分的にそう")
    fireEvent.click(probablyYesButton)

    expect(mockOnAnswer).toHaveBeenCalledWith(mockQuestion.id, "probably_yes")
    expect(mockOnClose).toHaveBeenCalled()
  })

  it("「部分的に違う」ボタンをクリックすると、onAnswerが呼ばれる", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText("新しい質問が届きました")).toBeInTheDocument()
    })

    const probablyNoButton = screen.getByText("部分的に違う")
    fireEvent.click(probablyNoButton)

    expect(mockOnAnswer).toHaveBeenCalledWith(mockQuestion.id, "probably_no")
    expect(mockOnClose).toHaveBeenCalled()
  })

  it("「いいえ」ボタンをクリックすると、onAnswerが呼ばれる", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText("新しい質問が届きました")).toBeInTheDocument()
    })

    const noButton = screen.getByText("いいえ")
    fireEvent.click(noButton)

    expect(mockOnAnswer).toHaveBeenCalledWith(mockQuestion.id, "no")
    expect(mockOnClose).toHaveBeenCalled()
  })

  it("質問テキストにアクセシビリティ属性が設定されている", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      const questionText = screen.getByText(mockQuestion.questionText)
      expect(questionText).toHaveAttribute("role", "alert")
      expect(questionText).toHaveAttribute("aria-live", "polite")
    })
  })

  it("ダイアログを閉じるとonCloseが呼ばれる", async () => {
    render(
      <QuestionDialog
        question={mockQuestion}
        onAnswer={mockOnAnswer}
        onClose={mockOnClose}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText("新しい質問が届きました")).toBeInTheDocument()
    })

    // Escキーを押してダイアログを閉じる
    fireEvent.keyDown(document, { key: "Escape" })

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled()
    })
  })
})

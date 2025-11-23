import { Badge } from "../components/ui/badge"

type BadgeVariant = "default" | "secondary" | "destructive" | "outline"

interface BadgeConfig {
  label: string
  variant: BadgeVariant
}

/**
 * ルームステータスのバッジスタイルを取得
 */
export function getStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "matching":
      return "default"
    case "card_selecting":
    case "questioning":
    case "playing":
      return "secondary"
    case "finished":
      return "outline"
    case "matching_failed":
      return "destructive"
    default:
      return "default"
  }
}

/**
 * ルームステータスの表示名を取得
 */
export function getStatusLabel(status: string): string {
  switch (status) {
    case "matching":
      return "マッチング中"
    case "card_selecting":
      return "カード選択中"
    case "questioning":
      return "質問中"
    case "playing":
      return "プレイ中"
    case "finished":
      return "終了"
    case "matching_failed":
      return "マッチング失敗"
    default:
      return status
  }
}

/**
 * ステータスに応じたバッジを生成
 */
export function getStatusBadge(status: string) {
  const statusMap: Record<string, BadgeConfig> = {
    waiting: { label: "待機中", variant: "secondary" },
    playing: { label: "プレイ中", variant: "default" },
    finished: { label: "終了", variant: "outline" },
  }
  const config = statusMap[status] || { label: status, variant: "outline" }
  return <Badge variant={config.variant}>{config.label}</Badge>
}

/**
 * ゲーム結果に応じたバッジを生成
 */
export function getResultBadge(result: string | null) {
  if (!result) return <span className="text-muted-foreground">進行中</span>
  const resultMap: Record<string, BadgeConfig> = {
    detective_win: { label: "探偵勝利", variant: "default" },
    politician_win: { label: "政治家勝利", variant: "secondary" },
  }
  const config = resultMap[result] || { label: result, variant: "outline" }
  return <Badge variant={config.variant}>{config.label}</Badge>
}

/**
 * 回答に応じたバッジを生成
 */
export function getAnswerBadge(answer: string | null) {
  if (!answer) return <span className="text-muted-foreground">未回答</span>
  const answerMap: Record<string, BadgeConfig> = {
    yes: { label: "はい", variant: "default" },
    probably_yes: { label: "部分的にそう", variant: "secondary" },
    probably_no: { label: "部分的に違う", variant: "secondary" },
    no: { label: "いいえ", variant: "destructive" },
  }
  const config = answerMap[answer] || { label: answer, variant: "outline" }
  return <Badge variant={config.variant}>{config.label}</Badge>
}

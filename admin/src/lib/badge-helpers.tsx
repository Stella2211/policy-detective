import { Badge } from "../components/ui/badge"

type BadgeVariant = "default" | "secondary" | "destructive" | "outline"

interface BadgeConfig {
  label: string
  variant: BadgeVariant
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
    probably_yes: { label: "たぶんはい", variant: "secondary" },
    probably_no: { label: "たぶんいいえ", variant: "secondary" },
    no: { label: "いいえ", variant: "destructive" },
  }
  const config = answerMap[answer] || { label: answer, variant: "outline" }
  return <Badge variant={config.variant}>{config.label}</Badge>
}

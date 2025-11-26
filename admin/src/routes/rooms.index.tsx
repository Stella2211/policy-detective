import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import {
  useMutation,
  useSuspenseQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useMemo } from "react"
import { client } from "../lib/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { Button } from "../components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table"
import { Badge } from "../components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Ban, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { getStatusBadgeVariant, getStatusLabel } from "../lib/badge-helpers"

// ステータスの型定義
export type StatusValue =
  | "all"
  | "matching"
  | "card_selecting"
  | "questioning"
  | "playing"
  | "finished"
  | "matching_failed"

// AI対戦フィルターの型定義
export type AiGameValue = "all" | "true" | "false"

// フィルター状態の型定義
export interface RoomFilters {
  status: StatusValue
  isAiGame: AiGameValue
  dateFrom: string
  dateTo: string
}

// ステータスのオプション
const STATUS_OPTIONS: readonly { value: StatusValue; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "matching", label: "マッチング中" },
  { value: "card_selecting", label: "カード選択中" },
  { value: "questioning", label: "質問中" },
  { value: "playing", label: "プレイ中" },
  { value: "finished", label: "終了" },
  { value: "matching_failed", label: "マッチング失敗" },
]

// AI対戦フィルターのオプション
const AI_GAME_OPTIONS: readonly { value: AiGameValue; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "true", label: "AI対戦のみ" },
  { value: "false", label: "通常対戦のみ" },
]

// 有効なステータス値の配列
const VALID_STATUS_VALUES: readonly StatusValue[] = STATUS_OPTIONS.map(
  (opt) => opt.value,
)
const VALID_AI_GAME_VALUES: readonly AiGameValue[] = AI_GAME_OPTIONS.map(
  (opt) => opt.value,
)

// 型ガード: StatusValue かどうかを判定
function isValidStatus(value: string): value is StatusValue {
  return (VALID_STATUS_VALUES as readonly string[]).includes(value)
}

// 型ガード: AiGameValue かどうかを判定
function isValidAiGame(value: string): value is AiGameValue {
  return (VALID_AI_GAME_VALUES as readonly string[]).includes(value)
}

// 日付文字列のバリデーション（YYYY-MM-DD形式）
function isValidDateString(value: string): boolean {
  if (value === "") return true
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(value)) return false
  const date = new Date(value)
  return !isNaN(date.getTime())
}

export const Route = createFileRoute("/rooms/")({
  validateSearch: (search: Record<string, unknown>): RoomFilters => {
    const status = String(search.status || "all")
    const isAiGame = String(search.isAiGame || "all")
    const dateFrom = String(search.dateFrom || "")
    const dateTo = String(search.dateTo || "")

    return {
      status: isValidStatus(status) ? status : "all",
      isAiGame: isValidAiGame(isAiGame) ? isAiGame : "all",
      dateFrom: isValidDateString(dateFrom) ? dateFrom : "",
      dateTo: isValidDateString(dateTo) ? dateTo : "",
    }
  },
  component: Rooms,
})

function Rooms() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  // URLパラメータからフィルター状態を取得
  const filters = Route.useSearch()

  // フィルター状態を更新（URLパラメータを更新）
  const updateFilters = (newFilters: Partial<RoomFilters>) => {
    const updatedFilters = { ...filters, ...newFilters }

    void navigate({
      to: "/rooms",
      search: updatedFilters,
      replace: true,
    })
  }

  // ルーム一覧を取得
  const { data: rooms } = useSuspenseQuery({
    queryKey: ["admin", "rooms"],
    async queryFn() {
      const res = await client.admin.rooms.$get()
      if (!res.ok) throw new Error("Failed to fetch rooms")
      return await res.json()
    },
  })

  // フィルタリングされたルーム一覧
  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      // ステータスフィルター
      if (filters.status !== "all" && room.status !== filters.status) {
        return false
      }

      // AI対戦フィルター
      if (filters.isAiGame !== "all") {
        const isAiGame = filters.isAiGame === "true"
        if (room.isAiGame !== isAiGame) {
          return false
        }
      }

      // 日付フィルター（開始日）
      // 日付入力値をUTCの0時として解釈（サーバーのcreatedAtはUTCで保存されている）
      if (filters.dateFrom) {
        const fromDate = new Date(`${filters.dateFrom}T00:00:00Z`)
        const roomDate = new Date(room.createdAt)
        if (roomDate < fromDate) {
          return false
        }
      }

      // 日付フィルター（終了日）
      // 日付入力値をUTCの23:59:59として解釈
      if (filters.dateTo) {
        const toDate = new Date(`${filters.dateTo}T23:59:59.999Z`)
        const roomDate = new Date(room.createdAt)
        if (roomDate > toDate) {
          return false
        }
      }

      return true
    })
  }, [rooms, filters])

  // フィルターをリセット
  const resetFilters = () => {
    void navigate({
      to: "/rooms",
      search: {
        status: "all",
        isAiGame: "all",
        dateFrom: "",
        dateTo: "",
      },
      replace: true,
    })
  }

  // フィルターが適用されているかどうか
  const hasActiveFilters =
    filters.status !== "all" ||
    filters.isAiGame !== "all" ||
    filters.dateFrom !== "" ||
    filters.dateTo !== ""

  // マッチングを中止
  const stopMatchingMutation = useMutation({
    async mutationFn(roomId: string) {
      const res = await client.admin.rooms["stop-matching"].$post({
        json: { roomId },
      })
      if (!res.ok) {
        const error = (await res.json()) as { error: string }
        throw new Error(error.error || "Failed to stop matching")
      }
      return await res.json()
    },
    onSuccess: () => {
      toast.success("マッチングを中止しました")
      queryClient.invalidateQueries({ queryKey: ["admin", "rooms"] })
    },
    onError: (error: Error) => {
      toast.error(`マッチング中止に失敗しました: ${error.message}`)
    },
  })

  // ルームを削除
  const deleteRoomMutation = useMutation({
    async mutationFn(roomId: string) {
      const res = await client.admin.rooms[":roomId"].$delete({
        param: { roomId },
      })
      if (!res.ok) {
        const error = (await res.json()) as { error: string }
        throw new Error(error.error || "Failed to delete room")
      }
      return await res.json()
    },
    onSuccess: () => {
      toast.success("ルームを削除しました")
      queryClient.invalidateQueries({ queryKey: ["admin", "rooms"] })
    },
    onError: (error: Error) => {
      toast.error(`ルーム削除に失敗しました: ${error.message}`)
    },
  })

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">ルーム管理</h1>

        {/* フィルターセクション */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">フィルター</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* ステータスフィルター */}
              <div className="space-y-2">
                <Label htmlFor="status-filter">ステータス</Label>
                <Select
                  value={filters.status}
                  onValueChange={(value: string) => {
                    if (isValidStatus(value)) {
                      updateFilters({ status: value })
                    }
                  }}
                >
                  <SelectTrigger id="status-filter" className="w-full">
                    <SelectValue placeholder="ステータスを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* AI対戦フィルター */}
              <div className="space-y-2">
                <Label htmlFor="ai-game-filter">AI対戦</Label>
                <Select
                  value={filters.isAiGame}
                  onValueChange={(value: string) => {
                    if (isValidAiGame(value)) {
                      updateFilters({ isAiGame: value })
                    }
                  }}
                >
                  <SelectTrigger id="ai-game-filter" className="w-full">
                    <SelectValue placeholder="AI対戦を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {AI_GAME_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 日付フィルター（開始日） */}
              <div className="space-y-2">
                <Label htmlFor="date-from-filter">作成日（開始）</Label>
                <Input
                  id="date-from-filter"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilters({ dateFrom: e.target.value })}
                />
              </div>

              {/* 日付フィルター（終了日） */}
              <div className="space-y-2">
                <Label htmlFor="date-to-filter">作成日（終了）</Label>
                <Input
                  id="date-to-filter"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => updateFilters({ dateTo: e.target.value })}
                />
              </div>
            </div>

            {/* フィルターリセットボタン */}
            {hasActiveFilters && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {filteredRooms.length}件 / {rooms.length}件が一致
                </p>
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  <X className="h-4 w-4 mr-1" />
                  フィルターをリセット
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ルーム一覧</CardTitle>
            <CardDescription>
              {hasActiveFilters
                ? `${filteredRooms.length}件のルーム（全${rooms.length}件中）`
                : `全${rooms.length}件のルーム`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredRooms.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                ルームがありません
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ルーム名</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>公開</TableHead>
                    <TableHead>AI対戦</TableHead>
                    <TableHead>最大人数</TableHead>
                    <TableHead>作成日時</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRooms.map((room) => (
                    <TableRow
                      key={room.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => {
                        window.location.href = `/rooms/${room.id}`
                      }}
                    >
                      <TableCell className="font-medium">
                        <Link
                          to="/rooms/$roomId"
                          params={{ roomId: room.id }}
                          className="hover:underline"
                        >
                          {room.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(room.status)}>
                          {getStatusLabel(room.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {room.isPublic ? (
                          <Badge variant="outline">公開</Badge>
                        ) : (
                          <Badge variant="secondary">非公開</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {room.isAiGame ? (
                          <Badge variant="secondary">AI対戦</Badge>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>{room.maxPlayers}</TableCell>
                      <TableCell>
                        {new Date(room.createdAt).toLocaleString("ja-JP")}
                      </TableCell>
                      <TableCell
                        className="text-right space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {room.status === "matching" && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={stopMatchingMutation.isPending}
                              >
                                <Ban className="h-4 w-4 mr-1" />
                                マッチング中止
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  マッチングを中止しますか?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  このルームのマッチングを中止し、接続中のプレイヤーに解散通知を送信します。
                                  この操作は取り消せません。
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  キャンセル
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() =>
                                    stopMatchingMutation.mutate(room.id)
                                  }
                                >
                                  中止する
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={deleteRoomMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              削除
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                ルームを削除しますか?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                このルームと関連するすべてのデータ（ゲーム、質問、プレイヤーセッション）が削除されます。
                                この操作は取り消せません。
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>キャンセル</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  deleteRoomMutation.mutate(room.id)
                                }
                              >
                                削除する
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

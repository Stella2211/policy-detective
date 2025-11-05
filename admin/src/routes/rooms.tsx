import { createFileRoute } from "@tanstack/react-router"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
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
import { Ban, Trash2 } from "lucide-react"
import { toast } from "sonner"

export const Route = createFileRoute("/rooms")({ component: Rooms })

// ルームステータスのバッジスタイル
function getStatusBadgeVariant(
  status: string,
): "default" | "secondary" | "outline" | "destructive" {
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

// ルームステータスの表示名
function getStatusLabel(status: string): string {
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

function Rooms() {
  const queryClient = useQueryClient()

  // ルーム一覧を取得
  const { data: rooms, isLoading } = useQuery({
    queryKey: ["admin", "rooms"],
    async queryFn() {
      const res = await client.admin.rooms.$get()
      if (!res.ok) throw new Error("Failed to fetch rooms")
      return await res.json()
    },
  })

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">ルーム管理</h1>
          <Card>
            <CardHeader>
              <div className="h-8 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 bg-gray-200 rounded animate-pulse"
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">ルーム管理</h1>

        <Card>
          <CardHeader>
            <CardTitle>ルーム一覧</CardTitle>
            <CardDescription>全{rooms?.length ?? 0}件のルーム</CardDescription>
          </CardHeader>
          <CardContent>
            {!rooms || rooms.length === 0 ? (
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
                  {rooms.map((room) => (
                    <TableRow key={room.id}>
                      <TableCell className="font-medium">{room.name}</TableCell>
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
                      <TableCell className="text-right space-x-2">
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

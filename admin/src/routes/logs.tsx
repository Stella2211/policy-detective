import { createFileRoute } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { client } from "../lib/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table"
import { Badge } from "../components/ui/badge"
import { format } from "date-fns"

export const Route = createFileRoute("/logs")({ component: LogsPage })

type AdminLog = {
  id: number
  action: string
  details: string | null
  ipAddress: string | null
  userAgent: string | null
  createdAt: Date
}

function LogsPage() {
  const { data: logs, isLoading } = useQuery({
    queryKey: ["logs"],
    async queryFn() {
      const res = await client.admin.logs.$get()
      if (!res.ok) throw new Error("Failed to fetch logs")
      return (await res.json()) as AdminLog[]
    },
  })

  const getActionBadge = (action: string) => {
    if (action === "login") {
      return <Badge variant="default">ログイン</Badge>
    }
    if (action.startsWith("create_")) {
      return <Badge className="bg-green-600">作成</Badge>
    }
    if (action.startsWith("update_")) {
      return <Badge className="bg-blue-600">更新</Badge>
    }
    if (action.startsWith("delete_")) {
      return <Badge variant="destructive">削除</Badge>
    }
    return <Badge variant="secondary">{action}</Badge>
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">管理ログ</h1>

        <Card>
          <CardHeader>
            <CardTitle>アクセスログ</CardTitle>
            <CardDescription>管理画面へのアクセスと操作履歴</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-12 bg-gray-200 rounded animate-pulse"
                  />
                ))}
              </div>
            )}

            {!isLoading && logs && logs.length === 0 && (
              <p className="text-center text-gray-500 py-8">
                ログがまだありません。
              </p>
            )}

            {!isLoading && logs && logs.length > 0 && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">ID</TableHead>
                      <TableHead>アクション</TableHead>
                      <TableHead>詳細</TableHead>
                      <TableHead>IPアドレス</TableHead>
                      <TableHead className="w-[200px]">日時</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-sm">
                          {log.id}
                        </TableCell>
                        <TableCell>{getActionBadge(log.action)}</TableCell>
                        <TableCell>
                          {log.details ? (
                            <details className="cursor-pointer">
                              <summary className="text-sm text-gray-600 hover:text-gray-900">
                                詳細を表示
                              </summary>
                              <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                                {JSON.stringify(
                                  JSON.parse(log.details),
                                  null,
                                  2,
                                )}
                              </pre>
                            </details>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {log.ipAddress || "-"}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {format(
                            new Date(log.createdAt),
                            "yyyy/MM/dd HH:mm:ss",
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { client } from "../lib/client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Switch } from "./ui/switch"
import { Loader2 } from "lucide-react"

interface CreateRoomDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function CreateRoomDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateRoomDialogProps) {
  const navigate = useNavigate()
  const [roomName, setRoomName] = useState("")
  const [isPublic, setIsPublic] = useState(true)
  const [password, setPassword] = useState("")
  const [maxPlayers, setMaxPlayers] = useState(3)

  const createRoomMutation = useMutation({
    async mutationFn(data: {
      name: string
      isPublic: boolean
      password?: string
      maxPlayers: number
    }) {
      const res = await client.rooms.$post({
        json: data,
      })
      if (!res.ok) {
        const error = await res.text()
        throw new Error(error || "Failed to create room")
      }
      return await res.json()
    },
    onSuccess: (room) => {
      setRoomName("")
      setIsPublic(true)
      setPassword("")
      setMaxPlayers(3)
      onSuccess?.()
      navigate({ to: "/rooms/$id", params: { id: room.id } })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!roomName.trim()) {
      return
    }

    createRoomMutation.mutate({
      name: roomName,
      isPublic,
      password: isPublic ? undefined : password,
      maxPlayers,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white text-gray-900 border-gray-200">
        <DialogHeader>
          <DialogTitle className="text-2xl">新しいルームを作成</DialogTitle>
          <DialogDescription className="text-gray-600">
            ルームの設定を入力してください
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="roomName">ルーム名</Label>
            <Input
              id="roomName"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="例: 初心者歓迎ルーム"
              className="bg-white border-gray-300 text-gray-900"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="maxPlayers">最大プレイヤー数（探偵役）</Label>
            <Input
              id="maxPlayers"
              type="number"
              min={1}
              max={3}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="bg-white border-gray-300 text-gray-900"
            />
            <p className="text-sm text-gray-600">
              探偵役の最大人数です（1〜3人）
            </p>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="space-y-0.5">
              <Label htmlFor="isPublic">公開ルーム</Label>
              <p className="text-sm text-gray-600">
                オフにするとパスワード保護されます
              </p>
            </div>
            <Switch
              id="isPublic"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
          </div>

          {!isPublic && (
            <div className="space-y-2">
              <Label htmlFor="password">パスワード</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="パスワードを入力"
                className="bg-white border-gray-300 text-gray-900"
                required={!isPublic}
              />
            </div>
          )}

          {createRoomMutation.isError && (
            <p className="text-sm text-red-600">
              {createRoomMutation.error?.message || "エラーが発生しました"}
            </p>
          )}

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              disabled={createRoomMutation.isPending}
            >
              キャンセル
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={createRoomMutation.isPending}
            >
              {createRoomMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  作成中...
                </>
              ) : (
                "作成する"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

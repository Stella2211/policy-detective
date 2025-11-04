import { useNavigate } from "@tanstack/react-router"
import { useState } from "react"
import { client } from "../lib/client"
import { getUserId } from "../lib/userId"
import { Button } from "./ui/button"
import { Checkbox } from "./ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { RadioGroup, RadioGroupItem } from "./ui/radio-group"

interface RoleSelectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type Role = "politician" | "detective"
type DetectiveMode = "random" | "password"

export function RoleSelectionDialog({
  open,
  onOpenChange,
}: RoleSelectionDialogProps) {
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState("")
  const [role, setRole] = useState<Role | null>(null)
  const [withPassword, setWithPassword] = useState(false)
  const [detectiveMode, setDetectiveMode] = useState<DetectiveMode>("random")
  const [password, setPassword] = useState("")
  const [isAiMode, setIsAiMode] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async () => {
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
      const userId = getUserId()

      if (role === "politician") {
        // 政治家：部屋を作成（AI対戦モードの場合はisAiGameをtrue）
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

        const room = await response.json()

        // パスワードがある場合は後で表示するため、ルーム詳細ページに遷移
        navigate({
          to: "/rooms/$id",
          params: { id: room.id },
          // パスワード情報とdisplayNameを search パラメータで渡す
          search: {
            password: room.password ?? undefined,
            isNewRoom: true,
            displayName: displayName.trim(),
          },
        })
      } else if (isAiMode) {
        // AI対戦モード：探偵として部屋を作成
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

        const room = await response.json()

        // ゲーム画面へ遷移
        navigate({
          to: "/rooms/$id",
          params: { id: room.id },
          search: {
            isNewRoom: true,
            displayName: displayName.trim(),
          },
        })
      } else {
        // 探偵
        if (detectiveMode === "random") {
          // ランダムマッチング
          try {
            const response = await client.rooms["random-match"].$post({
              json: {
                displayName: displayName.trim(),
                userId: userId,
              },
            })

            // statusを変数に格納して型を広げる
            const statusCode: number = response.status

            // 部屋がない場合（404）は待機画面へ
            if (statusCode === 404) {
              navigate({
                to: "/waiting",
                search: {
                  displayName: displayName.trim(),
                  userId: userId,
                },
              })
              return
            }

            if (!response.ok) {
              throw new Error("マッチングに失敗しました")
            }

            const session = await response.json()

            // マッチング成功、ゲーム画面へ
            navigate({
              to: "/rooms/$id",
              params: { id: session.roomId },
              search: {
                displayName: displayName.trim(),
              },
            })
          } catch (err) {
            if (
              err instanceof Error &&
              err.message.includes("利用可能なルーム")
            ) {
              // 部屋がない場合は待機画面へ
              navigate({
                to: "/waiting",
                search: {
                  displayName: displayName.trim(),
                  userId: userId,
                },
              })
            } else {
              throw err
            }
          }
        } else {
          // パスワード入力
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

          // ゲーム画面へ
          navigate({
            to: "/rooms/$id",
            params: { id: session.roomId },
            search: {
              displayName: displayName.trim(),
            },
          })
        }
      }
    } catch (err) {
      console.error("Error:", err)
      setError(err instanceof Error ? err.message : "エラーが発生しました")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>ゲームを始める</DialogTitle>
          <DialogDescription>表示名と役職を選択してください</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 表示名入力 */}
          <div className="space-y-2">
            <Label htmlFor="displayName">表示名</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="あなたの名前"
              maxLength={50}
            />
          </div>

          {/* 役職選択 */}
          <div className="space-y-3">
            <Label>役職を選択</Label>
            <RadioGroup
              value={role || ""}
              onValueChange={(value) => setRole(value as Role)}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="politician" id="politician" />
                <Label
                  htmlFor="politician"
                  className="font-normal cursor-pointer"
                >
                  政治家（部屋を作成）
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="detective" id="detective" />
                <Label
                  htmlFor="detective"
                  className="font-normal cursor-pointer"
                >
                  探偵（部屋に参加）
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* 政治家のオプション */}
          {role === "politician" && (
            <div className="space-y-3 pl-6 border-l-2 border-blue-200">
              {/* AI対戦モードスイッチ */}
              <div className="flex items-center space-x-2 pb-2 border-b">
                <Checkbox
                  id="politicianAiMode"
                  checked={isAiMode}
                  onCheckedChange={(checked) => {
                    setIsAiMode(checked as boolean)
                    // AI対戦モードをONにしたら、パスワード保護をOFF
                    if (checked) {
                      setWithPassword(false)
                    }
                  }}
                />
                <Label
                  htmlFor="politicianAiMode"
                  className="font-medium cursor-pointer text-blue-700"
                >
                  🤖 AI対戦モード
                </Label>
              </div>

              {!isAiMode ? (
                <>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="withPassword"
                      checked={withPassword}
                      onCheckedChange={(checked) =>
                        setWithPassword(checked as boolean)
                      }
                    />
                    <Label
                      htmlFor="withPassword"
                      className="font-normal cursor-pointer"
                    >
                      パスワードで保護する
                    </Label>
                  </div>
                  {withPassword && (
                    <p className="text-sm text-gray-600">
                      パスワードは部屋作成後に表示されます
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-600">
                  AI探偵と対戦します。すぐにゲームを開始できます。
                </p>
              )}
            </div>
          )}

          {/* 探偵のオプション */}
          {role === "detective" && (
            <div className="space-y-3 pl-6 border-l-2 border-blue-200">
              {/* AI対戦モードスイッチ */}
              <div className="flex items-center space-x-2 pb-2 border-b">
                <Checkbox
                  id="isAiMode"
                  checked={isAiMode}
                  onCheckedChange={(checked) => {
                    setIsAiMode(checked as boolean)
                    // AI対戦モードをONにしたら、他のモードをリセット
                    if (checked) {
                      setDetectiveMode("random")
                      setPassword("")
                    }
                  }}
                />
                <Label
                  htmlFor="isAiMode"
                  className="font-medium cursor-pointer text-blue-700"
                >
                  🤖 AI対戦モード
                </Label>
              </div>

              {!isAiMode ? (
                <>
                  <RadioGroup
                    value={detectiveMode}
                    onValueChange={(value) =>
                      setDetectiveMode(value as DetectiveMode)
                    }
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="random" id="random" />
                      <Label
                        htmlFor="random"
                        className="font-normal cursor-pointer"
                      >
                        ランダムマッチング
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="password" id="password-mode" />
                      <Label
                        htmlFor="password-mode"
                        className="font-normal cursor-pointer"
                      >
                        パスワードで参加
                      </Label>
                    </div>
                  </RadioGroup>

                  {detectiveMode === "password" && (
                    <div className="space-y-2 pt-2">
                      <Label htmlFor="password">パスワード（8桁）</Label>
                      <Input
                        id="password"
                        value={password}
                        onChange={(e) =>
                          setPassword(e.target.value.toUpperCase())
                        }
                        placeholder="例: A1B2C3D4"
                        maxLength={8}
                        className="font-mono uppercase"
                      />
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-600">
                  AI政治家と対戦します。すぐにゲームを開始できます。
                </p>
              )}
            </div>
          )}

          {/* エラーメッセージ */}
          {error && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded">
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="flex-1"
          >
            キャンセル
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !role || !displayName.trim()}
            className="flex-1"
          >
            {isLoading ? "処理中..." : "開始"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

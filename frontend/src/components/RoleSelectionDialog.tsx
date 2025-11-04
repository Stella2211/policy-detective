import { Button } from "./ui/button"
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
import { Switch } from "./ui/switch"
import { PoliticianOptions } from "./role-selection/PoliticianOptions"
import { DetectiveOptions } from "./role-selection/DetectiveOptions"
import { useRoleSelection } from "../hooks/useRoleSelection"

type Role = "politician" | "detective"

interface RoleSelectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialMode?: "ai" | "online"
}

export function RoleSelectionDialog({
  open,
  onOpenChange,
  initialMode = "online",
}: RoleSelectionDialogProps) {
  const {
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
  } = useRoleSelection(initialMode === "ai")

  const handleAiModeChange = (checked: boolean) => {
    setIsAiMode(checked)
    if (checked && role === "politician") {
      setWithPassword(false)
    } else if (checked && role === "detective") {
      setDetectiveMode("random")
      setPassword("")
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
          {/* ゲームモード選択 */}
          <div className="flex items-center justify-center gap-3 p-3 bg-gray-50 rounded-lg">
            <span
              className={`text-sm font-medium transition-colors ${
                isAiMode ? "text-blue-600" : "text-gray-500"
              }`}
            >
              AI対戦
            </span>
            <Switch
              checked={!isAiMode}
              onCheckedChange={(checked) => handleAiModeChange(!checked)}
            />
            <span
              className={`text-sm font-medium transition-colors ${
                !isAiMode ? "text-blue-600" : "text-gray-500"
              }`}
            >
              オンラインマッチング
            </span>
          </div>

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
            <PoliticianOptions
              isAiMode={isAiMode}
              withPassword={withPassword}
              onWithPasswordChange={setWithPassword}
            />
          )}

          {/* 探偵のオプション */}
          {role === "detective" && (
            <DetectiveOptions
              isAiMode={isAiMode}
              detectiveMode={detectiveMode}
              onDetectiveModeChange={setDetectiveMode}
              password={password}
              onPasswordChange={setPassword}
            />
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

import { Checkbox } from "../ui/checkbox"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { RadioGroup, RadioGroupItem } from "../ui/radio-group"

type DetectiveMode = "random" | "password"

export interface DetectiveOptionsProps {
  isAiMode: boolean
  onAiModeChange: (checked: boolean) => void
  detectiveMode: DetectiveMode
  onDetectiveModeChange: (mode: DetectiveMode) => void
  password: string
  onPasswordChange: (password: string) => void
}

export function DetectiveOptions({
  isAiMode,
  onAiModeChange,
  detectiveMode,
  onDetectiveModeChange,
  password,
  onPasswordChange,
}: DetectiveOptionsProps) {
  return (
    <div className="space-y-3 pl-6 border-l-2 border-blue-200">
      {/* AI対戦モードスイッチ */}
      <div className="flex items-center space-x-2 pb-2 border-b">
        <Checkbox
          id="isAiMode"
          checked={isAiMode}
          onCheckedChange={(checked) => onAiModeChange(checked as boolean)}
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
              onDetectiveModeChange(value as DetectiveMode)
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
                  onPasswordChange(e.target.value.toUpperCase())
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
  )
}

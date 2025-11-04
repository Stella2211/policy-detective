import { Checkbox } from "../ui/checkbox"
import { Label } from "../ui/label"

export interface PoliticianOptionsProps {
  isAiMode: boolean
  onAiModeChange: (checked: boolean) => void
  withPassword: boolean
  onWithPasswordChange: (checked: boolean) => void
}

export function PoliticianOptions({
  isAiMode,
  onAiModeChange,
  withPassword,
  onWithPasswordChange,
}: PoliticianOptionsProps) {
  return (
    <div className="space-y-3 pl-6 border-l-2 border-blue-200">
      {/* AI対戦モードスイッチ */}
      <div className="flex items-center space-x-2 pb-2 border-b">
        <Checkbox
          id="politicianAiMode"
          checked={isAiMode}
          onCheckedChange={(checked) => onAiModeChange(checked as boolean)}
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
                onWithPasswordChange(checked as boolean)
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
  )
}

import { Checkbox } from "../ui/checkbox"
import { Label } from "../ui/label"

export interface PoliticianOptionsProps {
  isAiMode: boolean
  withPassword: boolean
  onWithPasswordChange: (checked: boolean) => void
}

export function PoliticianOptions({
  isAiMode,
  withPassword,
  onWithPasswordChange,
}: PoliticianOptionsProps) {
  return (
    <div className="space-y-3 pl-6 border-l-2 border-blue-200">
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

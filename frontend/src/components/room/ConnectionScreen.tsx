import { Loader2 } from "lucide-react"
import { Card, CardContent } from "../ui/card"
import { PasswordDisplay } from "./PasswordDisplay"

export interface ConnectionScreenProps {
  connectionError: string | null
  password?: string
  isNewRoom?: boolean
}

export function ConnectionScreen({
  connectionError,
  password,
  isNewRoom,
}: ConnectionScreenProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 flex items-center justify-center">
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <Loader2 className="w-12 h-12 mx-auto animate-spin text-blue-600" />
          <p className="text-gray-600">接続中...</p>
          {connectionError && (
            <p className="text-red-600 text-sm mt-2">{connectionError}</p>
          )}

          {/* 新しく作成した部屋でパスワードがある場合は表示 */}
          {isNewRoom && password && (
            <div className="mt-6 text-left">
              <PasswordDisplay password={password} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

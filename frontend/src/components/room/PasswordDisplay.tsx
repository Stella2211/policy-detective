import { useState } from "react"
import { Copy, Check } from "lucide-react"
import { Button } from "../ui/button"
import { Card, CardContent } from "../ui/card"

export interface PasswordDisplayProps {
  password: string
  variant?: "inline" | "card"
}

export function PasswordDisplay({
  password,
  variant = "inline",
}: PasswordDisplayProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(password)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (variant === "card") {
    return (
      <Card className="bg-yellow-50 border-yellow-200">
        <CardContent className="pt-4 pb-4">
          <p className="text-xs font-medium text-yellow-900 mb-2">
            部屋のパスワード
          </p>
          <div className="flex items-center gap-2">
            <code className="px-3 py-1.5 bg-white border border-yellow-300 rounded font-mono text-sm">
              {password}
            </code>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleCopy}
              className="h-8 w-8 p-0"
            >
              {copied ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
      <p className="text-sm font-medium text-yellow-900 mb-2">
        この部屋はパスワード保護されています
      </p>
      <div className="flex items-center gap-2">
        <code className="flex-1 px-3 py-2 bg-white border border-yellow-300 rounded font-mono text-lg">
          {password}
        </code>
        <Button
          size="sm"
          variant="outline"
          onClick={handleCopy}
          className="shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 mr-1" />
              コピー済み
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 mr-1" />
              コピー
            </>
          )}
        </Button>
      </div>
      <p className="text-xs text-yellow-700 mt-2">
        このパスワードを探偵に共有してください
      </p>
    </div>
  )
}

import { useEffect, useState, createContext, useContext } from "react"
import { useMutation } from "@tanstack/react-query"
import { client } from "../lib/client"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card"
import { Alert, AlertDescription } from "./ui/alert"
import { Loader2, Shield } from "lucide-react"
import { toast } from "sonner"
import { AUTH_TOKEN_KEY } from "@/config/constants"

interface VerifyCodeResponse {
  message: string
  token: string
}

interface ErrorResponse {
  message: string
}

interface VerifyTokenResponse {
  valid: boolean
}

interface AuthGateProps {
  children: React.ReactNode
}

interface AuthContextType {
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthGate")
  }
  return context
}

export function AuthGate({ children }: AuthGateProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authCode, setAuthCode] = useState("")
  const [isLoading, setIsLoading] = useState(true)

  // 起動時にlocalStorageからJWTトークンを取得して検証
  useEffect(() => {
    const verifyStoredToken = async () => {
      const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
      if (!storedToken) {
        setIsLoading(false)
        return
      }

      try {
        const res = await client.auth["verify-token"].$post({
          json: { token: storedToken },
        })

        if (res.ok) {
          const data = (await res.json()) as VerifyTokenResponse
          if (data.valid) {
            setIsAuthenticated(true)
          } else {
            localStorage.removeItem(AUTH_TOKEN_KEY)
          }
        } else {
          localStorage.removeItem(AUTH_TOKEN_KEY)
        }
      } catch (error) {
        console.error("Token verification failed:", error)
        localStorage.removeItem(AUTH_TOKEN_KEY)
      }

      setIsLoading(false)
    }

    verifyStoredToken()
  }, [])

  // 認証コード要求のミューテーション
  const requestCodeMutation = useMutation({
    async mutationFn() {
      const res = await client.auth["request-code"].$post()
      if (!res.ok) {
        const error = (await res.json()) as ErrorResponse
        throw new Error(error.message || "認証コードの送信に失敗しました")
      }
      return await res.json()
    },
    onSuccess() {
      toast.success("認証コードをDiscordに送信しました")
    },
    onError(error) {
      toast.error(error.message)
    },
  })

  // 認証コード検証のミューテーション
  const verifyCodeMutation = useMutation({
    async mutationFn(code: string) {
      const res = await client.auth["verify-code"].$post({
        json: { code },
      })
      if (!res.ok) {
        const error = (await res.json()) as ErrorResponse
        throw new Error(error.message || "認証に失敗しました")
      }
      return (await res.json()) as VerifyCodeResponse
    },
    onSuccess(data) {
      // 認証成功したらJWTトークンをlocalStorageに保存
      localStorage.setItem(AUTH_TOKEN_KEY, data.token)
      setIsAuthenticated(true)
      toast.success("認証に成功しました")
    },
    onError(error) {
      toast.error(error.message)
    },
  })

  const handleRequestCode = () => {
    requestCodeMutation.mutate()
  }

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedCode = authCode.trim().toUpperCase()
    if (trimmedCode.length !== 8 || !/^[A-Z0-9]{8}$/.test(trimmedCode)) {
      toast.error("認証コードは8桁の英数字（大文字）です")
      return
    }
    verifyCodeMutation.mutate(trimmedCode)
  }

  const handleLogout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    setIsAuthenticated(false)
    setAuthCode("")
    toast.info("ログアウトしました")
  }

  // 初期ローディング中
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  // 認証済み
  if (isAuthenticated) {
    return (
      <AuthContext.Provider value={{ logout: handleLogout }}>
        {children}
      </AuthContext.Provider>
    )
  }

  // 未認証 - ログインフォームを表示
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Shield className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">管理画面ログイン</CardTitle>
          <CardDescription>
            Discord経由で認証コードを取得してください
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <Button
              onClick={handleRequestCode}
              disabled={requestCodeMutation.isPending}
              className="w-full"
              size="lg"
              type="button"
            >
              {requestCodeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  送信中...
                </>
              ) : (
                "Discordへ認証コードを送信"
              )}
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-500">
                コードを受け取ったら
              </span>
            </div>
          </div>

          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div>
              <Input
                type="text"
                placeholder="8桁の認証コード"
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value.toUpperCase())}
                maxLength={8}
                pattern="[A-Z0-9]{8}"
                className="text-center text-lg tracking-widest"
                disabled={verifyCodeMutation.isPending}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={
                verifyCodeMutation.isPending || authCode.trim().length !== 8
              }
            >
              {verifyCodeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  認証中...
                </>
              ) : (
                "認証"
              )}
            </Button>
          </form>

          {requestCodeMutation.isSuccess && (
            <Alert>
              <AlertDescription>
                Discordに認証コードを送信しました。コードを入力してください。
              </AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="flex justify-center">
          <p className="text-xs text-gray-500 text-center">
            認証コードはDiscordで受け取ってください
            <br />
            コードの有効期限は15分です
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

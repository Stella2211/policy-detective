import { createFileRoute } from "@tanstack/react-router"
import {
  AlertTriangle,
  Bot,
  MessageCircleQuestion,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react"
import { useEffect, useState } from "react"
import { RoleSelectionDialog } from "../components/RoleSelectionDialog"
import { Button } from "../components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { clearDisplayName } from "../lib/displayName"
import { isExhibitionMode } from "../lib/exhibitionMode"

export const Route = createFileRoute("/")({ component: HomePage })

function HomePage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedMode, setSelectedMode] = useState<"ai" | "online">("ai")

  // 展示モードがオンの場合、トップページ読込時にユーザー名をクリア
  useEffect(() => {
    if (isExhibitionMode()) {
      clearDisplayName()
    }
  }, [])

  const handleModeSelect = (mode: "ai" | "online") => {
    setSelectedMode(mode)
    setIsDialogOpen(true)
  }

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 via-white to-gray-50">
      <section className="relative py-20 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-r from-blue-50 via-blue-50/50 to-blue-50"></div>
        <div className="relative max-w-5xl mx-auto">
          <div className="mb-6">
            <div className="inline-block px-6 py-3 bg-blue-50 border border-blue-200 rounded-lg mb-8">
              <p className="text-sm text-blue-900 font-medium">
                本プロジェクトは法政大学 社会学部
                共創デザイン研究室（森ゼミ）が実施する、若者の政治関心に関する研究プロジェクトです。
                <br />
                ゲームのプレイデータは、個人が特定できない形式で研究に活用させていただきます。
              </p>
            </div>
            <h1 className="text-6xl md:text-7xl font-black text-gray-900 mb-4">
              政策探偵
            </h1>
            <p className="text-2xl md:text-3xl text-gray-700 mb-4 font-light">
              質問を重ねて真実を見抜け
            </p>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mb-4">
              政治家が選んだカードを3回の質問で当てる推理ゲーム。
              探偵役になって鋭い質問を投げかけるか、政治家役になって巧みな回答で惑わせるか。
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={() => setIsDialogOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-lg px-8 py-6"
            >
              ゲームを始める
            </Button>
          </div>
        </div>
      </section>

      <RoleSelectionDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        initialMode={selectedMode}
      />

      <section className="py-16 px-6 max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
          ゲームの流れ
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-blue-600" />
              </div>
              <CardTitle className="text-gray-900">1. カード選択</CardTitle>
              <CardDescription className="text-gray-600">
                政治家役が11枚のカードから1枚を秘密裏に選びます
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-white border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                <MessageCircleQuestion className="w-6 h-6 text-blue-600" />
              </div>
              <CardTitle className="text-gray-900">2. 質問タイム</CardTitle>
              <CardDescription className="text-gray-600">
                探偵役が3回まで質問可能。政治家は4段階（はい/部分的にそう/部分的に違う/いいえ）で回答します
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-white border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                <Trophy className="w-6 h-6 text-blue-600" />
              </div>
              <CardTitle className="text-gray-900">3. 推理と結果</CardTitle>
              <CardDescription className="text-gray-600">
                探偵役がカードを当てれば探偵の勝ち、外せば政治家の勝ちです
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section className="py-16 px-6 max-w-7xl mx-auto">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-linear-to-r from-blue-50 to-purple-50 rounded-full border border-blue-200 mb-4">
            <Zap className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-semibold text-blue-900">
              AI搭載の最先端ゲーム体験
            </span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            遊び方を選ぼう
          </h2>
          <p className="text-gray-600 text-lg">
            1人でAI対戦、または友達とオンラインマッチ
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* オンラインマッチ */}
          <Card
            className="bg-white border-2 border-gray-200 shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer"
            onClick={() => handleModeSelect("online")}
          >
            <CardHeader>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <Users className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-gray-900 text-2xl">
                    オンラインマッチ
                  </CardTitle>
                  <p className="text-sm text-gray-600 font-semibold mt-1">
                    2人以上でプレイ
                  </p>
                </div>
              </div>
              <CardDescription className="text-gray-700 text-base space-y-3">
                <p className="font-medium">友達と一緒にリアルタイムで対戦</p>
                <div className="space-y-2 text-sm">
                  <p className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>
                      政治家役：<strong className="text-gray-900">1人</strong>
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>
                      探偵役：
                      <strong className="text-gray-900">1〜3人</strong>
                    </span>
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <p className="text-xs text-gray-600">
                    💡
                    部屋を作成してパスワードを共有、またはマッチングで対戦相手を探す
                  </p>
                </div>
              </CardDescription>
            </CardHeader>
          </Card>

          {/* AI対戦 */}
          <Card
            className="bg-linear-to-br from-blue-50 to-purple-50 border-2 border-blue-300 shadow-lg hover:shadow-xl transition-all duration-300 relative overflow-hidden cursor-pointer"
            onClick={() => handleModeSelect("ai")}
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-200 rounded-full -mr-16 -mt-16 opacity-20"></div>
            <CardHeader className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                  <Bot className="w-7 h-7 text-white" />
                </div>
                <div>
                  <CardTitle className="text-gray-900 text-2xl flex items-center gap-2">
                    AI対戦
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-xs font-bold rounded-full">
                      <Sparkles className="w-3 h-3" />
                      NEW
                    </span>
                  </CardTitle>
                  <p className="text-sm text-gray-600 font-semibold mt-1">
                    1人でプレイ可能
                  </p>
                </div>
              </div>
              <CardDescription className="text-gray-700 text-base space-y-3">
                <p className="font-medium">最先端の生成AIと対戦できます</p>
                <div className="space-y-2 text-sm">
                  <p className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>
                      <strong className="text-gray-900">
                        探偵 vs AI政治家
                      </strong>
                      ：AIの回答から真実を見抜け
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>
                      <strong className="text-gray-900">
                        政治家 vs AI探偵
                      </strong>
                      ：AIの鋭い質問をかわせ
                    </span>
                  </p>
                </div>
                <div className="pt-2 border-t border-blue-200">
                  <p className="text-xs text-gray-600">
                    💡 待ち時間なし、いつでもすぐに対戦開始
                  </p>
                </div>
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section className="py-16 px-6 max-w-5xl mx-auto">
        <div className=" rounded-lg p-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="shrink-0">
              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                使用上の注意
              </h2>
              <div className="space-y-4 text-gray-700">
                <div className="flex items-start gap-3">
                  <span className="text-amber-600 font-bold mt-1">1.</span>
                  <p>
                    ゲーム内チャットやカード選択などのプレイデータは、個人が特定できない形式で研究に使用されます。
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-amber-600 font-bold mt-1">2.</span>
                  <p>
                    AI関連機能を実現するために、やり取り等のデータはAIサービスのプロバイダーとも共有されます。
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-amber-600 font-bold mt-1">3.</span>
                  <p className="font-semibold text-amber-900">
                    プライベートな内容は送信しないでください。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-gray-100 border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-sm text-gray-600">
            © 2025 法政大学 社会学部 共創デザイン研究室（森ゼミ）
          </p>
        </div>
      </footer>
    </div>
  )
}

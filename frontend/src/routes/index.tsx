import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { Users, MessageCircleQuestion, Trophy, Sparkles } from "lucide-react"
import { Button } from "../components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"
import { RoleSelectionDialog } from "../components/RoleSelectionDialog"

export const Route = createFileRoute("/")({ component: HomePage })

function HomePage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <section className="relative py-20 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50 via-blue-50/50 to-blue-50"></div>
        <div className="relative max-w-5xl mx-auto">
          <div className="mb-6">
            <h1 className="text-6xl md:text-7xl font-black text-gray-900 mb-4">
              政策探偵
            </h1>
            <p className="text-2xl md:text-3xl text-gray-700 mb-4 font-light">
              質問を重ねて真実を見抜け
            </p>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mb-8">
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
                探偵役が3回まで質問可能。政治家は4段階（はい/多分そう/多分違う/いいえ）で回答します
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

      <section className="py-16 px-6 max-w-5xl mx-auto">
        <Card className="bg-white border-gray-200 shadow-md">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-8 h-8 text-blue-600" />
              <CardTitle className="text-gray-900 text-2xl">
                プレイ人数
              </CardTitle>
            </div>
            <CardDescription className="text-gray-700 text-lg">
              <div className="space-y-2">
                <p>
                  <strong className="text-gray-900">2人以上</strong>でプレイ可能
                </p>
                <p>
                  政治家役: <strong className="text-gray-900">1人</strong>
                </p>
                <p>
                  探偵役: <strong className="text-gray-900">最大3人</strong>
                </p>
                <p className="text-sm text-gray-600">
                  ※オンライン版では探偵役を3人までに制限しています
                </p>
              </div>
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    </div>
  )
}

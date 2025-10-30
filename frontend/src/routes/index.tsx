import { Link, createFileRoute } from "@tanstack/react-router"
import { Users, MessageCircleQuestion, Trophy, Sparkles } from "lucide-react"
import { Button } from "../components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card"

export const Route = createFileRoute("/")({ component: HomePage })

function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <section className="relative py-20 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-purple-500/10"></div>
        <div className="relative max-w-5xl mx-auto">
          <div className="mb-6">
            <h1 className="text-6xl md:text-7xl font-black text-white mb-4">
              政策探偵
            </h1>
            <p className="text-2xl md:text-3xl text-gray-300 mb-4 font-light">
              質問を重ねて真実を見抜け
            </p>
            <p className="text-lg text-gray-400 max-w-3xl mx-auto mb-8">
              政治家が選んだカードを3回の質問で当てる推理ゲーム。
              探偵役になって鋭い質問を投げかけるか、政治家役になって巧みな回答で惑わせるか。
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/rooms">
              <Button
                size="lg"
                className="bg-cyan-500 hover:bg-cyan-600 text-white font-semibold text-lg px-8 py-6"
              >
                ルーム一覧を見る
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 px-6 max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-white text-center mb-12">
          ゲームの流れ
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700 hover:border-cyan-500/50 transition-all duration-300">
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-cyan-400" />
              </div>
              <CardTitle className="text-white">1. カード選択</CardTitle>
              <CardDescription className="text-gray-400">
                政治家役が11枚のカードから1枚を秘密裏に選びます
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700 hover:border-cyan-500/50 transition-all duration-300">
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mb-4">
                <MessageCircleQuestion className="w-6 h-6 text-cyan-400" />
              </div>
              <CardTitle className="text-white">2. 質問タイム</CardTitle>
              <CardDescription className="text-gray-400">
                探偵役が3回まで質問可能。政治家は4段階（はい/多分そう/多分違う/いいえ）で回答します
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700 hover:border-cyan-500/50 transition-all duration-300">
            <CardHeader>
              <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mb-4">
                <Trophy className="w-6 h-6 text-cyan-400" />
              </div>
              <CardTitle className="text-white">3. 推理と結果</CardTitle>
              <CardDescription className="text-gray-400">
                探偵役がカードを当てれば探偵の勝ち、外せば政治家の勝ちです
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section className="py-16 px-6 max-w-5xl mx-auto">
        <Card className="bg-slate-800/50 backdrop-blur-sm border-slate-700">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-8 h-8 text-cyan-400" />
              <CardTitle className="text-white text-2xl">プレイ人数</CardTitle>
            </div>
            <CardDescription className="text-gray-300 text-lg">
              <div className="space-y-2">
                <p>
                  <strong className="text-white">2人以上</strong>でプレイ可能
                </p>
                <p>
                  政治家役: <strong className="text-white">1人</strong>
                </p>
                <p>
                  探偵役: <strong className="text-white">最大3人</strong>
                </p>
                <p className="text-sm text-gray-400">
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

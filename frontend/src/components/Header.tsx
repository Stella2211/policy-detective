import { Link } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { FileText, Home, Menu, Monitor, Trash2, X } from "lucide-react"
import { useState, useEffect } from "react"
import { clearAllLocalStorageData } from "../lib/localStorage"
import { isExhibitionMode, setExhibitionMode } from "../lib/exhibitionMode"
import { client } from "../lib/client"
import { Switch } from "./ui/switch"
import { Label } from "./ui/label"

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const [exhibitionModeEnabled, setExhibitionModeEnabled] = useState(false)

  // クライアントサイドでマウント後にlocalStorageから値を読み取る
  useEffect(() => {
    setExhibitionModeEnabled(isExhibitionMode())
  }, [])

  // アンケートURLの設定を取得
  const { data: surveyUrlSetting } = useSuspenseQuery({
    queryKey: ["settings", "survey_url"],
    async queryFn() {
      const res = await client.settings[":key"].$get({
        param: { key: "survey_url" },
      })
      if (!res.ok) {
        return { key: "survey_url", value: null }
      }
      return await res.json()
    },
    // エラー時はnullを返す（アンケートURL取得失敗はアプリの動作を妨げない）
    retry: 1,
  })

  const handleClearData = () => {
    if (
      confirm(
        "保存されているすべてのデータを削除しますか？\n\nこの操作は取り消せません。",
      )
    ) {
      clearAllLocalStorageData()
      alert("すべてのデータを削除しました。")
    }
  }

  const handleExhibitionModeToggle = (checked: boolean) => {
    setExhibitionMode(checked)
    setExhibitionModeEnabled(checked)
  }

  return (
    <>
      <header className="p-4 flex items-center bg-white text-gray-900 shadow-md border-b border-gray-200">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>
        <h1 className="ml-4 text-xl font-bold">
          <Link to="/" className="hover:text-blue-600 transition-colors">
            政策探偵
          </Link>
        </h1>
      </header>

      <aside
        className={`fixed top-0 left-0 h-full w-80 bg-white text-gray-900 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold">メニュー</h2>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 transition-colors mb-2"
            activeProps={{
              className:
                "flex items-center gap-3 p-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors mb-2",
            }}
          >
            <Home size={20} />
            <span className="font-medium">ホーム</span>
          </Link>

          {surveyUrlSetting?.value && (
            <a
              href={surveyUrlSetting.value}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 transition-colors mb-2"
            >
              <FileText size={20} />
              <span className="font-medium">アンケート</span>
            </a>
          )}
        </nav>

        <div className="p-4 border-t border-gray-200 space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
            <div className="flex items-center gap-3">
              <Monitor size={20} className="text-gray-600" />
              <Label htmlFor="exhibition-mode" className="font-medium">
                展示モード
              </Label>
            </div>
            <Switch
              id="exhibition-mode"
              checked={exhibitionModeEnabled}
              onCheckedChange={handleExhibitionModeToggle}
            />
          </div>
          <p className="text-xs text-gray-500 px-1">
            展示モードをオンにすると、トップページを開くたびにユーザー名がリセットされます。
          </p>
          <button
            type="button"
            onClick={handleClearData}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors font-medium"
          >
            <Trash2 size={20} />
            <span>保存データを削除</span>
          </button>
        </div>
      </aside>
    </>
  )
}

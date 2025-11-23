import { useState } from "react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { toast } from "sonner"
import { Save, X } from "lucide-react"
import { client } from "../../lib/client"

interface SurveyUrlSettingsProps {
  surveyUrl: string | null
  onUpdate: () => void
}

export function SurveyUrlSettings({
  surveyUrl,
  onUpdate,
}: SurveyUrlSettingsProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(surveyUrl || "")
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleSave = async () => {
    if (!editValue.trim()) {
      toast.error("URLを入力してください")
      return
    }

    // 簡易的なURL検証
    try {
      new URL(editValue)
    } catch {
      toast.error("正しいURLを入力してください")
      return
    }

    setIsSaving(true)

    try {
      const res = await client.admin.settings[":key"].$put({
        param: { key: "survey_url" },
        json: { value: editValue },
      })

      if (!res.ok) {
        throw new Error("設定の更新に失敗しました")
      }

      toast.success("アンケートURLを設定しました")
      setIsEditing(false)
      onUpdate()
    } catch (error) {
      console.error("アンケートURLの設定に失敗しました:", error)
      toast.error(
        error instanceof Error
          ? error.message
          : "アンケートURLの設定に失敗しました",
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm("アンケートURLを削除しますか？")) return

    setIsDeleting(true)

    try {
      const res = await client.admin.settings[":key"].$put({
        param: { key: "survey_url" },
        json: { value: null },
      })

      if (!res.ok) {
        throw new Error("設定の削除に失敗しました")
      }

      toast.success("アンケートURLを削除しました")
      setEditValue("")
      setIsEditing(false)
      onUpdate()
    } catch (error) {
      console.error("アンケートURLの削除に失敗しました:", error)
      toast.error("アンケートURLの削除に失敗しました")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleCancel = () => {
    setEditValue(surveyUrl || "")
    setIsEditing(false)
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow mb-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        アンケートURL設定
      </h2>
      <p className="text-sm text-gray-600 mb-4">
        ゲーム終了時に表示されるアンケートのURLを設定できます
      </p>

      {isEditing ? (
        <div className="space-y-4">
          <Input
            type="url"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            placeholder="https://forms.google.com/..."
            className="max-w-2xl"
          />
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isSaving}>
              <Save className="h-4 w-4 mr-2" />
              保存
            </Button>
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isSaving}
            >
              キャンセル
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          {surveyUrl ? (
            <>
              <div className="flex-1">
                <p className="text-sm text-gray-700 font-mono bg-gray-50 p-2 rounded border border-gray-200">
                  {surveyUrl}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  編集
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  <X className="h-4 w-4 mr-2" />
                  削除
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-500 flex-1">
                アンケートURLが設定されていません
              </p>
              <Button onClick={() => setIsEditing(true)}>設定</Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

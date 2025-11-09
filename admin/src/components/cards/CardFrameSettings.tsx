import { useState } from "react"
import { Button } from "../ui/button"
import { toast } from "sonner"
import { Upload, X } from "lucide-react"
import { client, uploadImage } from "../../lib/client"
import { IMAGES_BASE_URL } from "../../config/constants"

interface CardFrameSettingsProps {
  frameImageKey: string | null
  onUpdate: () => void
}

export function CardFrameSettings({
  frameImageKey,
  onUpdate,
}: CardFrameSettingsProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file) return

    // 画像ファイルチェック
    if (!file.type.startsWith("image/")) {
      toast.error("画像ファイルを選択してください")
      return
    }

    setIsUploading(true)

    try {
      // 画像をアップロード
      const { key } = await uploadImage(file)

      // 設定を更新
      const res = await client.admin.settings[":key"].$put({
        param: { key: "card_frame_image_key" },
        json: { value: key },
      })

      if (!res.ok) {
        throw new Error("設定の更新に失敗しました")
      }

      toast.success("カード枠画像を設定しました")
      onUpdate()
    } catch (error) {
      console.error("カード枠画像の設定に失敗しました:", error)
      toast.error(
        error instanceof Error
          ? error.message
          : "カード枠画像の設定に失敗しました",
      )
    } finally {
      setIsUploading(false)
      // ファイル入力をリセット
      event.target.value = ""
    }
  }

  const handleDelete = async () => {
    if (!confirm("カード枠画像を削除しますか？")) return

    setIsDeleting(true)

    try {
      const res = await client.admin.settings[":key"].$put({
        param: { key: "card_frame_image_key" },
        json: { value: null },
      })

      if (!res.ok) {
        throw new Error("設定の削除に失敗しました")
      }

      toast.success("カード枠画像を削除しました")
      onUpdate()
    } catch (error) {
      console.error("カード枠画像の削除に失敗しました:", error)
      toast.error("カード枠画像の削除に失敗しました")
    } finally {
      setIsDeleting(false)
    }
  }

  const frameImageUrl = frameImageKey
    ? `${IMAGES_BASE_URL}/${frameImageKey}`
    : null

  return (
    <div className="bg-white p-6 rounded-lg shadow mb-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        カード枠画像設定
      </h2>
      <p className="text-sm text-gray-600 mb-4">
        全てのカードに適用される枠画像を設定できます
      </p>

      <div className="flex items-start gap-4">
        {frameImageUrl ? (
          <div className="flex-1">
            <div className="relative inline-block">
              <img
                src={frameImageUrl}
                alt="カード枠"
                className="max-w-xs rounded border border-gray-200"
              />
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={isDeleting}
                className="mt-2"
              >
                <X className="h-4 w-4 mr-2" />
                削除
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex-1">
            <p className="text-sm text-gray-500 mb-2">
              枠画像が設定されていません
            </p>
          </div>
        )}

        <div>
          <input
            type="file"
            id="frame-image-upload"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={isUploading}
          />
          <label htmlFor="frame-image-upload">
            <Button asChild disabled={isUploading}>
              <span>
                <Upload className="h-4 w-4 mr-2" />
                {isUploading
                  ? "アップロード中..."
                  : frameImageUrl
                    ? "変更"
                    : "アップロード"}
              </span>
            </Button>
          </label>
        </div>
      </div>
    </div>
  )
}

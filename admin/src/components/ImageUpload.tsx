import { Upload, X, Loader2 } from "lucide-react"
import { useCallback, useState } from "react"
import { Button } from "./ui/button"
import { getImagesBaseUrl } from "../lib/images"
import { validateImageFile } from "../lib/validation"
import { isErrorResponse, isUploadResponse } from "../lib/type-guards"

interface ImageUploadProps {
  imageUrl?: string | null
  onUpload: (key: string) => void
  onRemove: () => void
}

export function ImageUpload({
  imageUrl,
  onUpload,
  onRemove,
}: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadImage = async (file: File) => {
    setIsUploading(true)
    setError(null)

    try {
      validateImageFile(file)

      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch(`${getImagesBaseUrl()}/upload`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData: unknown = await response.json().catch(() => ({}))
        const errorMessage = isErrorResponse(errorData)
          ? errorData.message || errorData.error || "アップロードに失敗しました"
          : "アップロードに失敗しました"
        throw new Error(errorMessage)
      }

      const data: unknown = await response.json()
      if (!isUploadResponse(data)) {
        throw new Error("Invalid response format")
      }
      onUpload(data.key)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "アップロードに失敗しました",
      )
    } finally {
      setIsUploading(false)
    }
  }

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)

      const files = Array.from(e.dataTransfer.files)
      if (files.length > 0 && files[0]) {
        uploadImage(files[0])
      }
    },
    [onUpload],
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (files && files.length > 0 && files[0]) {
        uploadImage(files[0])
      }
    },
    [onUpload],
  )

  const handleRemove = () => {
    setError(null)
    onRemove()
  }

  return (
    <div className="space-y-2">
      {imageUrl ? (
        <div className="relative group">
          <img
            src={imageUrl}
            alt="アップロード済み画像"
            className="w-full h-48 object-cover rounded-lg border"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleRemove}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`
            relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
            transition-colors
            ${isDragging ? "border-primary bg-primary/5" : "border-gray-300 hover:border-gray-400"}
            ${isUploading ? "pointer-events-none opacity-50" : ""}
          `}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isUploading}
          />

          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-gray-600">アップロード中...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-700">
                  クリックまたはドラッグ&ドロップで画像をアップロード
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  PNG、JPG、WEBP、GIF（最大5MB）
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>
      )}
    </div>
  )
}

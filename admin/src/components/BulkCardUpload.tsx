import JSZip from "jszip"
import { CheckCircle2, FileArchive, Loader2, XCircle } from "lucide-react"
import { useCallback, useState } from "react"
import { client, uploadImage } from "../lib/client"
import { Button } from "./ui/button"
import { Progress } from "./ui/progress"
import { parseCSV } from "../lib/csv"
import { createFileFromBlob } from "../lib/file-utils"

interface BulkCardUploadProps {
  onComplete: () => void
}

interface CardData {
  title: string
  description: string
  imagePath?: string
}

interface UploadResult {
  success: boolean
  title: string
  action?: "created" | "updated"
  error?: string
}

async function extractCardData(zip: JSZip): Promise<CardData[]> {
  const jsonFile = zip.file("cards.json")
  const csvFile = zip.file("cards.csv")

  if (jsonFile) {
    const jsonText = await jsonFile.async("text")
    return JSON.parse(jsonText) as CardData[]
  }

  if (csvFile) {
    const csvText = await csvFile.async("text")
    return parseCSV(csvText)
  }

  throw new Error("ZIPファイルに cards.json または cards.csv が見つかりません")
}

async function uploadCardImage(
  zip: JSZip,
  imagePath: string,
): Promise<string> {
  const imageFile = zip.file(imagePath)
  if (!imageFile) {
    throw new Error(`画像ファイルが見つかりません: ${imagePath}`)
  }

  // 画像を Blob として取得
  const imageBlob = await imageFile.async("blob")
  const imageFileName = imagePath.split("/").pop() || "image.jpg"
  const imageFileObject = createFileFromBlob(imageBlob, imageFileName)

  // 画像をアップロード（認証トークン付き）
  const uploadData = await uploadImage(imageFileObject)
  return uploadData.key
}

export function BulkCardUpload({ onComplete }: BulkCardUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentCard, setCurrentCard] = useState<string | null>(null)
  const [results, setResults] = useState<UploadResult[]>([])
  const [error, setError] = useState<string | null>(null)

  const processZipFile = useCallback(
    async (file: File) => {
      setIsProcessing(true)
      setError(null)
      setResults([])
      setProgress(0)
      setCurrentCard(null)

      try {
        const zip = await JSZip.loadAsync(file)
        const cardsData = await extractCardData(zip)

        if (cardsData.length === 0) {
          throw new Error("カードデータが空です")
        }

        // ステップ1: すべての画像をアップロード
        setCurrentCard("画像をアップロード中...")
        const cardsWithImageKeys: Array<{
          title: string
          description: string
          imageKey?: string
        }> = []

        for (let i = 0; i < cardsData.length; i++) {
          const card = cardsData[i]
          setProgress(Math.round(((i + 1) / cardsData.length) * 50)) // 前半50%

          let imageKey: string | undefined

          if (card.imagePath) {
            try {
              imageKey = await uploadCardImage(zip, card.imagePath)
            } catch (err) {
              console.error(
                `画像アップロードエラー (${card.title}):`,
                err,
              )
              // 画像アップロードに失敗しても続行（imageKeyなしで登録）
            }
          }

          cardsWithImageKeys.push({
            title: card.title,
            description: card.description,
            imageKey,
          })
        }

        // ステップ2: 一括upsert API呼び出し
        setCurrentCard("カードを一括登録中...")
        setProgress(75)

        const response = await client.admin.cards["bulk-upsert"].$post({
          json: { cards: cardsWithImageKeys },
        })

        if (!response.ok) {
          throw new Error("カードの一括登録に失敗しました")
        }

        const result = await response.json()

        // ステップ3: 結果を表示
        setProgress(100)
        const uploadResults: UploadResult[] = [
          ...result.created.map((card) => ({
            success: true,
            title: card.title,
            action: "created" as const,
          })),
          ...result.updated.map((card) => ({
            success: true,
            title: card.title,
            action: "updated" as const,
          })),
        ]

        setResults(uploadResults)
        setCurrentCard(null)

        // 成功したカードが1つ以上あれば完了コールバックを呼ぶ
        if (uploadResults.some((r) => r.success)) {
          setTimeout(() => {
            onComplete()
          }, 2000)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "処理に失敗しました")
      } finally {
        setIsProcessing(false)
      }
    },
    [onComplete],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)

      const files = Array.from(e.dataTransfer.files)
      if (files.length > 0 && files[0]) {
        processZipFile(files[0])
      }
    },
    [processZipFile],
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
        processZipFile(files[0])
      }
    },
    [processZipFile],
  )

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      const input = e.currentTarget.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement
      input?.click()
    }
  }, [])

  const handleReset = () => {
    setResults([])
    setError(null)
    setProgress(0)
    setCurrentCard(null)
  }

  return (
    <div className="space-y-4">
      {results.length === 0 && !error ? (
        <button
          type="button"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onKeyDown={handleKeyDown}
          disabled={isProcessing}
          className={`
            relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
            transition-colors w-full
            ${isDragging ? "border-primary bg-primary/5" : "border-gray-300 hover:border-gray-400"}
            ${isProcessing ? "pointer-events-none opacity-50" : ""}
          `}
        >
          <input
            type="file"
            accept=".zip"
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isProcessing}
          />

          {isProcessing ? (
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <div className="w-full max-w-md">
                <Progress value={progress} className="mb-2" />
                <p className="text-sm text-gray-600">
                  {currentCard ? `処理中: ${currentCard}` : "処理中..."}
                </p>
                <p className="text-xs text-gray-500 mt-1">{progress}% 完了</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <FileArchive className="h-8 w-8 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-700">
                  クリックまたはドラッグ&ドロップでZIPファイルをアップロード
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  cards.json/cards.csv + 画像ファイルを含むZIPファイル
                </p>
              </div>
            </div>
          )}
        </button>
      ) : null}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-2">
            <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">エラー</p>
              <p className="text-sm text-red-600 mt-1">{error}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="mt-3"
          >
            再試行
          </Button>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-700">処理結果</h3>
            <Button variant="outline" size="sm" onClick={handleReset}>
              新しいファイルをアップロード
            </Button>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {results.map((result, index) => (
              <div
                key={`${result.title}-${index}`}
                className={`p-3 rounded-lg border ${
                  result.success
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex items-start gap-2">
                  {result.success ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-sm font-medium ${result.success ? "text-green-800" : "text-red-800"}`}
                      >
                        {result.title}
                      </p>
                      {result.action && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            result.action === "created"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {result.action === "created" ? "新規作成" : "更新"}
                        </span>
                      )}
                    </div>
                    {result.error && (
                      <p className="text-xs text-red-600 mt-1">
                        {result.error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              新規作成: {results.filter((r) => r.action === "created").length} /{" "}
              更新: {results.filter((r) => r.action === "updated").length} /{" "}
              失敗: {results.filter((r) => !r.success).length}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

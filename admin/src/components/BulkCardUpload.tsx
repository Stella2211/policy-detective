import JSZip from "jszip"
import { CheckCircle2, FileArchive, Loader2, XCircle } from "lucide-react"
import { useCallback, useState } from "react"
import { client } from "../lib/client"
import { Button } from "./ui/button"
import { Progress } from "./ui/progress"

interface BulkCardUploadProps {
  onComplete: () => void
}

interface CardData {
  title: string
  description: string
  imagePath: string
}

interface UploadResult {
  success: boolean
  title: string
  error?: string
}

const IMAGES_BASE_URL =
  import.meta.env.MODE === "production"
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"

function parseCSV(text: string): CardData[] {
  const lines = text.trim().split("\n")
  if (lines.length < 2) {
    throw new Error("CSVファイルが空です")
  }

  // ヘッダー行を解析
  const header = lines[0].split(",").map((h) => h.trim())
  const titleIndex = header.indexOf("title")
  const descriptionIndex = header.indexOf("description")
  const imagePathIndex = header.indexOf("imagePath")

  if (titleIndex === -1 || descriptionIndex === -1 || imagePathIndex === -1) {
    throw new Error(
      'CSVファイルには "title", "description", "imagePath" 列が必要です',
    )
  }

  // データ行を解析
  const cards: CardData[] = []
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const values = line.split(",").map((v) => v.trim())
    cards.push({
      title: values[titleIndex] || "",
      description: values[descriptionIndex] || "",
      imagePath: values[imagePathIndex] || "",
    })
  }

  return cards
}

export function BulkCardUpload({ onComplete }: BulkCardUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentCard, setCurrentCard] = useState<string | null>(null)
  const [results, setResults] = useState<UploadResult[]>([])
  const [error, setError] = useState<string | null>(null)

  const getImageType = useCallback((fileName: string): string => {
    const ext = fileName.split(".").pop()?.toLowerCase()
    switch (ext) {
      case "jpg":
      case "jpeg":
        return "image/jpeg"
      case "png":
        return "image/png"
      case "webp":
        return "image/webp"
      case "gif":
        return "image/gif"
      default:
        return "image/jpeg"
    }
  }, [])

  const processZipFile = useCallback(
    async (file: File) => {
      setIsProcessing(true)
      setError(null)
      setResults([])
      setProgress(0)
      setCurrentCard(null)

      try {
        // ZIPファイルを解析
        const zip = await JSZip.loadAsync(file)

        // cards.json または cards.csv を探す
        let cardsData: CardData[] = []
        const jsonFile = zip.file("cards.json")
        const csvFile = zip.file("cards.csv")

        if (jsonFile) {
          const jsonText = await jsonFile.async("text")
          cardsData = JSON.parse(jsonText) as CardData[]
        } else if (csvFile) {
          const csvText = await csvFile.async("text")
          cardsData = parseCSV(csvText)
        } else {
          throw new Error(
            "ZIPファイルに cards.json または cards.csv が見つかりません",
          )
        }

        if (cardsData.length === 0) {
          throw new Error("カードデータが空です")
        }

        // 各カードを処理
        const uploadResults: UploadResult[] = []

        for (let i = 0; i < cardsData.length; i++) {
          const card = cardsData[i]
          setCurrentCard(card.title)
          setProgress(Math.round(((i + 1) / cardsData.length) * 100))

          try {
            // 画像ファイルを取得
            const imageFile = zip.file(card.imagePath)
            if (!imageFile) {
              throw new Error(`画像ファイルが見つかりません: ${card.imagePath}`)
            }

            // 画像を Blob として取得
            const imageBlob = await imageFile.async("blob")
            const imageFileName = card.imagePath.split("/").pop() || "image.jpg"
            const imageType = getImageType(imageFileName)
            const imageFileObject = new File([imageBlob], imageFileName, {
              type: imageType,
            })

            // 画像をアップロード
            const formData = new FormData()
            formData.append("file", imageFileObject)

            const uploadResponse = await fetch(`${IMAGES_BASE_URL}/upload`, {
              method: "POST",
              body: formData,
            })

            if (!uploadResponse.ok) {
              throw new Error("画像のアップロードに失敗しました")
            }

            const uploadData = (await uploadResponse.json()) as { key: string }

            // カード情報を保存
            const createResponse = await client.admin.cards.$post({
              json: {
                title: card.title,
                description: card.description,
                imageKey: uploadData.key,
              },
            })

            if (!createResponse.ok) {
              throw new Error("カードの作成に失敗しました")
            }

            uploadResults.push({
              success: true,
              title: card.title,
            })
          } catch (err) {
            uploadResults.push({
              success: false,
              title: card.title,
              error:
                err instanceof Error ? err.message : "エラーが発生しました",
            })
          }
        }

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
    [getImageType, onComplete],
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
      // ファイル入力をトリガー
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
                    <p
                      className={`text-sm font-medium ${result.success ? "text-green-800" : "text-red-800"}`}
                    >
                      {result.title}
                    </p>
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
              成功: {results.filter((r) => r.success).length} / 失敗:{" "}
              {results.filter((r) => !r.success).length}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

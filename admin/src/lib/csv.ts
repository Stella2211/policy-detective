interface CardData {
  title: string
  description: string
  imagePath: string
}

/**
 * CSV形式のテキストをCardDataの配列にパース
 */
export function parseCSV(text: string): CardData[] {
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

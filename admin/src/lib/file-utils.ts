/**
 * ファイル名から画像MIMEタイプを取得
 */
export function getImageType(fileName: string): string {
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
}

/**
 * Blobから指定したファイル名・タイプのFileオブジェクトを作成
 */
export function createFileFromBlob(
  blob: Blob,
  fileName: string,
): File {
  const imageType = getImageType(fileName)
  return new File([blob], fileName, { type: imageType })
}

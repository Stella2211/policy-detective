/**
 * 画像URLを生成するヘルパー関数
 */
export function getImagesBaseUrl(): string {
  return import.meta.env.MODE === "production"
    ? "https://images.policy-detective.starry-night.dev"
    : "http://localhost:3002"
}

/**
 * imageKeyから完全な画像URLを生成
 */
export function getImageUrl(imageKey: string | null): string | null {
  if (!imageKey) return null
  return `${getImagesBaseUrl()}/${imageKey}`
}

import { z } from "zod"

/**
 * 画像キーのバリデーション
 * images/src/schemas/upload.tsのimageKeyParamSchemaと整合性を保つ
 */
const imageKeySchema = z
  .string()
  .regex(
    /^[a-zA-Z0-9_\/-]+\.(jpg|jpeg|png|webp|gif)$/i,
    "無効な画像キー形式です",
  )
  .nullable()
  .optional()

/**
 * POST /admin/cards - カード作成のバリデーションスキーマ
 */
export const createCardSchema = z.object({
  title: z
    .string()
    .min(1, "タイトルは必須です")
    .max(200, "タイトルは200文字以内で入力してください"),
  description: z
    .string()
    .min(1, "説明は必須です")
    .max(1000, "説明は1000文字以内で入力してください"),
  imageKey: imageKeySchema,
})

/**
 * PUT /admin/cards/:id - カード更新のバリデーションスキーマ
 */
export const updateCardSchema = z.object({
  title: z
    .string()
    .min(1, "タイトルは必須です")
    .max(200, "タイトルは200文字以内で入力してください"),
  description: z
    .string()
    .min(1, "説明は必須です")
    .max(1000, "説明は1000文字以内で入力してください"),
  imageKey: imageKeySchema,
  isActive: z.boolean(),
})

/**
 * DELETE /admin/cards/:id - カード削除のパラメータバリデーション
 */
export const cardIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "IDは数値である必要があります")
    .transform(Number),
})

/**
 * POST /admin/cards/bulk-delete - 複数カード削除のバリデーションスキーマ
 */
export const bulkDeleteCardsSchema = z.object({
  ids: z
    .array(z.number().positive("IDは正の整数である必要があります"))
    .min(1, "削除するカードIDが指定されていません")
    .max(100, "一度に削除できるカードは100件までです"),
})

/**
 * POST /admin/cards/bulk-upsert - 複数カード一括追加/更新のバリデーションスキーマ
 * 同名（title）のカードが存在する場合は更新、存在しない場合は新規作成
 */
export const bulkUpsertCardsSchema = z.object({
  cards: z
    .array(
      z.object({
        title: z
          .string()
          .min(1, "タイトルは必須です")
          .max(200, "タイトルは200文字以内で入力してください"),
        description: z
          .string()
          .min(1, "説明は必須です")
          .max(1000, "説明は1000文字以内で入力してください"),
        imageKey: imageKeySchema,
      }),
    )
    .min(1, "カードデータが指定されていません")
    .max(100, "一度に追加/更新できるカードは100件までです"),
})

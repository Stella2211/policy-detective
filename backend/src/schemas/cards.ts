import { z } from "zod"

/**
 * POST /admin/cards - カード作成のバリデーションスキーマ
 */
export const createCardSchema = z.object({
  title: z.string().min(1, "タイトルは必須です").max(200, "タイトルは200文字以内で入力してください"),
  description: z.string().min(1, "説明は必須です").max(1000, "説明は1000文字以内で入力してください"),
  imageKey: z.string().nullable().optional(),
})

/**
 * PUT /admin/cards/:id - カード更新のバリデーションスキーマ
 */
export const updateCardSchema = z.object({
  title: z.string().min(1, "タイトルは必須です").max(200, "タイトルは200文字以内で入力してください"),
  description: z.string().min(1, "説明は必須です").max(1000, "説明は1000文字以内で入力してください"),
  imageKey: z.string().nullable(),
  isActive: z.boolean(),
})

/**
 * DELETE /admin/cards/:id - カード削除のパラメータバリデーション
 */
export const cardIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "IDは数値である必要があります").transform(Number),
})

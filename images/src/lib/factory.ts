import { createFactory } from "hono/factory"
import type { Bindings } from "./types"

/**
 * Honoファクトリーの設定
 * すべてのエンドポイントで使用する共通のファクトリー
 */
export const factory = createFactory<{ Bindings: Bindings }>()

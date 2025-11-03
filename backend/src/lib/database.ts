import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import type { Bindings } from "./types"

/**
 * Drizzle ORMのインスタンスを作成
 * @param db - Cloudflare D1データベースバインディング
 * @returns Drizzleインスタンス
 */
export function createDb(db: Bindings["policy_detective_db"]) {
  return drizzle(db, { schema })
}

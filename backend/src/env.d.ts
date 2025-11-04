/**
 * テスト環境の型定義
 */

declare module "cloudflare:test" {
  interface ProvidedEnv extends Env {
    policy_detective_db: D1Database
  }
}

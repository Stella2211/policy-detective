/**
 * Type definitions for cloudflare:test ProvidedEnv
 * Extends the ProvidedEnv interface from @cloudflare/vitest-pool-workers
 */
declare module "cloudflare:test" {
  interface ProvidedEnv {
    CARD_IMAGES: R2Bucket
  }
}

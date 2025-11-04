import { Hono } from "hono"
import { cors } from "hono/cors"
import type { Bindings } from "./lib/types"
import { getRoot, upload, getImage } from "./routes"

const app = new Hono<{ Bindings: Bindings }>()

// CORS設定
app.use("*", cors())

// ルート定義
const routes = app
  .get("/", ...getRoot)
  .post("/upload", ...upload)
  .get("/:key{.+}", ...getImage)

export default app
export type AppType = typeof routes

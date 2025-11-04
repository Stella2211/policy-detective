import { factory } from "../lib/factory"

/**
 * GET / - Images Service ルート
 */
export const getRoot = factory.createHandlers((c) => {
  return c.json({ message: "Policy Detective Images Service" })
})

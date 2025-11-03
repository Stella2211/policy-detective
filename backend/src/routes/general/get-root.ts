import { factory } from "../../lib/factory"

/**
 * GET / - APIルート
 */
export const getRoot = factory.createHandlers((c) => {
  return c.json({
    message: "Policy Detective API",
    version: "1.0.0",
  })
})

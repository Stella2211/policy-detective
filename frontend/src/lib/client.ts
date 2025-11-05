import { hc } from "hono/client"
import type { AppType } from "../../../backend/src/index"
import { BACKEND_URL } from "../config/constants"

export const client = hc<AppType>(BACKEND_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    return fetch(input, { ...init })
  },
})

import { useMutation } from "@tanstack/react-query"
import { client } from "../lib/client"

/**
 * AI質問候補生成フック
 *
 * これまでの質問履歴や場に出ているカードを考慮して、
 * AIが最適な質問候補を生成する。
 */
export function useSuggestQuestion(roomId: string) {
  return useMutation({
    mutationFn: async () => {
      const response = await client.rooms[":roomId"]["suggest-question"].$post({
        param: { roomId },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(
          "message" in errorData
            ? String(errorData.message)
            : "質問候補の生成に失敗しました",
        )
      }

      const data = await response.json()
      return data.suggestedQuestion
    },
  })
}

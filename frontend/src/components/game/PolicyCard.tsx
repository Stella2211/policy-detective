import { cn } from "../../lib/utils"
import { Badge } from "../ui/badge"

export interface PolicyCardProps {
  title: string
  description: string
  imageUrl?: string | null
  frameImageUrl?: string | null
  ringColor?: "green" | "blue" | "red" | null
  badge?: {
    text: string
    variant: "green" | "red"
  } | null
  className?: string
}

export function PolicyCard({
  title,
  description,
  imageUrl,
  frameImageUrl,
  ringColor,
  badge,
  className,
}: PolicyCardProps) {
  return (
    <div
      className={cn(
        "relative p-4 bg-white aspect-21/32 rounded-[20px]",
        className,
      )}
      style={
        frameImageUrl
          ? {
              backgroundImage: `url(${frameImageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      <div
        className={cn(
          "relative rounded-[30px] p-4 h-full flex flex-col",
          ringColor === "green" && "ring-4 ring-green-500",
          ringColor === "blue" && "ring-4 ring-blue-500",
          ringColor === "red" && "ring-4 ring-red-500",
        )}
      >
        {/* バッジ（正解/推理） */}
        {badge && (
          <Badge
            className={cn(
              "absolute top-2 right-2",
              badge.variant === "green" &&
                "bg-green-100 text-green-700 border-green-300",
              badge.variant === "red" &&
                "bg-red-100 text-red-700 border-red-300",
            )}
          >
            {badge.text}
          </Badge>
        )}

        {/* タイトル（上部） */}
        <div className="mb-3 min-h-[60px] flex items-center justify-center">
          <h3 className="text-center text-base font-bold text-gray-900 leading-snug">
            {title}
          </h3>
        </div>

        {/* 画像（中央） */}
        {imageUrl ? (
          <div className="mb-3 rounded-2xl overflow-hidden justify-center flex">
            <img
              src={imageUrl}
              alt={title}
              className="w-full aspect-4/3 object-contain"
            />
          </div>
        ) : (
          <div className="mb-3 rounded-2xl bg-gray-100 aspect-4/3 flex items-center justify-center">
            <span className="text-gray-400 text-sm">画像なし</span>
          </div>
        )}

        {/* 説明（下部） */}
        <div className="bg-cyan-400 rounded-2xl p-3 h-25 mt-auto overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <p className="text-sm text-gray-700 leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  )
}

"use client"

import { cn } from "@/lib/utils"
import type { Message } from "./chat-shell"
import { User } from "lucide-react"
import { MarkdownRenderer } from "./markdown-renderer"
import Image from "next/image"
import Strands from "./strands"

interface MessageBubbleProps {
  message: Message
  isStreaming?: boolean
  showAssistantIcon?: boolean
}

// Format time for display
function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export function MessageBubble({ message, isStreaming = false, showAssistantIcon = true }: MessageBubbleProps) {
  const isUser = message.role === "user"

  return (
    <div
      className={cn(
        "flex max-w-[90%] md:max-w-[80%] gap-2",
        isUser
          ? "ml-auto flex-row-reverse user-message-enter"
          : "mr-auto w-full max-w-3xl animate-in fade-in slide-in-from-bottom-2 duration-500 flex-col items-start",
      )}
    >
      {/* Message content */}
      <div className={cn("flex flex-col", isUser ? "items-end" : "w-full items-start")}>
        <div className={cn("flex items-center gap-3", !isUser && "mb-2")}>
          <div
            className={cn(
              "relative flex items-center justify-center shrink-0 transition-all duration-700 ease-out",
              isUser ? "h-8 w-8 rounded-full bg-[#1E40AF]" : "h-12 w-12",
              !isUser && isStreaming && "scale-110",
              !isUser && !showAssistantIcon && "invisible",
            )}
            aria-hidden="true"
          >
            {isUser ? (
              <User className="h-4 w-4 text-white" />
            ) : showAssistantIcon ? (
              <Strands
                className="h-12 w-12 shrink-0 orb-hop"
                colors={["#bcf4ff", "#0051ff", "#06b6d4", "#7c3aed"]}
                count={3}
                speed={isStreaming ? 1.05 : 0.7}
                amplitude={isStreaming ? 1.25 : 1}
                waviness={2}
                thickness={0.7}
                glow={1.8}
                taper={2.6}
                spread={1}
                intensity={isStreaming ? 0.75 : 0.5}
                saturation={2}
                scale={1.6}
                glass
                refraction={1.6}
                dispersion={1.3}
                glassSize={1}
                motionSignal={message.createdAt.getTime()}
                animateColors={isStreaming}
              />
            ) : null}
          </div>
          <span className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">{isUser ? "You" : "Sabat"}</span>
        </div>

        {/* Bubble */}
        <div
          className={cn(
            "rounded-2xl border-none overflow-hidden",
            isUser
              ? "bg-[#1E40AF] text-white rounded-br-md"
              : "border border-zinc-800/80 bg-zinc-900/70 px-4 py-3 text-zinc-100 rounded-bl-md shadow-[0_14px_40px_rgba(0,0,0,0.18)] backdrop-blur-sm",
          )}
          style={{
            boxShadow: isUser
              ? "rgba(14, 63, 126, 0.04) 0px 0px 0px 1px, rgba(42, 51, 69, 0.04) 0px 1px 1px -0.5px, rgba(42, 51, 70, 0.04) 0px 3px 3px -1.5px, rgba(42, 51, 70, 0.04) 0px 6px 6px -3px, rgba(14, 63, 126, 0.04) 0px 12px 12px -6px, rgba(14, 63, 126, 0.04) 0px 24px 24px -12px"
              : "none",
            willChange: isStreaming ? "height" : "auto",
            transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
          <div
            className={cn(isUser ? "px-4 py-3" : "max-w-[min(70ch,calc(100vw-3rem))] leading-7")}
            style={{
              transition: "max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease",
            }}
          >
            {isUser ? (
              <div className="flex flex-col gap-2">
                {message.imageData && (
                  <div className="w-20 h-20 rounded-lg overflow-hidden border border-stone-200">
                    <Image
                      src={message.imageData || "/placeholder.svg"}
                      alt="Uploaded image"
                      width={80}
                      height={80}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
              </div>
            ) : (
              <MarkdownRenderer content={message.content || " "} isStreaming={isStreaming} />
            )}
          </div>
        </div>

        {/* Timestamp */}
        <span className="text-xs text-zinc-500 mt-1">{formatTime(message.createdAt)}</span>
      </div>
    </div>
  )
}

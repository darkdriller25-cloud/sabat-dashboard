"use client"

import { useEffect, useState, type ComponentType } from "react"
import { Bot, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import Strands from "@/components/chat/strands"

type SabatAIAgentProps = {
  className?: string
  label?: string
}

export function SabatAIAgent({ className, label = "Talk to SABAT" }: SabatAIAgentProps) {
  const [open, setOpen] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [ChatShell, setChatShell] = useState<ComponentType | null>(null)

  const openAssistant = async () => {
    setOpen(true)
    const module = await import("@/components/chat/chat-shell")
    setChatShell(() => module.ChatShell)
  }

  const closeAssistant = () => {
    setOpen(false)
    setChatShell(null)
  }

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAssistant()
    }
    document.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <>
      <Button
        type="button"
        onClick={openAssistant}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className={cn(
          "group fixed bottom-5 right-5 z-[60] isolate flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-[#5B8CFF]/70 bg-[#0f2f78] p-0 text-white shadow-[0_10px_28px_-10px] shadow-[#1E40AF]/80 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200/80 hover:shadow-[0_14px_34px_-10px] hover:shadow-cyan-400/50 focus-visible:ring-2 focus-visible:ring-[#5B8CFF] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
      >
        <span className="absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          {isHovered && (
            <Strands
              className="h-full w-full"
              colors={["#bcf4ff", "#0051ff", "#06b6d4", "#7c3aed"]}
              count={3}
              speed={0.8}
              amplitude={1}
              waviness={2}
              thickness={0.7}
              glow={1.8}
              taper={2.6}
              spread={1}
              intensity={0.65}
              saturation={2}
              scale={1.6}
              glass
              refraction={1.6}
              dispersion={1.3}
              glassSize={1}
              animateColors
            />
          )}
        </span>
        <span className="relative z-10 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-focus-visible:scale-110">
          <Bot className="size-5" aria-hidden="true" />
        </span>
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-0 backdrop-blur-sm md:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Talk to SABAT AI assistant"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAssistant()
          }}
        >
          <section className="relative h-full w-full overflow-hidden bg-background shadow-2xl md:h-[calc(100dvh-2.5rem)] md:max-h-[56rem] md:w-[min(64rem,calc(100vw-2.5rem))] md:rounded-2xl md:border">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="absolute right-4 top-4 z-40"
              onClick={closeAssistant}
              aria-label="Close SABAT AI assistant"
            >
              <X data-icon="inline-start" />
            </Button>
            {ChatShell ? <ChatShell /> : <div className="flex h-full items-center justify-center text-sm text-zinc-400">Loading SABAT AI...</div>}
          </section>
        </div>
      ) : null}
    </>
  )
}

export function TalkToSabatButton(props: SabatAIAgentProps) {
  return <SabatAIAgent {...props} />
}

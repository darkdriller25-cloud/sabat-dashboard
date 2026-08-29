"use client"

import type React from "react"

import { useState, useRef, useCallback, type KeyboardEvent, useEffect } from "react"
import { Square, Brain, Paperclip, X, Send, Mic, MicOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu"
import Image from "next/image"
import { AnimatedOrb } from "./animated-orb"

// Matches Persian/Arabic script ranges so we can switch the textarea to the
// Peyda font and right-to-left rendering only when the user is actually typing Persian.
const PERSIAN_SCRIPT_REGEX = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/
const containsPersian = (text: string) => PERSIAN_SCRIPT_REGEX.test(text)

export type AIModel = "qwen/qwen3-coder-plus" | "qwen/qwen3.5-omni-plus"

export const AI_MODELS: { id: AIModel; name: string; icon: string }[] = [
  { id: "qwen/qwen3-coder-plus", name: "Qwen3 Coder Plus", icon: "/images/qwen.svg" },
  { id: "qwen/qwen3.5-omni-plus", name: "Qwen Omni Voice", icon: "/images/qwen.svg" },
]

interface ComposerProps {
  onSend: (content: string, imageData?: string) => void
  onStop: () => void
  isStreaming: boolean
  disabled?: boolean
  selectedModel: AIModel
  onModelChange: (model: AIModel) => void
  voiceMode: boolean
  isListening: boolean
  voiceSupported: boolean
  onToggleVoice: () => void
  voiceError?: string | null
}

export function Composer({ onSend, onStop, isStreaming, disabled, selectedModel, onModelChange, voiceMode, isListening, voiceSupported, onToggleVoice, voiceError }: ComposerProps) {
  const [value, setValue] = useState("")
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [showImageBounce, setShowImageBounce] = useState(false)
  const [hasAnimated, setHasAnimated] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)


  useEffect(() => {
    // Trigger intro animation after mount
    setHasAnimated(true)
  }, [])

  const playClickSound = useCallback(() => {
    const audio = new Audio("https://hebbkx1anhila5yf.public.blob.vercel-storage.com/click-FM4Xaa1FJj237591TiZw4yL1fIxdOw.mp3")
    audio.volume = 0.5
    audio.play().catch(() => {})
  }, [])


  const handleInput = useCallback(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = "auto"
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`
    }
  }, [])

  const handleSend = useCallback(() => {
    if ((!value.trim() && !uploadedImage) || isStreaming || disabled) return
    playClickSound()

    onSend(value || "Describe this image", uploadedImage || undefined)
    setValue("")
    setUploadedImage(null)
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
    }
  }, [value, uploadedImage, isStreaming, disabled, onSend, playClickSound])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      playClickSound()

      const file = e.target.files?.[0]
      if (file && file.type.startsWith("image/")) {
        const reader = new FileReader()
        reader.onload = (event) => {
          setUploadedImage(event.target?.result as string)
          setShowImageBounce(true)
          setTimeout(() => setShowImageBounce(false), 400)
        }
        reader.readAsDataURL(file)
      }
      e.target.value = ""
    },
    [playClickSound],
  )

  const removeImage = useCallback(() => {
    setUploadedImage(null)
  }, [])

  const currentModel = AI_MODELS.find((m) => m.id === selectedModel) || AI_MODELS[0]
  const isPersian = containsPersian(value)
  return (
    <div className={cn("absolute inset-x-0 bottom-4 z-10 px-4 pointer-events-none", hasAnimated && "composer-intro")}>
      <div className="composer-frame relative mx-auto w-full max-w-3xl pointer-events-auto">
        <div
          className={cn(
            "composer-surface flex flex-col gap-3 p-4 bg-zinc-900 border-zinc-800 transition-all duration-300 border overflow-hidden relative rounded-3xl",
            "focus-within:border-[#1E40AF] focus-within:ring-2 focus-within:ring-[#1E40AF]/40 composer-interactive",
          )}
          style={{
            boxShadow:
              "rgba(14, 63, 126, 0.06) 0px 0px 0px 1px, rgba(42, 51, 69, 0.06) 0px 1px 1px -0.5px, rgba(42, 51, 70, 0.06) 0px 3px 3px -1.5px, rgba(42, 51, 70, 0.06) 0px 6px 6px -3px, rgba(14, 63, 126, 0.06) 0px 12px 12px -6px, rgba(14, 63, 126, 0.06) 0px 24px 24px -12px",
          }}
        >
          <div className="flex gap-2 items-center">
            {uploadedImage && (
              <div className={cn("relative shrink-0", showImageBounce && "image-bounce")}>
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-zinc-700">
                  <Image
                    src={uploadedImage || "/placeholder.svg"}
                    alt="Uploaded image"
                    width={48}
                    height={48}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={removeImage}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-stone-800 hover:bg-stone-900 text-white rounded-full flex items-center justify-center transition-colors"
                  aria-label="Remove image"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                handleInput()
              }}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Type a message... (Shift+Enter for new line)"
              disabled={isStreaming || disabled}
              rows={1}
              dir="auto"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              // Disables Edge/Chromium's inline text-prediction stepper (the stray up/down
              // arrow widget) from rendering inside the textarea.
              // @ts-expect-error - not yet in the TS DOM types
              writingsuggestions="false"
              data-ms-editor="false"
              data-lpignore="true"
              data-1p-ignore="true"
              className={cn(
                "flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500",
                "focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed",
                "max-h-[56px] overflow-y-auto no-native-decorations",
                // Persian input gets the uploaded Peyda font and a taller line-height for
                // comfortable reading of Persian script.
                isPersian ? "font-persian leading-7" : "font-sans",
              )}
              aria-label="Message input"
            />

            {isStreaming ? (
              <button
                onClick={() => {
                  playClickSound()
                  onStop()
                }}
                className="relative h-9 w-9 shrink-0 transition-all rounded-full flex items-center justify-center cursor-pointer hover:scale-105"
                aria-label="Stop generating"
              >
                <AnimatedOrb size={36} variant="red" />
                <Square
                  className="w-4 h-4 absolute drop-shadow-md text-red-700"
                  fill="currentColor"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={(!value.trim() && !uploadedImage) || disabled}
                className={cn(
                  "relative h-9 w-9 shrink-0 transition-all rounded-full flex items-center justify-center",
                  (!value.trim() && !uploadedImage) || disabled
                    ? "opacity-50 cursor-not-allowed"
                    : "cursor-pointer hover:scale-105",
                )}
                aria-label="Send message"
              >
                <span className="absolute inset-0 rounded-full bg-[#1E40AF] shadow-[0_0_20px_rgba(30,64,175,0.45)] transition-colors group-disabled:bg-zinc-700" />
                <Send className="relative z-10 h-4 w-4 text-white" aria-hidden="true" />
              </button>
            )}
          </div>

          {voiceError && <p role="status" className="px-2 text-xs text-amber-400">{voiceError}</p>}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              aria-label="Upload image"
            />

            <Button
              onClick={() => {
                playClickSound()
                fileInputRef.current?.click()
              }}
              disabled={isStreaming || disabled}
              size="icon"
              className="h-9 w-9 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-full"
              aria-label="Attach image"
            >
              <Paperclip className="w-4 h-4" />
            </Button>

            <Button
              onClick={onToggleVoice}
              disabled={isStreaming || disabled}
              size="icon"
              className={cn("relative h-9 w-9 shrink-0 rounded-full", voiceMode ? "bg-[#1E40AF] text-white hover:bg-[#1E40AF]/90" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700")}
              data-voice-active={voiceMode}
              aria-label={!voiceSupported ? "Voice mode is not supported in this browser" : voiceMode ? "Turn off voice mode" : "Turn on voice mode"}
              title={!voiceSupported ? "Voice mode is not supported in this browser" : voiceMode ? "Voice mode on" : "Voice mode off"}
            >
              {voiceMode && <span aria-hidden="true" className={cn("absolute -inset-1 rounded-full border-2", isListening ? "animate-ping border-sky-400/80" : "border-blue-400/40")} />}
              {isListening ? <MicOff className="relative z-10 w-4 h-4" /> : <Mic className="relative z-10 w-4 h-4" />}
              <span className="sr-only">{isListening ? "Microphone is listening" : voiceMode ? "Voice mode is active" : "Voice mode is off"}</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger className="bg-zinc-800" asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={isStreaming || disabled}
                  className="h-9 w-9 shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-full"
                  aria-label="Select AI model"
                  onClick={playClickSound}
                >
                  <Brain className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuPortal>
                <DropdownMenuContent
                  align="start"
                  side="top"
                  sideOffset={8}
                  className="w-40 px-2 py-2 rounded-2xl z-[9999]"
                >
                  {AI_MODELS.map((model) => (
                    <DropdownMenuItem
                      key={model.id}
                      onClick={() => {
                        playClickSound()
                        onModelChange(model.id)
                      }}
                      className={cn(
                        "flex items-center cursor-pointer gap-3 rounded-lg",
                        selectedModel === model.id && "bg-[#1E40AF]/20",
                      )}
                    >
                      <Image
                        src={model.icon || "/placeholder.svg"}
                        alt={model.name}
                        width={20}
                        height={20}
                        className="rounded-sm object-contain w-4 h-4"
                      />
                      <span className="text-sm">{model.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenu>

            <span className="text-xs text-zinc-500">{currentModel.name}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

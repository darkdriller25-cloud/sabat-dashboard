"use client"

import { useState } from "react"
import Strands from "./strands"

// Converts an HSL color to a hex string.
function hslToHex(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

// Picks a fresh, fully random 5-color palette each time "thinking" starts, so
// every prompt gets a different color scheme instead of always the same blue/violet/pink family.
function randomPalette() {
  const baseHue = Math.random() * 360
  return Array.from({ length: 5 }, (_, i) => {
    const hue = (baseHue + i * (360 / 5) + (Math.random() * 24 - 12)) % 360
    const saturation = 0.7 + Math.random() * 0.3
    const lightness = 0.55 + Math.random() * 0.25
    return hslToHex(hue, saturation, lightness)
  })
}

export function TypingIndicator() {
  const [palette] = useState(randomPalette)

  return (
    <div
      className="flex w-full flex-col items-center justify-center gap-2 py-8 animate-in fade-in zoom-in-95 duration-500"
      role="status"
      aria-label="Sabat is thinking"
    >
      <div className="relative flex h-28 w-28 items-center justify-center">
        <div className="absolute inset-2 rounded-full bg-[#1E40AF]/20 blur-2xl animate-pulse" />
        <Strands
          className="relative h-28 w-28"
          colors={palette}
          count={3}
          speed={0.7}
          amplitude={1}
          waviness={1.9}
          thickness={0.7}
          glow={1.8}
          taper={2.6}
          spread={1}
          intensity={0.5}
          saturation={2}
          scale={1.6}
          glass
          refraction={1.6}
          dispersion={1.3}
          glassSize={1}
          animateColors
        />
      </div>

      <p className="text-sm font-medium text-zinc-300">Sabat is thinking<span className="thinking-ellipsis" aria-hidden="true">...</span></p>

      {/* Typing dots */}
      <div
        className="flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-2"
        style={{
          boxShadow:
            "rgba(14, 63, 126, 0.04) 0px 0px 0px 1px, rgba(42, 51, 69, 0.04) 0px 1px 1px -0.5px, rgba(42, 51, 70, 0.04) 0px 3px 3px -1.5px, rgba(42, 51, 70, 0.04) 0px 6px 6px -3px, rgba(14, 63, 126, 0.04) 0px 12px 12px -6px, rgba(14, 63, 126, 0.04) 0px 24px 24px -12px",
        }}
      >
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-blue-300 animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 rounded-full bg-blue-300 animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 rounded-full bg-blue-300 animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  )
}

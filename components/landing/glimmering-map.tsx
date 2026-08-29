"use client"

import { useEffect, useId, useRef, useState } from "react"

export interface GlimmeringMapProps {
  theme?: "light" | "dark" | "auto"
  showThemeToggle?: boolean
  accentColor?: string
  size?: number
  lightSrc?: string
  darkSrc?: string
  minDuration?: number
  maxDuration?: number
  maxDelay?: number
  maxAnimatedNodes?: number
  animate?: boolean
  className?: string
}

export function GlimmeringMap({
  theme = "auto",
  showThemeToggle = false,
  accentColor = "#1E40AF",
  size = 800,
  lightSrc = "/map.svg",
  darkSrc = "/map-dark.svg",
  minDuration = 0.5,
  maxDuration = 2,
  maxDelay = 1,
  maxAnimatedNodes = 24,
  animate = true,
  className,
}: GlimmeringMapProps) {
  const [svgContent, setSvgContent] = useState("")
  const [isDark, setIsDark] = useState(() => {
    if (theme === "dark") return true
    if (theme === "light") return false
    return typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  })
  const containerRef = useRef<HTMLDivElement>(null)
  const uid = useId().replace(/[:]/g, "")

  useEffect(() => {
    if (theme === "light" || theme === "dark") {
      setIsDark(theme === "dark")
      return
    }

    const savedTheme = typeof window !== "undefined" ? localStorage.getItem("theme") : null
    const systemPrefersDark =
      typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
    const documentIsDark =
      typeof document !== "undefined" && document.documentElement.classList.contains("dark")

    setIsDark(documentIsDark || savedTheme === "dark" || (!savedTheme && systemPrefersDark))
  }, [theme])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch(isDark ? darkSrc : lightSrc)
        if (!response.ok) {
          if (!cancelled) setSvgContent("")
          return
        }

        const svgText = await response.text()
        if (!svgText.includes("<svg")) {
          if (!cancelled) setSvgContent("")
          return
        }

        const animationName = `glimmer-${uid}`
        const recolored = svgText
          .replace("<svg", `<svg class="glimmer-svg-${uid}"`)
          .replaceAll(/#45DEC4/gi, accentColor)
          .replaceAll(/#0C9784/gi, accentColor)

        const svgDocument = new DOMParser().parseFromString(recolored, "image/svg+xml")
        const svgElement = svgDocument.documentElement
        const allNodes = Array.from(svgElement.querySelectorAll("rect"))
        const accentFills = new Set([accentColor.toLowerCase(), "#45dec4", "#0c9784"])
        const blueNodes = allNodes.filter((node) => {
          const fill = node.getAttribute("fill")?.toLowerCase()
          return fill ? accentFills.has(fill) : false
        })
        const animatedNodeCount = Math.min(
          blueNodes.length,
          Math.max(0, Math.floor(maxAnimatedNodes)),
        )
        const animatedNodes = Array.from({ length: animatedNodeCount }, (_, index) => {
          const nodeIndex = animatedNodeCount === 1
            ? 0
            : Math.round((index * (blueNodes.length - 1)) / (animatedNodeCount - 1))
          return blueNodes[nodeIndex]
        })

        animatedNodes.forEach((node, index) => {
          const duration = minDuration + ((index * 7) % 11) / 10 * (maxDuration - minDuration)
          const delay = ((index * 13) % 17) / 17 * maxDelay
          node.classList.add(`glimmer-node-${uid}`)
          if (animate) {
            node.style.animation = `${animationName} ${duration}s ease-in-out ${delay}s infinite alternate`
            node.style.filter = `drop-shadow(0 0 2px ${accentColor})`
          }
        })

        const animationStyle = svgDocument.createElementNS("http://www.w3.org/2000/svg", "style")
        animationStyle.textContent = `
          @keyframes ${animationName} {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.08; }
          }
        `
        svgElement.insertBefore(animationStyle, svgElement.firstChild)

        const optimizedSvg = new XMLSerializer().serializeToString(svgElement)
        if (!cancelled) {
          setSvgContent(optimizedSvg)
        }
      } catch {
        if (!cancelled) setSvgContent("")
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [isDark, accentColor, lightSrc, darkSrc, maxAnimatedNodes, minDuration, maxDuration, maxDelay, animate, uid])

  useEffect(() => {
    if (!animate || !svgContent || !containerRef.current) return

    const animationName = `glimmer-${uid}`

    const style = document.createElement("style")
    style.textContent = `
      @keyframes ${animationName} {
        0% { opacity: 1; }
        20% { opacity: 0.7; }
        50% { opacity: 1; }
        80% { opacity: 0.6; }
        100% { opacity: 0.2; }
      }

      .glimmer-node-${uid} { animation-fill-mode: both; }
    `
    document.head.appendChild(style)

    return () => {
      style.remove()
    }
  }, [animate, svgContent, uid])

  const boxStyle: React.CSSProperties = {
    width: size,
    height: size,
    maxWidth: size,
    maxHeight: size,
  }

  return (
    <div
      className={className}
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
      }}
    >
      {showThemeToggle && theme === "auto" && (
        <button
          type="button"
          onClick={() => {
            const next = !isDark
            setIsDark(next)
            if (typeof document !== "undefined") {
              document.documentElement.classList.toggle("dark", next)
            }
            if (typeof window !== "undefined") {
              localStorage.setItem("theme", next ? "dark" : "light")
            }
          }}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            padding: 8,
            borderRadius: 8,
            border: `1px solid ${isDark ? "#4b5563" : "#d1d5db"}`,
            background: isDark ? "#1f2937" : "#ffffff",
            color: isDark ? "#f3f4f6" : "#111827",
            cursor: "pointer",
            lineHeight: 0,
          }}
        >
          {isDark ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M8.75 14.75H7.25V13H8.75V14.75ZM4.99512 12.0654L3.75781 13.3037L2.69629 12.2422L3.93457 11.0049L4.99512 12.0654ZM13.3037 12.2422L12.2422 13.3037L11.0049 12.0654L12.0654 11.0049L13.3037 12.2422ZM8 4.5C9.933 4.5 11.5 6.067 11.5 8C11.5 9.933 9.933 11.5 8 11.5C6.067 11.5 4.5 9.933 4.5 8C4.5 6.067 6.067 4.5 8 4.5ZM8 6C6.89543 6 6 6.89543 6 8C6 9.10457 6.89543 10 8 10C9.10457 10 10 9.10457 10 8C10 6.89543 9.10457 6 8 6ZM3 8.75H1.25V7.25H3V8.75ZM14.75 8.75H13V7.25H14.75V8.75ZM4.99512 3.93457L3.93457 4.99512L2.69629 3.75781L3.75781 2.69629L4.99512 3.93457ZM13.3037 3.75781L12.0654 4.99512L11.0049 3.93457L12.2422 2.69629L13.3037 3.75781ZM8.75 3H7.25V1.25H8.75V3Z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M7.00293 3.55371C6.83979 4.00447 6.75005 4.49131 6.75 5C6.75026 7.34699 8.65295 9.25 11 9.25C11.5084 9.25 11.9951 9.16034 12.4463 8.99707L13.4062 9.95703C12.6058 12.1673 10.4896 13.75 8 13.75C4.82452 13.75 2.25026 11.1754 2.25 8C2.25023 5.51079 3.83242 3.39313 6.04297 2.59277L7.00293 3.55371ZM5.25488 4.75781C4.33483 5.53763 3.75014 6.70065 3.75 8C3.75026 10.347 5.65295 12.25 8 12.25C9.29935 12.25 10.4607 11.6643 11.2402 10.7441C11.1606 10.7474 11.0805 10.75 11 10.75C7.82452 10.75 5.25026 8.17542 5.25 5C5.25001 4.91907 5.25154 4.83796 5.25488 4.75781ZM12.5 3.5H13.75V5H12.5V6.25H11V5H9.75V3.5H11V2.25H12.5V3.5Z" fill="currentColor" />
            </svg>
          )}
        </button>
      )}

      <div
        ref={containerRef}
        aria-hidden="true"
        style={{
          ...boxStyle,
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: svgContent ? 1 : 0,
          filter: svgContent ? "blur(0)" : "blur(18px)",
          transform: svgContent ? "scale(1)" : "scale(1.025)",
          transition: "opacity 900ms ease, filter 1200ms ease, transform 1200ms ease",
        }}
      >
        {svgContent ? <div dangerouslySetInnerHTML={{ __html: svgContent }} /> : null}
      </div>
    </div>
  )
}

export default GlimmeringMap

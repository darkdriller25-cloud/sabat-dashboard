"use client"

import { useState, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'

const BUSINESSES = [
  { id: 'travel', title: 'SABAT | TRAVEL', img: '/logos/travel.svg', href: '/travel' },
  { id: 'health', title: 'SABAT | HEALTH', img: '/logos/health.svg', href: '/health' },
  { id: 'business', title: 'SABAT | BUSINESS', img: '/logos/business.svg', href: '/business' },
]

export default function BusinessHub() {
  const [index, setIndex] = useState(0)
  const startX = useRef<number | null>(null)

  function clamp(i: number) {
    if (i < 0) return 0
    if (i >= BUSINESSES.length) return BUSINESSES.length - 1
    return i
  }

  function onPointerDown(e: React.PointerEvent) {
    startX.current = e.clientX
  }

  function onPointerUp(e: React.PointerEvent) {
    if (startX.current == null) return
    const dx = e.clientX - startX.current
    startX.current = null
    if (dx < -40) setIndex((i) => clamp(i + 1))
    if (dx > 40) setIndex((i) => clamp(i - 1))
  }

  function select(i: number) {
    setIndex(clamp(i))
  }

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
      <div
        className="w-full max-w-6xl overflow-visible py-12"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {/* glowing arch/backdrop */}
        <div className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 w-[70vw] max-w-[860px] h-[420px] rounded-[40%] bg-gradient-to-t from-[#05202f]/60 via-transparent to-transparent blur-3xl opacity-60" />

        <div className="relative flex items-center justify-center h-[360px]">
          {BUSINESSES.map((b, i) => {
            const offset = i - index
            const selected = offset === 0
            const x = offset * 260
            const scale = selected ? 1.5 : 0.78
            const blur = selected ? 'blur(0px)' : 'blur(6px)'
            const opacity = selected ? 1 : 0.45
            const z = selected ? 40 : 5

            return (
              <motion.div
                key={b.id}
                initial={false}
                animate={{ x, scale, filter: blur, opacity, zIndex: z }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ touchAction: 'pan-y' }}
                onClick={() => select(i)}
              >
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 4 + i, ease: 'easeInOut' }}
                  className={`pointer-events-auto flex h-[260px] w-[260px] items-center justify-center rounded-full bg-transparent`}
                >
                  <div className={`relative flex items-center justify-center rounded-full`}>
                    {/* glow */}
                    <div className={`absolute inset-0 rounded-full ${selected ? 'bg-cyan-500/12 shadow-[0_30px_80px_rgba(45,212,255,0.08)]' : ''}`} />
                    <img src={b.img} alt={b.title} className={`relative h-56 w-auto object-contain drop-shadow-xl`} />
                  </div>
                  {/* selected label + button */}
                  {selected && (
                    <AnimatePresence>
                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.28 }}
                        className="absolute bottom-[-56px] flex w-full flex-col items-center gap-2 text-center"
                      >
                        <h3 className="text-lg font-semibold text-white">{b.title}</h3>
                        <p className="text-sm text-slate-200">Enter the {b.title.split('|')[1].trim()} site</p>
                        <div className="mt-2">
                          <Link href={b.href} className="inline-flex items-center rounded-full bg-cyan-500 px-6 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400">
                            Enter
                          </Link>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  )}
                </motion.div>
              </motion.div>
            )
          })}
        </div>

        {/* pagination dots */}
        <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-3">
          {BUSINESSES.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`h-2 w-8 rounded-full ${i === index ? 'bg-cyan-500' : 'bg-white/10'}`}
              aria-label={`Go to ${i}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

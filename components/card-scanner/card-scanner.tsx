"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

const codeChars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789(){}[]<>;:,._-+=!@#$%^&*|\\/\"'`~?"

export function CardScanner({ compact = false }: { compact?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const particleCanvasRef = useRef<HTMLCanvasElement>(null)
  const scannerCanvasRef = useRef<HTMLCanvasElement>(null)
  const cardStreamRef = useRef<HTMLDivElement>(null)
  const cardLineRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!cardLineRef.current || !particleCanvasRef.current || !scannerCanvasRef.current) return

    // CardStreamController
    class CardStreamController {
      container: HTMLElement
      cardLine: HTMLElement
      position: number
      velocity: number
      direction: number
      isAnimating: boolean
      isDragging: boolean
      lastTime: number
      lastMouseX: number
      mouseVelocity: number
      friction: number
      minVelocity: number
      containerWidth: number
      cardLineWidth: number

      constructor(container: HTMLElement, cardLine: HTMLElement) {
        this.container = container
        this.cardLine = cardLine
        this.position = 0
        this.velocity = 120
        this.direction = -1
        this.isAnimating = true
        this.isDragging = false
        this.lastTime = 0
        this.lastMouseX = 0
        this.mouseVelocity = 0
        this.friction = 0.95
        this.minVelocity = 30
        this.containerWidth = 0
        this.cardLineWidth = 0

        this.init()
      }

      init() {
        this.populateCardLine()
        this.calculateDimensions()
        this.setupEventListeners()
        this.updateCardPosition()
        this.animate()
        this.startPeriodicUpdates()
      }

      calculateDimensions() {
        this.containerWidth = this.container.offsetWidth
        const cardWidth = 400
        const cardGap = 60
        const cardCount = Math.floor(this.cardLine.children.length / 2)
        this.cardLineWidth = (cardWidth + cardGap) * cardCount
      }

      setupEventListeners() {
        this.cardLine.addEventListener("mousedown", (e) => this.startDrag(e))
        document.addEventListener("mousemove", (e) => this.onDrag(e))
        document.addEventListener("mouseup", () => this.endDrag())

        this.cardLine.addEventListener("touchstart", (e) => this.startDrag(e.touches[0]), { passive: false })
        document.addEventListener("touchmove", (e) => this.onDrag(e.touches[0]), { passive: false })
        document.addEventListener("touchend", () => this.endDrag())

        this.cardLine.addEventListener("wheel", (e) => this.onWheel(e))
        this.cardLine.addEventListener("selectstart", (e) => e.preventDefault())
        this.cardLine.addEventListener("dragstart", (e) => e.preventDefault())

        window.addEventListener("resize", () => this.calculateDimensions())
      }

      startDrag(e: MouseEvent | Touch) {
        e.preventDefault()
        this.isDragging = true
        this.isAnimating = false
        this.lastMouseX = e.clientX
        this.mouseVelocity = 0

        const transform = window.getComputedStyle(this.cardLine).transform
        if (transform !== "none") {
          const matrix = new DOMMatrix(transform)
          this.position = matrix.m41
        }

        this.cardLine.style.animation = "none"
        this.cardLine.classList.add("dragging")
        document.body.style.userSelect = "none"
        document.body.style.cursor = "grabbing"
      }

      onDrag(e: MouseEvent | Touch) {
        if (!this.isDragging) return
        e.preventDefault()

        const deltaX = e.clientX - this.lastMouseX
        this.position += deltaX
        this.mouseVelocity = deltaX * 60
        this.lastMouseX = e.clientX

        this.cardLine.style.transform = `translateX(${this.position}px)`
        this.updateCardClipping()
      }

      endDrag() {
        if (!this.isDragging) return

        this.isDragging = false
        this.cardLine.classList.remove("dragging")

        if (Math.abs(this.mouseVelocity) > this.minVelocity) {
          this.velocity = Math.abs(this.mouseVelocity)
          this.direction = this.mouseVelocity > 0 ? 1 : -1
        } else {
          this.velocity = 120
        }

        this.isAnimating = true

        document.body.style.userSelect = ""
        document.body.style.cursor = ""
      }

      animate() {
        const currentTime = performance.now()
        const deltaTime = (currentTime - this.lastTime) / 1000
        this.lastTime = currentTime

        if (this.isAnimating && !this.isDragging) {
          if (this.velocity > this.minVelocity) {
            this.velocity *= this.friction
          } else {
            this.velocity = Math.max(this.minVelocity, this.velocity)
          }

          this.position += this.velocity * this.direction * deltaTime
          this.updateCardPosition()
        }

        requestAnimationFrame(() => this.animate())
      }

      updateCardPosition() {
        const containerWidth = this.containerWidth
        const cardLineWidth = this.cardLineWidth

        if (this.position < -cardLineWidth) {
          this.position += cardLineWidth
        } else if (this.position > 0) {
          this.position -= cardLineWidth
        }

        this.cardLine.style.transform = `translateX(${this.position}px)`
        this.updateCardClipping()
      }

      onWheel(e: WheelEvent) {
        e.preventDefault()
        const scrollSpeed = 20
        const delta = e.deltaY > 0 ? scrollSpeed : -scrollSpeed
        this.position += delta
        this.updateCardPosition()
        this.updateCardClipping()
      }

      generateCode(width: number, height: number): string {
        const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
        const pick = (arr: string[]) => arr[randInt(0, arr.length - 1)]

        const destinations = ["TEHRAN", "DUBAI", "LONDON", "ISTANBUL", "DOHA", "TOKYO", "PARIS"]
        const services = ["HOTEL", "FLIGHT", "RAIL", "TRANSFER", "HOSPITALITY"]
        const insights = ["COST_CONTROL", "TRAVEL_PATTERN", "SUPPLIER_SCORE", "ROUTE_SIGNAL", "POLICY_MATCH"]
        const header = [
          "// SABAT TRAVEL INTELLIGENCE / LIVE STREAM",
          "/* connecting every business journey */",
          "const SABAT = { mode: 'intelligence', status: 'active' };",
          "const BUSINESS_TRAVEL = 'connected';",
          "const INSIGHT_LAYER = 'online';",
        ]

        const helpers = [
          "function connectJourney(traveler, destination) { return SABAT.network(traveler, destination); }",
          "function readTravelSignal(route) { return INSIGHT_LAYER.analyze(route); }",
          "const optimize = (journey) => SABAT.improve(journey);",
          "function coordinate(service) { return BUSINESS_TRAVEL.support(service); }",
        ]

        const intelligenceBlock = (idx: number) => [
          `class JourneySignal${idx} {`,
          "  constructor(destination, service, traveler) {",
          "    this.destination = destination; this.service = service;",
          "    this.traveler = traveler; this.status = 'tracked';",
          "  }",
          "  understand() { return SABAT.insight(this.destination); }",
          "}",
        ]

        const operationsBlock = [
          "const operations = {",
          "  network: 'global',",
          "  visibility: 'real-time',",
          "  coordination: 'dedicated',",
          "  decision: 'data-informed',",
          "};",
          "function improveJourney(route) {",
          "  return optimize(readTravelSignal(route));",
          "}",
        ]

        const misc = [
          "const journey = { traveler: 'executive', purpose: 'business', visibility: true };",
          "const network = { hotels: 900, destinations: 'nationwide', access: 'global' };",
          "const insight = { pattern: 'identified', cost: 'optimized', action: 'ready' };",
          "SABAT.on('journey', (signal) => coordinate(signal.service));",
          "// from travel activity to better business decisions",
        ]

        const library: string[] = []
        header.forEach((l) => library.push(l))
        helpers.forEach((l) => library.push(l))
        for (let b = 0; b < 3; b++) intelligenceBlock(b).forEach((l) => library.push(l))
        operationsBlock.forEach((l) => library.push(l))
        misc.forEach((l) => library.push(l))

        for (let i = 0; i < 40; i++) {
          const n1 = randInt(1, 9)
          const n2 = randInt(10, 99)
          library.push(`const route${i} = { destination: '${pick(destinations)}', service: '${pick(services)}', score: ${n1 * n2} };`)
        }
        for (let i = 0; i < 20; i++) {
          library.push(`if (journey.signal > ${1 + (i % 3)}) { insight.${pick(insights).toLowerCase()} = 'actionable'; }`)
        }

        let flow = library.join(" ")
        flow = flow.replace(/\s+/g, " ").trim()
        const totalChars = width * height
        while (flow.length < totalChars + width) {
          const extra = pick(library).replace(/\s+/g, " ").trim()
          flow += " " + extra
        }

        let out = ""
        let offset = 0
        for (let row = 0; row < height; row++) {
          let line = flow.slice(offset, offset + width)
          if (line.length < width) line = line + " ".repeat(width - line.length)
          out += line + (row < height - 1 ? "\n" : "")
          offset += width
        }
        return out
      }

      calculateCodeDimensions(cardWidth: number, cardHeight: number) {
        const fontSize = 11
        const lineHeight = 13
        const charWidth = 6
        const width = Math.floor(cardWidth / charWidth)
        const height = Math.floor(cardHeight / lineHeight)
        return { width, height, fontSize, lineHeight }
      }

      createCardWrapper(index: number): HTMLDivElement {
        const wrapper = document.createElement("div")
        wrapper.className = "card-wrapper"

        const normalCard = document.createElement("div")
        normalCard.className = "card card-normal"

        const people = ["AMINA BELLO", "NOAH WILLIAMS", "LINA OKAFOR", "MAYA CARTER", "DAVID ADEYEMI", "SOFIA MARTINS"]
        const properties = ["THE MERIDIAN HOUSE", "AZURE PALM HOTEL", "NORTHSTAR SUITES", "THE LANTERN RESIDENCE", "ORCHID GRAND"]
        const routes = [["LAG", "DXB"], ["ABV", "LHR"], ["LOS", "CDG"], ["ACC", "JFK"], ["NBO", "DOH"]]
        const themes = ["card-travel", "card-hotel", "card-flight"]
        const type = ["travel", "hotel", "flight"][index % 3]
        const person = people[index % people.length]
        const property = properties[(index * 2) % properties.length]
        const route = routes[index % routes.length]
        const variant = { type, theme: themes[index % themes.length], title: type === "travel" ? "SABAT TRAVEL CARD" : type === "hotel" ? "HOTEL RESERVATION" : "AIRPLANE TICKET", number: type === "travel" ? `5427 ${1180 + index} ${9044 + index} ${6281 + index}` : type === "hotel" ? `STAY  ·  SB-${48291 + index * 137}` : `SB  ·  ${["7K4P2M", "Q9L6TR", "2H8NVP", "M4X7DA"][index % 4]}`, name: person, detail: type === "hotel" ? `${18 + index} — ${21 + index} SEP 2026` : type === "flight" ? `${route[0]} → ${route[1]}` : `VALID THRU ${String(9 + (index % 3)).padStart(2, "0")}/29`, code: type === "travel" ? ["WORLD ELITE", "SIGNATURE", "PLATINUM"][index % 3] : type === "hotel" ? ["CONFIRMED", "PAID IN FULL", "VIP GUEST"][index % 3] : "BOARDING PASS", property, route } as const
        normalCard.classList.add(variant.theme)

        const logoBox = document.createElement("div")
        logoBox.className = "sabat-logo-box"
        const cardImage = document.createElement("img")
        cardImage.className = "card-image"
        cardImage.src = "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vaslX100-J8WdlazPMxvUFa6ERvswtpVStDZjKr.png"
        cardImage.alt = "Sabat Travel logo"
        logoBox.appendChild(cardImage)

        const cardCopy = document.createElement("div")
        cardCopy.className = `card-copy card-copy-${variant.type}`
        if (variant.type === "travel") {
          cardCopy.innerHTML = `<div class="card-topline"><span>${variant.title}</span><span class="card-code">${variant.code}</span></div><div class="card-chip"><i></i><i></i><i></i><i></i></div><div class="card-number">${variant.number}</div><div class="card-bottom"><span><b>CARDHOLDER</b>${variant.name}</span><span><b>${variant.detail}</b>${variant.code}</span></div>`
        } else if (variant.type === "hotel") {
          cardCopy.innerHTML = `<div class="card-topline"><span>${variant.title}</span><span class="card-code">${variant.code}</span></div><div class="document-rule"></div><div class="booking-grid"><span><b>GUEST</b>${variant.name}</span><span><b>PROPERTY</b>${variant.property}</span><span><b>CHECK IN</b>${variant.detail.split(" — ")[0]}</span><span><b>CHECK OUT</b>${variant.detail.split(" — ")[1]}</span></div><div class="booking-footer"><span>${variant.number}</span><span>ROOM 1408  ·  KING</span></div>`
        } else {
          cardCopy.innerHTML = `<div class="card-topline"><span>${variant.title}</span><span class="card-code">${variant.code}</span></div><div class="flight-route"><strong>${variant.route[0]}</strong><span>✦</span><strong>${variant.route[1]}</strong></div><div class="flight-grid"><span><b>PASSENGER</b>${variant.name}</span><span><b>DATE</b>${18 + index} SEP 2026</span><span><b>FLIGHT</b>SB ${204 + index * 17}</span><span><b>SEAT / GATE</b>${12 + index}A  /  ${String.fromCharCode(69 + (index % 3))}${7 + index}</span></div><div class="ticket-barcode">|||| ||| |||| || ||| ||||</div>`
        }

        normalCard.appendChild(logoBox)
        normalCard.appendChild(cardCopy)

        const asciiCard = document.createElement("div")
        asciiCard.className = "card card-ascii"

        const asciiContent = document.createElement("div")
        asciiContent.className = "ascii-content"

        const { width, height, fontSize, lineHeight } = this.calculateCodeDimensions(400, 250)
        asciiContent.style.fontSize = fontSize + "px"
        asciiContent.style.lineHeight = lineHeight + "px"
        asciiContent.textContent = this.generateCode(width, height)

        asciiCard.appendChild(asciiContent)
        wrapper.appendChild(normalCard)
        wrapper.appendChild(asciiCard)

        return wrapper
      }

      updateCardClipping() {
        const scannerX = window.innerWidth / 2
        const scannerWidth = 8
        const scannerLeft = scannerX - scannerWidth / 2
        const scannerRight = scannerX + scannerWidth / 2
        let anyScanningActive = false

        document.querySelectorAll(".card-wrapper").forEach((wrapper) => {
          const rect = wrapper.getBoundingClientRect()
          const cardLeft = rect.left
          const cardRight = rect.right
          const cardWidth = rect.width

          const normalCard = wrapper.querySelector(".card-normal") as HTMLElement
          const asciiCard = wrapper.querySelector(".card-ascii") as HTMLElement

          if (cardLeft < scannerRight && cardRight > scannerLeft) {
            anyScanningActive = true
            const scannerIntersectLeft = Math.max(scannerLeft - cardLeft, 0)
            const scannerIntersectRight = Math.min(scannerRight - cardLeft, cardWidth)

            const normalClipRight = (scannerIntersectLeft / cardWidth) * 100
            const asciiClipLeft = (scannerIntersectRight / cardWidth) * 100

            normalCard.style.setProperty("--clip-right", `${normalClipRight}%`)
            asciiCard.style.setProperty("--clip-left", `${asciiClipLeft}%`)

            if (!wrapper.hasAttribute("data-scanned") && scannerIntersectLeft > 0) {
              wrapper.setAttribute("data-scanned", "true")
            }
          } else {
            if (cardRight < scannerLeft) {
              normalCard.style.setProperty("--clip-right", "100%")
              asciiCard.style.setProperty("--clip-left", "100%")
            } else if (cardLeft > scannerRight) {
              normalCard.style.setProperty("--clip-right", "0%")
              asciiCard.style.setProperty("--clip-left", "0%")
            }
            wrapper.removeAttribute("data-scanned")
          }
        })

        if ((window as any).setScannerScanning) {
          ;(window as any).setScannerScanning(anyScanningActive)
        }
      }

      updateAsciiContent() {
        document.querySelectorAll(".ascii-content").forEach((content) => {
          if (Math.random() < 0.15) {
            const { width, height } = this.calculateCodeDimensions(400, 250)
            content.textContent = this.generateCode(width, height)
          }
        })
      }

      populateCardLine() {
        this.cardLine.innerHTML = ""
        const cardsCount = 30
        for (let set = 0; set < 2; set++) {
          for (let i = 0; i < cardsCount; i++) {
          const cardWrapper = this.createCardWrapper(i)
          this.cardLine.appendChild(cardWrapper)
          }
        }
      }

      startPeriodicUpdates() {
        setInterval(() => {
          this.updateAsciiContent()
        }, 200)

        const updateClipping = () => {
          this.updateCardClipping()
          requestAnimationFrame(updateClipping)
        }
        updateClipping()
      }
    }

    // ParticleSystem
    class ParticleSystem {
      scene: THREE.Scene
      camera: THREE.OrthographicCamera
      renderer: THREE.WebGLRenderer
      particles: THREE.Points | null
      particleCount: number
      canvas: HTMLCanvasElement
      velocities: Float32Array
      alphas: Float32Array

      constructor(canvas: HTMLCanvasElement) {
        this.scene = new THREE.Scene()
        this.camera = new THREE.OrthographicCamera(-window.innerWidth / 2, window.innerWidth / 2, 125, -125, 1, 1000)
        this.camera.position.z = 100
        this.renderer = new THREE.WebGLRenderer({
          canvas: canvas,
          alpha: true,
          antialias: true,
        })
        this.renderer.setSize(window.innerWidth, 250)
        this.renderer.setClearColor(0x000000, 0)
        this.particles = null
        this.particleCount = 400
        this.velocities = new Float32Array(0)
        this.alphas = new Float32Array(0)
        this.canvas = canvas

        this.createParticles()
        this.animate()

        window.addEventListener("resize", () => this.onWindowResize())
      }

      createParticles() {
        const geometry = new THREE.BufferGeometry()
        const positions = new Float32Array(this.particleCount * 3)
        const colors = new Float32Array(this.particleCount * 3)
        const sizes = new Float32Array(this.particleCount)
        const velocities = new Float32Array(this.particleCount)

        const canvas = document.createElement("canvas")
        canvas.width = 100
        canvas.height = 100
        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const half = canvas.width / 2
        const hue = 217

        const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
        gradient.addColorStop(0.025, "#fff")
        gradient.addColorStop(0.1, `hsl(${hue}, 61%, 33%)`)
        gradient.addColorStop(0.25, `hsl(${hue}, 64%, 6%)`)
        gradient.addColorStop(1, "transparent")

        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(half, half, half, 0, Math.PI * 2)
        ctx.fill()

        const texture = new THREE.CanvasTexture(canvas)

        for (let i = 0; i < this.particleCount; i++) {
          positions[i * 3] = (Math.random() - 0.5) * window.innerWidth * 2
          positions[i * 3 + 1] = (Math.random() - 0.5) * 250
          positions[i * 3 + 2] = 0

          colors[i * 3] = 1
          colors[i * 3 + 1] = 1
          colors[i * 3 + 2] = 1

          const orbitRadius = Math.random() * 200 + 100
          sizes[i] = (Math.random() * (orbitRadius - 60) + 60) / 8

          velocities[i] = Math.random() * 60 + 30
        }

        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
        geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
        geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1))

        this.velocities = velocities

        const alphas = new Float32Array(this.particleCount)
        for (let i = 0; i < this.particleCount; i++) {
          alphas[i] = (Math.random() * 8 + 2) / 10
        }
        geometry.setAttribute("alpha", new THREE.BufferAttribute(alphas, 1))
        this.alphas = alphas

        const material = new THREE.ShaderMaterial({
          uniforms: {
            pointTexture: { value: texture },
            size: { value: 15.0 },
          },
          vertexShader: `
            attribute float alpha;
            varying float vAlpha;
            varying vec3 vColor;
            uniform float size;
            
            void main() {
              vAlpha = alpha;
              vColor = color;
              vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = size;
              gl_Position = projectionMatrix * mvPosition;
            }
          `,
          fragmentShader: `
            uniform sampler2D pointTexture;
            varying float vAlpha;
            varying vec3 vColor;
            
            void main() {
              gl_FragColor = vec4(vColor, vAlpha) * texture2D(pointTexture, gl_PointCoord);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          vertexColors: true,
        })

        this.particles = new THREE.Points(geometry, material)
        this.scene.add(this.particles)
      }

      animate() {
        requestAnimationFrame(() => this.animate())

        if (this.particles) {
          const positions = this.particles.geometry.attributes.position.array as Float32Array
          const alphas = this.particles.geometry.attributes.alpha.array as Float32Array
          const time = Date.now() * 0.001

          for (let i = 0; i < this.particleCount; i++) {
            positions[i * 3] += this.velocities[i] * 0.016

            if (positions[i * 3] > window.innerWidth / 2 + 100) {
              positions[i * 3] = -window.innerWidth / 2 - 100
              positions[i * 3 + 1] = (Math.random() - 0.5) * 250
            }

            positions[i * 3 + 1] += Math.sin(time + i * 0.1) * 0.5

            const twinkle = Math.floor(Math.random() * 10)
            if (twinkle === 1 && alphas[i] > 0) {
              alphas[i] -= 0.05
            } else if (twinkle === 2 && alphas[i] < 1) {
              alphas[i] += 0.05
            }

            alphas[i] = Math.max(0, Math.min(1, alphas[i]))
          }

          this.particles.geometry.attributes.position.needsUpdate = true
          this.particles.geometry.attributes.alpha.needsUpdate = true
        }

        this.renderer.render(this.scene, this.camera)
      }

      onWindowResize() {
        this.camera.left = -window.innerWidth / 2
        this.camera.right = window.innerWidth / 2
        this.camera.updateProjectionMatrix()

        this.renderer.setSize(window.innerWidth, 250)
      }

      destroy() {
        if (this.renderer) {
          this.renderer.dispose()
        }
        if (this.particles) {
          this.scene.remove(this.particles)
          this.particles.geometry.dispose()
          ;(this.particles.material as THREE.Material).dispose()
        }
      }
    }

    // ParticleScanner
    class ParticleScanner {
      canvas: HTMLCanvasElement
      ctx: CanvasRenderingContext2D
      animationId: number | null
      w: number
      h: number
      particles: any[]
      count: number
      maxParticles: number
      intensity: number
      lightBarX: number
      lightBarWidth: number
      fadeZone: number
      scanTargetIntensity: number
      scanTargetParticles: number
      scanTargetFadeZone: number
      scanningActive: boolean
      baseIntensity: number
      baseMaxParticles: number
      baseFadeZone: number
      currentIntensity: number
      currentMaxParticles: number
      currentFadeZone: number
      transitionSpeed: number
      gradientCanvas: HTMLCanvasElement
      gradientCtx: CanvasRenderingContext2D
      currentGlowIntensity: number
      compact: boolean

      constructor(canvas: HTMLCanvasElement, compact = false) {
        this.canvas = canvas
        this.ctx = canvas.getContext("2d")!
        this.animationId = null
        this.compact = compact

        const container = canvas.parentElement
        this.w = compact ? container?.clientWidth || window.innerWidth : window.innerWidth
        this.h = compact ? container?.clientHeight || 300 : 300
        this.particles = []
        this.count = 0
        this.maxParticles = 800
        this.intensity = 0.8
        this.lightBarX = this.w / 2
        this.lightBarWidth = 3
        this.fadeZone = 60

        this.scanTargetIntensity = 1.8
        this.scanTargetParticles = 2500
        this.scanTargetFadeZone = 35

        this.scanningActive = false

        this.baseIntensity = this.intensity
        this.baseMaxParticles = this.maxParticles
        this.baseFadeZone = this.fadeZone

        this.currentIntensity = this.intensity
        this.currentMaxParticles = this.maxParticles
        this.currentFadeZone = this.fadeZone
        this.transitionSpeed = 0.05

        this.gradientCanvas = document.createElement("canvas")
        this.gradientCtx = this.gradientCanvas.getContext("2d")!
        this.currentGlowIntensity = 1

        this.setupCanvas()
        this.createGradientCache()
        this.initParticles()
        this.animate()

        window.addEventListener("resize", () => this.onResize())
      }

      setupCanvas() {
        this.canvas.width = this.w
        this.canvas.height = this.h
        this.canvas.style.width = this.w + "px"
        this.canvas.style.height = this.h + "px"
        this.ctx.clearRect(0, 0, this.w, this.h)
      }

      onResize() {
        const container = this.canvas.parentElement
        this.w = this.compact ? container?.clientWidth || window.innerWidth : window.innerWidth
        this.h = this.compact ? container?.clientHeight || 300 : 300
        this.lightBarX = this.w / 2
        this.setupCanvas()
      }

      createGradientCache() {
        this.gradientCanvas.width = 16
        this.gradientCanvas.height = 16
        const half = this.gradientCanvas.width / 2
        const gradient = this.gradientCtx.createRadialGradient(half, half, 0, half, half, half)
        gradient.addColorStop(0, "rgba(255, 255, 255, 1)")
        gradient.addColorStop(0.3, "rgba(173, 216, 230, 0.8)") // LightBlue
        gradient.addColorStop(0.7, "rgba(135, 206, 250, 0.4)") // LightSkyBlue
        gradient.addColorStop(1, "transparent")

        this.gradientCtx.fillStyle = gradient
        this.gradientCtx.beginPath()
        this.gradientCtx.arc(half, half, half, 0, Math.PI * 2)
        this.gradientCtx.fill()
      }

      random(min: number, max: number) {
        if (arguments.length < 2) {
          max = min
          min = 0
        }
        return Math.floor(Math.random() * (max - min + 1)) + min
      }

      randomFloat(min: number, max: number) {
        return Math.random() * (max - min) + min
      }

      createParticle() {
        const intensityRatio = this.intensity / this.baseIntensity
        const speedMultiplier = 1 + (intensityRatio - 1) * 1.2
        const sizeMultiplier = 1 + (intensityRatio - 1) * 0.7

        return {
          x: this.lightBarX + this.randomFloat(-this.lightBarWidth / 2, this.lightBarWidth / 2),
          y: this.randomFloat(0, this.h),
          vx: this.randomFloat(0.2, 1.0) * speedMultiplier,
          vy: this.randomFloat(-0.15, 0.15) * speedMultiplier,
          radius: this.randomFloat(0.4, 1) * sizeMultiplier,
          alpha: this.randomFloat(0.6, 1),
          decay: this.randomFloat(0.005, 0.025) * (2 - intensityRatio * 0.5),
          originalAlpha: 0,
          life: 1.0,
          time: 0,
          startX: 0,
          twinkleSpeed: this.randomFloat(0.02, 0.08) * speedMultiplier,
          twinkleAmount: this.randomFloat(0.1, 0.25),
        }
      }

      initParticles() {
        for (let i = 0; i < this.maxParticles; i++) {
          const particle = this.createParticle()
          particle.originalAlpha = particle.alpha
          particle.startX = particle.x
          this.count++
          this.particles[this.count] = particle
        }
      }

      updateParticle(particle: any) {
        particle.x += particle.vx
        particle.y += particle.vy
        particle.time++

        particle.alpha =
          particle.originalAlpha * particle.life +
          Math.sin(particle.time * particle.twinkleSpeed) * particle.twinkleAmount

        particle.life -= particle.decay

        if (particle.x > this.w + 10 || particle.life <= 0) {
          this.resetParticle(particle)
        }
      }

      resetParticle(particle: any) {
        particle.x = this.lightBarX + this.randomFloat(-this.lightBarWidth / 2, this.lightBarWidth / 2)
        particle.y = this.randomFloat(0, this.h)
        particle.vx = this.randomFloat(0.2, 1.0)
        particle.vy = this.randomFloat(-0.15, 0.15)
        particle.alpha = this.randomFloat(0.6, 1)
        particle.originalAlpha = particle.alpha
        particle.life = 1.0
        particle.time = 0
        particle.startX = particle.x
      }

      drawParticle(particle: any) {
        if (particle.life <= 0) return

        let fadeAlpha = 1

        if (particle.y < this.fadeZone) {
          fadeAlpha = particle.y / this.fadeZone
        } else if (particle.y > this.h - this.fadeZone) {
          fadeAlpha = (this.h - particle.y) / this.fadeZone
        }

        fadeAlpha = Math.max(0, Math.min(1, fadeAlpha))

        this.ctx.globalAlpha = particle.alpha * fadeAlpha
        this.ctx.drawImage(
          this.gradientCanvas,
          particle.x - particle.radius,
          particle.y - particle.radius,
          particle.radius * 2,
          particle.radius * 2,
        )
      }


      drawLightBar() {
        // --- LÓGICA DE ALTURA DINÂmica ---
        const cardHeight = 250;
        const idleHeight = cardHeight * 0.8; 
        const currentHeight = this.scanningActive ? cardHeight : idleHeight;
        const drawY = (this.h - currentHeight) / 2;
        const currentFadeZone = this.scanningActive ? 5 : this.fadeZone;
        
        const verticalGradient = this.ctx.createLinearGradient(0, drawY, 0, drawY + currentHeight);
        verticalGradient.addColorStop(0, "rgba(255, 255, 255, 0)");
        verticalGradient.addColorStop(Math.min(0.5, currentFadeZone / currentHeight), "rgba(255, 255, 255, 1)");
        verticalGradient.addColorStop(Math.max(0.5, 1 - currentFadeZone / currentHeight), "rgba(255, 255, 255, 1)");
        verticalGradient.addColorStop(1, "rgba(255, 255, 255, 0)");

        this.ctx.globalCompositeOperation = "lighter";

        const targetGlowIntensity = this.scanningActive ? 3.5 : 1;

        if (!this.currentGlowIntensity) this.currentGlowIntensity = 1;

        this.currentGlowIntensity += (targetGlowIntensity - this.currentGlowIntensity) * this.transitionSpeed;

        const glowIntensity = this.currentGlowIntensity;
        const lineWidth = this.lightBarWidth;
        const glow1Alpha = this.scanningActive ? 1.0 : 0.8;
        const glow2Alpha = this.scanningActive ? 0.8 : 0.6;
        const glow3Alpha = this.scanningActive ? 0.6 : 0.4;

        // --- Núcleo branco ---
        const coreGradient = this.ctx.createLinearGradient(
          this.lightBarX - lineWidth / 2,
          0,
          this.lightBarX + lineWidth / 2,
          0,
        );
        coreGradient.addColorStop(0, "rgba(255, 255, 255, 0)");
        coreGradient.addColorStop(0.3, `rgba(255, 255, 255, ${0.9 * glowIntensity})`);
        coreGradient.addColorStop(0.5, `rgba(255, 255, 255, ${1 * glowIntensity})`);
        coreGradient.addColorStop(0.7, `rgba(255, 255, 255, ${0.9 * glowIntensity})`);
        coreGradient.addColorStop(1, "rgba(255, 255, 255, 0)");

        this.ctx.globalAlpha = 1;
        this.ctx.fillStyle = coreGradient;

        const radius = 15;
        this.ctx.beginPath();
        (this.ctx as any).roundRect(this.lightBarX - lineWidth / 2, drawY, lineWidth, currentHeight, radius);
        this.ctx.fill();
        
        const glow1Gradient = this.ctx.createLinearGradient(
          this.lightBarX - lineWidth * 2,
          0,
          this.lightBarX + lineWidth * 2,
          0,
        );
        glow1Gradient.addColorStop(0, "rgba(135, 206, 250, 0)");
        glow1Gradient.addColorStop(0.5, `rgba(173, 216, 230, ${0.8 * glowIntensity})`); // LightBlue
        glow1Gradient.addColorStop(1, "rgba(135, 206, 250, 0)");

        this.ctx.globalAlpha = glow1Alpha;
        this.ctx.fillStyle = glow1Gradient;

        const glow1Radius = 25;
        this.ctx.beginPath();
        (this.ctx as any).roundRect(this.lightBarX - lineWidth * 2, drawY, lineWidth * 4, currentHeight, glow1Radius);
        this.ctx.fill();
        
        const glow2Gradient = this.ctx.createLinearGradient(
          this.lightBarX - lineWidth * 4,
          0,
          this.lightBarX + lineWidth * 4,
          0,
        );
        glow2Gradient.addColorStop(0, "rgba(135, 206, 250, 0)");
        glow2Gradient.addColorStop(0.5, `rgba(135, 206, 250, ${0.4 * glowIntensity})`); // LightSkyBlue
        glow2Gradient.addColorStop(1, "rgba(135, 206, 250, 0)");

        this.ctx.globalAlpha = glow2Alpha;
        this.ctx.fillStyle = glow2Gradient;

        const glow2Radius = 35;
        this.ctx.beginPath();
        (this.ctx as any).roundRect(this.lightBarX - lineWidth * 4, drawY, lineWidth * 8, currentHeight, glow2Radius);
        this.ctx.fill();

        if (this.scanningActive) {
          const glow3Gradient = this.ctx.createLinearGradient(
            this.lightBarX - lineWidth * 8,
            0,
            this.lightBarX + lineWidth * 8,
            0,
          );
          glow3Gradient.addColorStop(0, "rgba(135, 206, 250, 0)");
          glow3Gradient.addColorStop(0.5, `rgba(135, 206, 250, 0.2)`); // LightSkyBlue
          glow3Gradient.addColorStop(1, "rgba(135, 206, 250, 0)");

          this.ctx.globalAlpha = glow3Alpha;
          this.ctx.fillStyle = glow3Gradient;

          const glow3Radius = 45;
          this.ctx.beginPath();
          (this.ctx as any).roundRect(this.lightBarX - lineWidth * 8, drawY, lineWidth * 16, currentHeight, glow3Radius);
          this.ctx.fill();
        }

        this.ctx.globalCompositeOperation = "destination-in";
        this.ctx.globalAlpha = 1;
        this.ctx.fillStyle = verticalGradient;
        this.ctx.fillRect(0, drawY, this.w, currentHeight);
      }

      render() {
        const targetIntensity = this.scanningActive ? this.scanTargetIntensity : this.baseIntensity
        const targetMaxParticles = this.scanningActive ? this.scanTargetParticles : this.baseMaxParticles
        const targetFadeZone = this.scanningActive ? this.scanTargetFadeZone : this.baseFadeZone

        this.currentIntensity += (targetIntensity - this.currentIntensity) * this.transitionSpeed
        this.currentMaxParticles += (targetMaxParticles - this.currentMaxParticles) * this.transitionSpeed
        this.currentFadeZone += (targetFadeZone - this.currentFadeZone) * this.transitionSpeed

        this.intensity = this.currentIntensity
        this.maxParticles = Math.floor(this.currentMaxParticles)
        this.fadeZone = this.currentFadeZone

        this.ctx.globalCompositeOperation = "source-over"
        this.ctx.clearRect(0, 0, this.w, this.h)

        this.drawLightBar()

        this.ctx.globalCompositeOperation = "lighter"
        for (let i = 1; i <= this.count; i++) {
          if (this.particles[i]) {
            this.updateParticle(this.particles[i])
            this.drawParticle(this.particles[i])
          }
        }

        const currentIntensity = this.intensity
        const currentMaxParticles = this.maxParticles

        if (Math.random() < currentIntensity && this.count < currentMaxParticles) {
          const particle = this.createParticle()
          particle.originalAlpha = particle.alpha
          particle.startX = particle.x
          this.count++
          this.particles[this.count] = particle
        }

        const intensityRatio = this.intensity / this.baseIntensity

        if (intensityRatio > 1.1 && Math.random() < (intensityRatio - 1.0) * 1.2) {
          const particle = this.createParticle()
          particle.originalAlpha = particle.alpha
          particle.startX = particle.x
          this.count++
          this.particles[this.count] = particle
        }

        if (intensityRatio > 1.3 && Math.random() < (intensityRatio - 1.3) * 1.4) {
          const particle = this.createParticle()
          particle.originalAlpha = particle.alpha
          particle.startX = particle.x
          this.count++
          this.particles[this.count] = particle
        }

        if (intensityRatio > 1.5 && Math.random() < (intensityRatio - 1.5) * 1.8) {
          const particle = this.createParticle()
          particle.originalAlpha = particle.alpha
          particle.startX = particle.x
          this.count++
          this.particles[this.count] = particle
        }

        if (intensityRatio > 2.0 && Math.random() < (intensityRatio - 2.0) * 2.0) {
          const particle = this.createParticle()
          particle.originalAlpha = particle.alpha
          particle.startX = particle.x
          this.count++
          this.particles[this.count] = particle
        }

        if (this.count > currentMaxParticles + 200) {
          const excessCount = Math.min(15, this.count - currentMaxParticles)
          for (let i = 0; i < excessCount; i++) {
            delete this.particles[this.count - i]
          }
          this.count -= excessCount
        }
      }

      animate() {
        this.render()
        this.animationId = requestAnimationFrame(() => this.animate())
      }

      setScanningActive(active: boolean) {
        this.scanningActive = active
      }

      destroy() {
        if (this.animationId) {
          cancelAnimationFrame(this.animationId)
        }
        this.particles = []
        this.count = 0
      }
    }

    // Initialize all systems
    const cardStream = new CardStreamController(cardStreamRef.current!, cardLineRef.current!)
    const particleSystem = new ParticleSystem(particleCanvasRef.current!)
    const particleScanner = new ParticleScanner(scannerCanvasRef.current!, compact)
    ;(window as any).setScannerScanning = (active: boolean) => {
      if (particleScanner) {
        particleScanner.setScanningActive(active)
      }
    }

    // Cleanup
    return () => {
      particleSystem.destroy()
      particleScanner.destroy()
    }
  }, [])

  return (
    <>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;500;700&display=swap');

        .card-scanner-container {
          position: relative;
          width: 100vw;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #000000;
          overflow: hidden;
        }

        .card-scanner-container-compact {
          width: 100%;
          height: 100%;
          background: transparent;
        }

        .card-stream {
          position: absolute;
          width: 100vw;
          height: 180px;
          display: flex;
          align-items: center;
          overflow: visible;
        }

        .card-scanner-container-compact .card-stream {
          display: none;
        }

        .card-scanner-container-compact #particleCanvas {
          display: none;
        }

        .card-scanner-container-compact #scannerCanvas {
          display: none;
        }

        .compact-scan-mark {
          position: absolute;
          top: 5%;
          bottom: 5%;
          left: 50%;
          z-index: 8;
          width: 2px;
          transform: translateX(-50%);
          background: linear-gradient(to bottom, transparent, rgba(255, 255, 255, .98) 12%, #22d3ee 50%, rgba(255, 255, 255, .98) 88%, transparent);
          box-shadow: 0 0 8px #fff, 0 0 24px rgba(34, 211, 238, .95), 0 0 58px rgba(34, 211, 238, .6);
        }

        .compact-scan-mark::after {
          content: "";
          position: absolute;
          top: 50%;
          left: 50%;
          width: 18px;
          height: 18px;
          transform: translate(-50%, -50%);
          border: 1px solid #fff;
          border-radius: 50%;
          box-shadow: 0 0 18px #22d3ee;
        }

        .card-line {
          display: flex;
          align-items: center;
          gap: 60px;
          white-space: nowrap;
          cursor: grab;
          user-select: none;
          will-change: transform;
        }

        .card-line:active {
          cursor: grabbing;
        }

        .card-line.dragging {
          cursor: grabbing;
        }

        .card-wrapper {
          position: relative;
          width: 400px;
          height: 250px;
          flex-shrink: 0;
        }

        .card {
          position: absolute;
          top: 0;
          left: 0;
          width: 400px;
          height: 250px;
          border-radius: 15px;
          overflow: hidden;
        }

        .card-normal {
          background: #07152f;
          box-shadow: 0 18px 38px rgba(2, 9, 28, 0.46), 0 5px 12px rgba(30, 64, 175, 0.16), inset 0 0 0 1px rgba(255,255,255,0.3), inset 0 0 0 5px rgba(0,0,0,0.16);
          isolation: isolate;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 0;
          color: white;
          border: 1px solid rgba(255,255,255,0.55);
          z-index: 2;
          position: relative;
          overflow: hidden;
          clip-path: inset(0 0 0 var(--clip-right, 0%));
        }

        .card-image {
          position: static;
          display: block;
          width: 42px;
          height: 30px;
          object-fit: contain;
          object-position: center;
          border-radius: 0;
          opacity: 0.9;
          mix-blend-mode: screen;
          filter: saturate(1.12) contrast(1.08) brightness(1.05);
          z-index: 1;
          pointer-events: none;
        }

        .card-travel { background: radial-gradient(circle at 80% 12%, rgba(30,64,175,.55), transparent 30%), linear-gradient(135deg, #123b9c, #071b48 64%, #04112c); }
        .card-hotel { background: radial-gradient(circle at 100% 0%, rgba(30,64,175,.3), transparent 34%), linear-gradient(135deg, #473052, #1c172d 68%, #0b0c1c); }
        .card-flight { background: radial-gradient(circle at 0% 100%, rgba(30,64,175,.42), transparent 36%), linear-gradient(135deg, #16405a, #0d252c 62%, #071418); }
        .card-normal::after { content: ''; position: absolute; inset: 8px; border: 1px solid rgba(255,255,255,.24); border-radius: 10px; pointer-events: none; z-index: 3; }
        .card-normal::before { content: '✦'; position: absolute; top: 13px; left: 16px; color: rgba(255,255,255,.78); font-size: 12px; z-index: 4; }

  .card-copy { position: absolute; inset: 18px 22px 18px 42px; display: flex; flex-direction: column; color: #fff; z-index: 2; font-family: 'Courier New', monospace; text-shadow: 1px 1px 0 rgba(0,0,0,.72), -0.5px -0.5px 0 rgba(255,255,255,.42), 0 0 8px rgba(255,255,255,.16); }
  .card-topline { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 10px; font-weight: 700; letter-spacing: .13em; }
  .card-code { font-size: 8px; opacity: .72; white-space: nowrap; }
  .sabat-logo-box { position: absolute; inset: 0; width: 100%; height: 100%; display: grid; place-items: center; overflow: hidden; border-radius: 0; background: transparent; box-shadow: none; z-index: 1; pointer-events: none; }
  .sabat-logo-box .card-image { position: static; display: block; width: 72%; height: 72%; object-fit: contain; object-position: center; transform: translateY(-6%); opacity: .055; mix-blend-mode: screen; z-index: 1; filter: saturate(1.05) contrast(1.08); pointer-events: none; }
  .card-travel .sabat-logo-box, .card-hotel .sabat-logo-box, .card-flight .sabat-logo-box { inset: 0; width: 100%; height: 100%; }
  .card-hotel .sabat-logo-box .card-image, .card-flight .sabat-logo-box .card-image { width: 72%; height: 72%; }
        .card-chip { width: 48px; height: 35px; margin-top: 22px; border-radius: 7px; background: linear-gradient(135deg,#d7b56d,#fff1b1 45%,#9a7131); box-shadow: inset 0 0 0 1px rgba(40,20,0,.45), 0 2px 5px rgba(0,0,0,.25); display: grid; grid-template-columns: 1fr 1fr; overflow: hidden; }
        .card-chip i { border: 1px solid rgba(63,38,8,.5); }
        .card-number { margin-top: 17px; font-size: 20px; letter-spacing: .1em; font-weight: 700; white-space: nowrap; }
        .card-bottom, .booking-grid, .flight-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: auto; font-size: 10px; letter-spacing: .06em; }
        .card-bottom span, .booking-grid span, .flight-grid span { display: flex; flex-direction: column; gap: 3px; }
        .card-bottom b, .booking-grid b, .flight-grid b { font-size: 7px; opacity: .62; letter-spacing: .14em; }
        .document-rule { height: 1px; margin-top: 16px; background: linear-gradient(90deg, rgba(255,211,145,.8), transparent); }
        .booking-grid { margin-top: 22px; gap: 17px 12px; }
        .booking-footer { display: flex; justify-content: space-between; margin-top: auto; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.25); font-size: 9px; letter-spacing: .1em; }
        .flight-route { display: flex; align-items: center; justify-content: space-between; margin: 22px 25px 15px; font-size: 27px; letter-spacing: .08em; }
        .flight-route span { font-size: 14px; color: #8ae8e2; }
        .flight-grid { margin-top: 0; gap: 10px; }
        .ticket-barcode { margin-top: auto; font-size: 11px; letter-spacing: 3px; opacity: .75; overflow: hidden; white-space: nowrap; }
        @media (max-width: 600px) { .card-number { font-size: 16px; } .card-topline { font-size: 8px; } .flight-route { font-size: 22px; } }

        .card-ascii {
          background: transparent;
          z-index: 1;
          position: absolute;
          top: 0;
          left: 0;
          width: 400px;
          height: 250px;
          border-radius: 15px;
          overflow: hidden;
          clip-path: inset(0 calc(100% - var(--clip-left, 0%)) 0 0);
        }

        .ascii-content {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          color: rgba(220, 210, 255, 0.6);
          font-family: 'Courier New', monospace;
          font-size: 11px;
          line-height: 13px;
          overflow: hidden;
          white-space: pre;
          animation: glitch 0.1s infinite linear alternate-reverse;
          margin: 0;
          padding: 0;
          text-align: left;
          vertical-align: top;
          box-sizing: border-box;
          -webkit-mask-image: linear-gradient(
            to right,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 0.8) 30%,
            rgba(0, 0, 0, 0.6) 50%,
            rgba(0, 0, 0, 0.4) 80%,
            rgba(0, 0, 0, 0.2) 100%
          );
          mask-image: linear-gradient(
            to right,
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 0.8) 30%,
            rgba(0, 0, 0, 0.6) 50%,
            rgba(0, 0, 0, 0.4) 80%,
            rgba(0, 0, 0, 0.2) 100%
          );
        }

        @keyframes glitch {
          0% {
            opacity: 1;
          }
          15% {
            opacity: 0.9;
          }
          16% {
            opacity: 1;
          }
          49% {
            opacity: 0.8;
          }
          50% {
            opacity: 1;
          }
          99% {
            opacity: 0.9;
          }
          100% {
            opacity: 1;
          }
        }

        #particleCanvas {
          position: absolute;
          top: 50%;
          left: 0;
          transform: translateY(-50%);
          width: 100vw;
          height: 250px;
          z-index: 0;
          pointer-events: none;
        }

        #scannerCanvas {
          position: absolute;
          top: 50%;
          left: -3px;
          transform: translateY(-50%);
          width: 100vw;
          height: 300px;
          z-index: 15;
          pointer-events: none;
        }
      `}</style>

      <div className={`card-scanner-container${compact ? " card-scanner-container-compact" : ""}`} ref={containerRef}>
        <canvas ref={particleCanvasRef} id="particleCanvas" />
        <canvas ref={scannerCanvasRef} id="scannerCanvas" />
        {compact && <div className="compact-scan-mark" aria-hidden="true" />}

        <div className="card-stream" ref={cardStreamRef}>
          <div className="card-line" ref={cardLineRef}></div>
        </div>
      </div>
    </>
  )
}

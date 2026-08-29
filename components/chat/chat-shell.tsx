"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { PanelLeft, MessageSquarePlus, Trash2, X } from "lucide-react"
import { MessageList } from "./message-list"
import { Composer, type AIModel } from "./composer"
import { Button } from "@/components/ui/button"

export interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: Date
  imageData?: string
}

type Chat = { id: string; title: string; messages: Message[]; updatedAt: number }
const CHATS_KEY = "sabat-chats"
const MODEL_STORAGE_KEY = "chat-selected-model"

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}
function reviveMessages(messages: Message[]) {
  return messages.map((message) => ({ ...message, createdAt: new Date(message.createdAt) }))
}
function newChat(): Chat {
  return { id: generateId(), title: "New conversation", messages: [], updatedAt: Date.now() }
}

export function ChatShell() {
  const [chats, setChats] = useState<Chat[]>([])
  const [activeChatId, setActiveChatId] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [abortController, setAbortController] = useState<AbortController | null>(null)
  const [selectedModel, setSelectedModel] = useState<AIModel>("qwen/qwen3-coder-plus")
  const [isLoaded, setIsLoaded] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(false)
  const recognitionRef = useRef<any>(null)
  const voiceModeRef = useRef(false)
  const isStreamingRef = useRef(false)
  const sendMessageRef = useRef<(content: string, imageData?: string) => void>(() => {})
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const recognitionStartingRef = useRef(false)

  const activeChat = chats.find((chat) => chat.id === activeChatId) ?? chats[0]
  const messages = activeChat?.messages ?? []

  useEffect(() => {
    try {
      const storedChats = localStorage.getItem(CHATS_KEY)
      if (storedChats) {
        const parsed = JSON.parse(storedChats) as Chat[]
        const restored = parsed.map((chat) => ({ ...chat, messages: reviveMessages(chat.messages) }))
        setChats(restored)
        setActiveChatId(restored[0]?.id ?? "")
      } else {
        const legacy = localStorage.getItem("chat-messages")
        const first = newChat()
        if (legacy) first.messages = reviveMessages(JSON.parse(legacy))
        setChats([first])
        setActiveChatId(first.id)
      }
      const savedModel = localStorage.getItem(MODEL_STORAGE_KEY)
      if (savedModel === "qwen/qwen3-coder-plus" || savedModel === "qwen/qwen3.5-omni-plus") setSelectedModel(savedModel)
      else localStorage.setItem(MODEL_STORAGE_KEY, "qwen/qwen3-coder-plus")
    } catch (e) {
      console.error("Failed to load chats:", e)
      const first = newChat()
      setChats([first])
      setActiveChatId(first.id)
    } finally {
      setIsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!isLoaded) return
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats))
  }, [chats, isLoaded])

  const updateActiveChat = useCallback((update: (chat: Chat) => Chat) => {
    setChats((current) => current.map((chat) => (chat.id === activeChatId ? update(chat) : chat)))
  }, [activeChatId])

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    setVoiceSupported(Boolean(SpeechRecognition))
    if (!SpeechRecognition) return
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = false
    recognition.lang = "en-US"
    recognition.onstart = () => {
      recognitionStartingRef.current = false
      setIsListening(true)
      setVoiceError(null)
    }
    recognition.onend = () => {
      recognitionStartingRef.current = false
      setIsListening(false)
      if (voiceModeRef.current && !isStreamingRef.current) {
        window.setTimeout(() => {
          if (!voiceModeRef.current || recognitionStartingRef.current) return
          recognitionStartingRef.current = true
          try { recognition.start() } catch { recognitionStartingRef.current = false }
        }, 350)
      }
    }
    recognition.onerror = (event: any) => {
      setIsListening(false)
      if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
        setVoiceError("Microphone access was blocked. Allow microphone access in your browser settings, then try again.")
        voiceModeRef.current = false
        setVoiceMode(false)
      }
    }
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results as ArrayLike<any>).slice(event.resultIndex).map((result: any) => result[0]?.transcript || "").join(" ").trim()
      if (transcript) sendMessageRef.current(transcript)
    }
    recognitionRef.current = recognition
    return () => { voiceModeRef.current = false; recognition.stop(); recognitionRef.current = null }
  }, [])

  useEffect(() => {
    if ((!voiceMode || isStreaming) && isListening) {
      recognitionRef.current?.stop()
    }
  }, [voiceMode, isStreaming, isListening])

  const toggleVoice = useCallback(() => {
    if (!voiceSupported) {
      setVoiceError("Voice input is unavailable in this browser. Try Chrome or Edge over HTTPS.")
      return
    }
    const next = !voiceMode
    voiceModeRef.current = next
    setVoiceError(null)
    setVoiceMode(next)
    if (next) {
      recognitionStartingRef.current = true
      try {
        recognitionRef.current?.start()
      } catch (error) {
        recognitionStartingRef.current = false
        console.log("[v0] Voice recognition start failed:", error)
        setVoiceError("Could not start the microphone. Check browser microphone permissions and try again.")
      }
    } else {
      recognitionRef.current?.stop()
    }
    if (next) setSelectedModel("qwen/qwen3.5-omni-plus")
    else setSelectedModel("qwen/qwen3-coder-plus")
  }, [voiceMode, voiceSupported])

  const handleModelChange = useCallback((model: AIModel) => {
    setSelectedModel(model)
    localStorage.setItem(MODEL_STORAGE_KEY, model)
  }, [])

  const createChat = useCallback(() => {
    if (isStreaming) return
    const chat = newChat()
    setChats((current) => [chat, ...current])
    setActiveChatId(chat.id)
    setError(null)
  }, [isStreaming])

  const deleteChat = useCallback((id: string) => {
    if (isStreaming) return
    setChats((current) => {
      const remaining = current.filter((chat) => chat.id !== id)
      const next = remaining.length ? remaining : [newChat()]
      if (id === activeChatId) setActiveChatId(next[0].id)
      return next
    })
    setError(null)
  }, [activeChatId, isStreaming])

  const sendMessage = useCallback(async (content: string, imageData?: string) => {
    if ((!content.trim() && !imageData) || isStreaming || !activeChat) return
    setError(null)
    const userMessage: Message = { id: generateId(), role: "user", content: content.trim() || "Describe this image", createdAt: new Date(), imageData }
    const assistantMessage: Message = { id: generateId(), role: "assistant", content: "", createdAt: new Date() }
    const history = [...activeChat.messages, userMessage]
    updateActiveChat((chat) => ({ ...chat, title: chat.messages.length ? chat.title : userMessage.content.slice(0, 34), messages: [...history, assistantMessage], updatedAt: Date.now() }))
    setIsStreaming(true)
    const controller = new AbortController()
    setAbortController(controller)
    try {
      const request = () => fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content, imageData }) => ({ role, content, imageData })), model: selectedModel }),
        signal: controller.signal,
        cache: "no-store",
      })
      let response: Response
      try {
        response = await request()
      } catch (firstError) {
        if (controller.signal.aborted) throw firstError
        await new Promise((resolve) => window.setTimeout(resolve, 400))
        response = await request()
      }
      if (!response.ok) {
        let message = `Request failed (${response.status})`
        try {
          const details = (await response.json()) as { error?: string }
          if (details.error) message = details.error
        } catch {
          // Use the status message when the server did not return JSON.
        }
        throw new Error(message)
      }
      const reader = response.body?.getReader()
      if (!reader) throw new Error("No response body")
      const decoder = new TextDecoder()
      let accumulatedContent = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulatedContent += decoder.decode(value, { stream: true })
        updateActiveChat((chat) => ({ ...chat, messages: chat.messages.map((message) => message.id === assistantMessage.id ? { ...message, content: accumulatedContent } : message), updatedAt: Date.now() }))
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") updateActiveChat((chat) => ({ ...chat, messages: chat.messages.map((message) => message.id === assistantMessage.id ? { ...message, content: message.content || "[Cancelled]" } : message) }))
      else {
        const message = e instanceof TypeError
          ? "Unable to reach the SABAT AI service. Please check that the development server is running and try again."
          : e instanceof Error ? e.message : "An error occurred"
        setError(message)
        updateActiveChat((chat) => ({ ...chat, messages: chat.messages.filter((message) => message.id !== assistantMessage.id) }))
      }
    } finally { setIsStreaming(false); setAbortController(null) }
  }, [activeChat, isStreaming, selectedModel, updateActiveChat])

  isStreamingRef.current = isStreaming
  sendMessageRef.current = sendMessage

  const retry = useCallback(() => {
    const lastUser = [...messages].reverse().find((message) => message.role === "user")
    if (!lastUser) return
    const index = messages.findIndex((message) => message.id === lastUser.id)
    updateActiveChat((chat) => ({ ...chat, messages: chat.messages.slice(0, index) }))
    setTimeout(() => sendMessage(lastUser.content, lastUser.imageData), 100)
  }, [messages, sendMessage, updateActiveChat])

  return <div className="absolute inset-0 overflow-hidden bg-zinc-950">
    {sidebarOpen && <button aria-label="Close chats" className="fixed inset-0 z-20 bg-black/60 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-[min(19rem,88vw)] flex-col border-r border-zinc-800 bg-zinc-950/98 shadow-2xl transition-transform duration-300 ease-out ${sidebarOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"}`} aria-hidden={!sidebarOpen}>
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-4"><span className="font-semibold tracking-wide text-zinc-100">SABAT</span><div className="flex items-center gap-1"><Button onClick={createChat} variant="ghost" size="icon" className="text-zinc-400 hover:text-white" aria-label="New chat"><MessageSquarePlus className="h-5 w-5" /></Button><Button onClick={() => setSidebarOpen(false)} variant="ghost" size="icon" className="text-zinc-400 hover:text-white" aria-label="Close chats"><X className="h-5 w-5" /></Button></div></div>
      <div className="flex-1 space-y-1 overflow-y-auto p-3">{chats.map((chat) => <div key={chat.id} className={`group flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${chat.id === activeChatId ? "bg-zinc-800 text-white" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"}`}><button className="min-w-0 flex-1 truncate text-left" onClick={() => { setActiveChatId(chat.id); setError(null); setSidebarOpen(false) }}>{chat.title}</button><button onClick={() => deleteChat(chat.id)} className="opacity-70 transition-opacity hover:opacity-100 md:opacity-0 md:group-hover:opacity-100" aria-label={`Delete ${chat.title}`}><Trash2 className="h-4 w-4 text-zinc-500 hover:text-red-400" /></button></div>)}</div>
      <div className="border-t border-zinc-800 p-3 text-xs text-zinc-500">{chats.length} {chats.length === 1 ? "chat" : "chats"}</div>
    </aside>
    {!sidebarOpen && <Button onClick={() => setSidebarOpen(true)} variant="ghost" size="icon" className="absolute left-3 top-4 z-40 text-zinc-400 hover:text-white" aria-label="Open chats"><PanelLeft /></Button>}
    <main className="relative h-full min-w-0"><MessageList messages={messages} isStreaming={isStreaming} error={error} onRetry={retry} isLoaded={isLoaded} /><Composer onSend={sendMessage} onStop={() => abortController?.abort()} isStreaming={isStreaming} disabled={!!error} selectedModel={selectedModel} onModelChange={handleModelChange} voiceMode={voiceMode} isListening={isListening} voiceSupported={voiceSupported} onToggleVoice={toggleVoice} voiceError={voiceError} /></main>
  </div>
}

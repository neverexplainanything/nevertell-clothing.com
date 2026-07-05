'use client'

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

// Lifts the chatbot open/close state out of the panel itself so the header
// trigger button can toggle it from anywhere in the tree.
type ChatbotContextType = {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

const ChatbotContext = createContext<ChatbotContextType | null>(null)

export function ChatbotProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const toggle = useCallback(() => setIsOpen((v) => !v), [])
  return (
    <ChatbotContext.Provider value={{ isOpen, open, close, toggle }}>
      {children}
    </ChatbotContext.Provider>
  )
}

export function useChatbot() {
  const ctx = useContext(ChatbotContext)
  if (!ctx) throw new Error('useChatbot must be used within ChatbotProvider')
  return ctx
}

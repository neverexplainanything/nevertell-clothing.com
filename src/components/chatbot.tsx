'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { X, RotateCcw, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useLocale } from '@/lib/i18n/client'
import { useChatbot } from '@/lib/chatbot-context'
import { FAQS, matchFaq, type FaqEntry } from '@/lib/chatbot-faqs'

type Message =
  | { id: number; role: 'user'; text: string }
  | {
      id: number
      role: 'bot'
      text: string
      // FAQ ids to surface as quick-reply chips under this bot reply. After
      // the welcome message we expose all topics; after each answer we expose
      // a few unrelated ones so the user can pivot without typing.
      suggestions: string[]
      // Set on the fallback reply so we can render a "contact us" CTA inline.
      showContact?: boolean
    }

const TOPIC_SAMPLE_SIZE = 4

function initialMessages(): Message[] {
  return [
    {
      id: 1,
      role: 'bot',
      text: 'welcome',
      suggestions: FAQS.slice(0, TOPIC_SAMPLE_SIZE).map((f) => f.id),
    },
  ]
}

export function Chatbot() {
  const { t, locale } = useLocale()
  const { isOpen, close } = useChatbot()
  const [messages, setMessages] = useState<Message[]>(() => initialMessages())
  const [input, setInput] = useState('')
  const messageIdRef = useRef(messages.length)
  const listRef = useRef<HTMLDivElement | null>(null)

  // Keep the message list pinned to the latest entry whenever it grows.
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, isOpen])

  function nextId() {
    messageIdRef.current += 1
    return messageIdRef.current
  }

  function resetConversation() {
    messageIdRef.current = 1
    setMessages(initialMessages())
    setInput('')
  }

  function sendUserMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMsg: Message = { id: nextId(), role: 'user', text: trimmed }
    const match = matchFaq(trimmed, locale)
    const botMsg: Message = match
      ? {
          id: nextId(),
          role: 'bot',
          text: match.answer[locale],
          suggestions: relatedSuggestions(match.id),
        }
      : {
          id: nextId(),
          role: 'bot',
          text: t.chatbot.fallback,
          suggestions: FAQS.slice(0, TOPIC_SAMPLE_SIZE).map((f) => f.id),
          showContact: true,
        }

    setMessages((prev) => [...prev, userMsg, botMsg])
    setInput('')
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    sendUserMessage(input)
  }

  function handleSuggestionClick(faqId: string) {
    const entry = FAQS.find((f) => f.id === faqId)
    if (!entry) return
    sendUserMessage(entry.question[locale])
  }

  return (
    <>
      {/* Panel — fixed bottom-right on desktop, full-bleed bottom sheet on mobile.
          Open/close state is owned by ChatbotContext so the header trigger
          (and anything else, later) can drive it. */}
      <div
        role="dialog"
        aria-label={t.chatbot.title}
        aria-hidden={!isOpen}
        className={cn(
          'fixed z-50 flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl transition-all duration-200',
          'bottom-4 right-4 left-4 max-h-[80vh] sm:left-auto sm:bottom-6 sm:right-6 sm:w-96',
          isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b bg-muted/40 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">{t.chatbot.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">
              {t.chatbot.subtitle}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={resetConversation}
              aria-label={t.chatbot.reset}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={close}
              aria-label={t.chatbot.closeLabel}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-sm">
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              welcomeText={t.chatbot.welcome}
              youLabel={t.chatbot.youLabel}
              botLabel={t.chatbot.botLabel}
              contactLabel={t.chatbot.contactHuman}
              onSuggestionClick={handleSuggestionClick}
            />
          ))}
        </div>

        {/* Persistent escape hatch — visible regardless of where the user is
            in the conversation, in case the canned answers don't help. */}
        <div className="flex items-center justify-end border-t bg-muted/40 px-4 py-1.5 text-[11px] text-muted-foreground">
          <Link
            href="/contact"
            onClick={close}
            className="font-medium text-accent hover:underline underline-offset-2"
          >
            {t.chatbot.contactHuman} →
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t bg-background p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.chatbot.inputPlaceholder}
            aria-label={t.chatbot.inputPlaceholder}
            className="h-9 flex-1 rounded-lg border border-input bg-transparent px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <Button type="submit" size="icon-sm" aria-label={t.chatbot.send} disabled={!input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </>
  )
}

function MessageBubble({
  message,
  welcomeText,
  youLabel,
  botLabel,
  contactLabel,
  onSuggestionClick,
}: {
  message: Message
  welcomeText: string
  youLabel: string
  botLabel: string
  contactLabel: string
  onSuggestionClick: (faqId: string) => void
}) {
  const { locale } = useLocale()
  // Suggestion chip data, memoized so we re-resolve only when the suggestion
  // list itself changes.
  const suggestionEntries: FaqEntry[] = useMemo(() => {
    if (message.role !== 'bot') return []
    return message.suggestions
      .map((id) => FAQS.find((f) => f.id === id))
      .filter((f): f is FaqEntry => !!f)
  }, [message])

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {youLabel}
        </span>
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-foreground px-3 py-2 text-background">
          {message.text}
        </div>
      </div>
    )
  }

  // The welcome message stores the literal key "welcome" so we can replace it
  // with the localised string at render time without re-seeding state on
  // language change.
  const body = message.text === 'welcome' ? welcomeText : message.text

  return (
    <div className="flex flex-col items-start gap-1">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{botLabel}</span>
      <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-foreground whitespace-pre-line">
        {body}
      </div>
      {message.showContact && (
        <Link
          href="/contact"
          className="ml-1 mt-1 text-xs font-medium text-accent hover:underline underline-offset-2"
        >
          {contactLabel} →
        </Link>
      )}
      {suggestionEntries.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {suggestionEntries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSuggestionClick(entry.id)}
              className="rounded-full border border-input bg-background px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              {entry.question[locale]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Pick a handful of other topics so the user can pivot from the current
// answer. Excludes the one we just answered.
function relatedSuggestions(currentId: string): string[] {
  const others = FAQS.filter((f) => f.id !== currentId).map((f) => f.id)
  return others.slice(0, TOPIC_SAMPLE_SIZE - 1)
}

'use client'

import { useEffect, useMemo, useState } from 'react'
import { MessageSquare, Search, Trash2, Check, Mail } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  adminListContactMessages,
  adminSetContactHandled,
  adminDeleteContactMessage,
  type ContactMessage,
} from '@/lib/admin-api'
import { useLocale } from '@/lib/i18n/client'

function MessageRow({
  msg,
  onChanged,
  onDeleted,
}: {
  msg: ContactMessage
  onChanged: (next: ContactMessage) => void
  onDeleted: () => void
}) {
  const { formatDate } = useLocale()
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState(false)

  async function toggleHandled() {
    setBusy(true)
    try {
      await adminSetContactHandled(msg.id, !msg.handled)
      onChanged({ ...msg, handled: !msg.handled })
    } finally {
      setBusy(false)
    }
  }

  async function destroy() {
    if (!confirm(`Delete this message from ${msg.email}? This cannot be undone.`)) return
    setBusy(true)
    try {
      await adminDeleteContactMessage(msg.id)
      onDeleted()
    } catch {
      setBusy(false)
    }
  }

  return (
    <tr className="border-t align-top transition-colors hover:bg-muted/30">
      <td className="px-3 py-2.5">
        <div className="font-medium">{msg.name}</div>
        <a
          href={`mailto:${msg.email}?subject=Re:%20${encodeURIComponent(msg.subject)}`}
          className="text-xs font-mono text-primary hover:underline"
        >
          {msg.email}
        </a>
      </td>
      <td className="max-w-md px-3 py-2.5">
        <div className="font-medium">{msg.subject}</div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 block text-left text-sm text-muted-foreground hover:text-foreground"
        >
          {expanded ? msg.message : msg.message.slice(0, 140)}
          {!expanded && msg.message.length > 140 && '…'}
        </button>
      </td>
      <td className="hidden px-3 py-2.5 text-xs text-muted-foreground lg:table-cell">
        {formatDate(msg.created)}
      </td>
      <td className="px-3 py-2.5">
        {msg.handled ? (
          <Badge variant="outline">Handled</Badge>
        ) : (
          <Badge variant="secondary">New</Badge>
        )}
      </td>
      <td className="px-3 py-2.5 text-right">
        <div className="flex justify-end gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={toggleHandled}
            disabled={busy}
            aria-label={msg.handled ? 'Reopen' : 'Mark as handled'}
            title={msg.handled ? 'Reopen' : 'Mark as handled'}
          >
            {msg.handled ? <Mail /> : <Check />}
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={destroy}
            disabled={busy}
            aria-label="Delete message"
          >
            <Trash2 />
          </Button>
        </div>
      </td>
    </tr>
  )
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[] | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'new' | 'handled'>('new')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListContactMessages()
      .then((rows) => {
        if (!cancelled) setMessages(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load messages')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    if (!messages) return null
    let rows = messages
    if (filter === 'new') rows = rows.filter((m) => !m.handled)
    if (filter === 'handled') rows = rows.filter((m) => m.handled)
    const q = query.trim().toLowerCase()
    if (q) {
      rows = rows.filter(
        (m) =>
          m.email.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.message.toLowerCase().includes(q)
      )
    }
    return rows
  }, [messages, query, filter])

  const newCount = messages?.filter((m) => !m.handled).length ?? 0

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <MessageSquare className="h-5 w-5" />
            Messages
          </h2>
          <p className="text-sm text-muted-foreground">
            {messages ? `${newCount} new · ${messages.length} total` : 'Loading…'}
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by sender, subject, body…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | 'new' | 'handled')}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
          aria-label="Filter messages"
        >
          <option value="new">New only</option>
          <option value="handled">Handled only</option>
          <option value="all">All</option>
        </select>
      </div>

      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      {!filtered ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No messages found.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">From</th>
                <th className="px-3 py-2 text-left font-medium">Message</th>
                <th className="hidden px-3 py-2 text-left font-medium lg:table-cell">Received</th>
                <th className="px-3 py-2 text-left font-medium">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <MessageRow
                  key={m.id}
                  msg={m}
                  onChanged={(next) =>
                    setMessages((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? null)
                  }
                  onDeleted={() =>
                    setMessages((prev) => prev?.filter((x) => x.id !== m.id) ?? null)
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

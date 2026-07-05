'use client'

import { useState, type FormEvent } from 'react'
import { Megaphone, Send } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { adminBroadcast } from '@/lib/admin-api'

export default function BroadcastPage() {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<number | null>(null)

  async function send(e: FormEvent) {
    e.preventDefault()
    setError('')
    setResult(null)
    if (!title.trim()) {
      setError('A title is required.')
      return
    }
    if (!confirm('Send this announcement to every registered customer? This cannot be undone.')) {
      return
    }
    setBusy(true)
    try {
      const sent = await adminBroadcast(title.trim(), body.trim())
      setResult(sent)
      setTitle('')
      setBody('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send broadcast')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Megaphone className="h-5 w-5" />
          Broadcast
        </h2>
        <p className="text-sm text-muted-foreground">
          Send an in-app announcement to every registered customer.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New announcement</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={send} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs text-muted-foreground">Title</span>
              <Input
                placeholder="Summer sale starts now"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-muted-foreground">Message (optional)</span>
              <textarea
                placeholder="Up to 40% off across the collection — this weekend only."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={400}
                rows={3}
                className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm dark:bg-input/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {result !== null && (
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                Announcement delivered to {result} customer{result === 1 ? '' : 's'}.
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={busy}>
                <Send /> {busy ? 'Sending…' : 'Send broadcast'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <p className="mt-4 text-xs text-muted-foreground">
        Each customer receives the announcement in their in-app notification feed. Delivery is
        immediate and one row is written per customer.
      </p>
    </div>
  )
}

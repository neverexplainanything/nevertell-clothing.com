'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, Star, Trash2, Download, Check, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { StarRating } from '@/components/star-rating'
import {
  adminListReviews,
  adminDeleteReview,
  adminSetReviewStatus,
  type AdminReview,
} from '@/lib/admin-api'
import type { ReviewStatus } from '@/lib/api'
import { useLocale } from '@/lib/i18n/client'
import { buildCSV, downloadCSV } from '@/lib/csv'

const STATUS_VARIANT: Record<ReviewStatus, 'secondary' | 'default' | 'destructive'> = {
  pending: 'secondary',
  approved: 'default',
  rejected: 'destructive',
}

function ReviewRow({
  review,
  onChanged,
  onDeleted,
}: {
  review: AdminReview
  onChanged: (next: AdminReview) => void
  onDeleted: () => void
}) {
  const { formatDate } = useLocale()
  const [busy, setBusy] = useState(false)

  async function setStatus(status: ReviewStatus) {
    setBusy(true)
    try {
      onChanged(await adminSetReviewStatus(review.id, status))
    } finally {
      setBusy(false)
    }
  }

  async function destroy() {
    if (!confirm(`Delete this review by ${review.authorName}? This cannot be undone.`)) return
    setBusy(true)
    try {
      await adminDeleteReview(review.id)
      onDeleted()
    } catch {
      setBusy(false)
    }
  }

  return (
    <tr className="border-t hover:bg-muted/30 transition-colors">
      <td className="px-3 py-2.5 align-top">
        {review.productSlug ? (
          <Link
            href={`/products/${review.productSlug}`}
            className="font-medium hover:underline"
            target="_blank"
          >
            {review.productName}
          </Link>
        ) : (
          <span className="font-medium text-muted-foreground">{review.productName}</span>
        )}
      </td>
      <td className="px-3 py-2.5 align-top">
        <StarRating value={review.rating} size="sm" />
      </td>
      <td className="px-3 py-2.5 align-top">
        <div className="font-medium">{review.authorName}</div>
        <div className="text-xs text-muted-foreground">{formatDate(review.created)}</div>
      </td>
      <td className="px-3 py-2.5 align-top max-w-md">
        {review.title && <p className="text-sm font-medium">{review.title}</p>}
        <p className="text-sm text-muted-foreground">{review.comment}</p>
      </td>
      <td className="px-3 py-2.5 align-top">
        <Badge variant={STATUS_VARIANT[review.status]}>{review.status}</Badge>
      </td>
      <td className="px-3 py-2.5 align-top text-right">
        <div className="flex justify-end gap-1">
          {review.status !== 'approved' && (
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setStatus('approved')}
              disabled={busy}
              aria-label="Approve review"
              title="Approve"
            >
              <Check />
            </Button>
          )}
          {review.status !== 'rejected' && (
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setStatus('rejected')}
              disabled={busy}
              aria-label="Reject review"
              title="Reject"
            >
              <X />
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={destroy}
            disabled={busy}
            aria-label="Delete review"
          >
            <Trash2 />
          </Button>
        </div>
      </td>
    </tr>
  )
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[] | null>(null)
  const [query, setQuery] = useState('')
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | 'all'>('pending')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminListReviews()
      .then((rows) => {
        if (!cancelled) setReviews(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load reviews')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    if (!reviews) return null
    let rows = reviews
    if (statusFilter !== 'all') rows = rows.filter((r) => r.status === statusFilter)
    if (ratingFilter !== 'all') rows = rows.filter((r) => r.rating === ratingFilter)
    const q = query.trim().toLowerCase()
    if (q) {
      rows = rows.filter(
        (r) =>
          r.productName.toLowerCase().includes(q) ||
          r.authorName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.comment.toLowerCase().includes(q)
      )
    }
    return rows
  }, [reviews, query, ratingFilter, statusFilter])

  const pendingCount = reviews?.filter((r) => r.status === 'pending').length ?? 0

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Star className="h-5 w-5" />
            Reviews
          </h2>
          <p className="text-sm text-muted-foreground">
            {reviews ? `${pendingCount} pending · ${reviews.length} total` : 'Loading…'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!reviews || reviews.length === 0}
          onClick={() => {
            if (!reviews) return
            const csv = buildCSV(reviews, [
              { header: 'id', get: (r) => r.id },
              { header: 'product', get: (r) => r.productName },
              { header: 'rating', get: (r) => r.rating },
              { header: 'author', get: (r) => r.authorName },
              { header: 'title', get: (r) => r.title },
              { header: 'comment', get: (r) => r.comment },
              { header: 'created', get: (r) => r.created },
            ])
            downloadCSV(`reviews-${new Date().toISOString().slice(0, 10)}.csv`, csv)
          }}
        >
          <Download /> Export CSV
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by product, author, text…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <select
          value={ratingFilter}
          onChange={(e) =>
            setRatingFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          aria-label="Filter by rating"
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
        >
          <option value="all">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star{n === 1 ? '' : 's'}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ReviewStatus | 'all')}
          aria-label="Filter by status"
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30"
        >
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All statuses</option>
        </select>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {!filtered ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No reviews found.
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Product</th>
                <th className="text-left px-3 py-2 font-medium">Rating</th>
                <th className="text-left px-3 py-2 font-medium">Author</th>
                <th className="text-left px-3 py-2 font-medium">Review</th>
                <th className="text-left px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <ReviewRow
                  key={r.id}
                  review={r}
                  onChanged={(next) =>
                    setReviews((prev) => prev?.map((x) => (x.id === next.id ? next : x)) ?? null)
                  }
                  onDeleted={() => setReviews((prev) => prev?.filter((x) => x.id !== r.id) ?? null)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

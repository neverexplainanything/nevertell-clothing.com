'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { AuthDialog } from '@/components/auth-dialog'
import { StarRating } from '@/components/star-rating'
import { useAuth } from '@/lib/auth-context'
import { useLocale } from '@/lib/i18n/client'
import { createReview, hasPurchasedProduct, type Review } from '@/lib/api'

type Props = {
  productId: string
  initialReviews: Review[]
}

// Client-side reviews block on the product page. `initialReviews` is fetched
// on the server so the list renders (and is indexable) for signed-out
// visitors; new reviews are appended optimistically after a successful post.
export function ProductReviews({ productId, initialReviews }: Props) {
  const { t, formatDate } = useLocale()
  const labels = t.reviews
  const { user } = useAuth()

  const [reviews, setReviews] = useState(initialReviews)
  const [authOpen, setAuthOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [posted, setPosted] = useState<null | { pending: boolean }>(null)

  const [rating, setRating] = useState(0)
  const [reviewTitle, setReviewTitle] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Verified-purchaser check: only customers who bought this product may
  // review it. The result is tagged with the user id it belongs to, so a
  // result left over from a previous account is ignored after a re-login.
  const [purchaseCheck, setPurchaseCheck] = useState<{
    userId: string
    bought: boolean
  } | null>(null)

  useEffect(() => {
    if (!user) return
    let active = true
    hasPurchasedProduct(productId).then((bought) => {
      if (active) setPurchaseCheck({ userId: user.id, bought })
    })
    return () => {
      active = false
    }
  }, [user, productId])

  // `null` while the check is in flight (or signed out) — the write-review
  // affordance stays hidden until we know.
  const canReview = user && purchaseCheck?.userId === user.id ? purchaseCheck.bought : null

  const summary = useMemo(() => {
    const count = reviews.length
    if (count === 0) return { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] }
    const total = reviews.reduce((sum, r) => sum + r.rating, 0)
    // distribution[0] = count of 5-star, … distribution[4] = count of 1-star.
    const distribution = [5, 4, 3, 2, 1].map(
      (star) => reviews.filter((r) => Math.round(r.rating) === star).length
    )
    return { average: total / count, count, distribution }
  }, [reviews])

  const alreadyReviewed = !!user && reviews.some((r) => r.user === user.id)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (rating < 1) {
      setError(labels.errorRatingRequired)
      return
    }
    if (!comment.trim()) {
      setError(labels.errorCommentRequired)
      return
    }

    setSubmitting(true)
    const result = await createReview({ productId, rating, title: reviewTitle, comment })
    setSubmitting(false)

    if (result.ok) {
      // Only insert into the list if approved — pending reviews stay hidden
      // until moderated. The "Thanks" confirmation below tells the author
      // their submission landed regardless.
      if (!result.pending) {
        setReviews((prev) => [result.review, ...prev])
      }
      setFormOpen(false)
      setPosted({ pending: result.pending })
      setRating(0)
      setReviewTitle('')
      setComment('')
      return
    }

    switch (result.reason) {
      case 'already_reviewed':
        setError(labels.errorAlreadyReviewed)
        break
      case 'not_authenticated':
        setError(labels.signInPrompt)
        break
      case 'not_purchased':
        setError(labels.mustPurchase)
        break
      case 'invalid':
        setError(labels.errorCommentRequired)
        break
      default:
        setError(labels.errorGeneric)
    }
  }

  const countText = (summary.count === 1 ? labels.countOne : labels.countMany).replace(
    '{count}',
    String(summary.count)
  )

  return (
    <section className="mt-20" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="text-xl font-semibold mb-6">
        {labels.title}
      </h2>

      {/* Summary */}
      {summary.count > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="flex flex-col items-start gap-1">
            <span className="text-4xl font-semibold tabular-nums">
              {summary.average.toFixed(1)}
            </span>
            <StarRating
              value={summary.average}
              size="md"
              label={labels.averageLabel.replace('{rating}', summary.average.toFixed(1))}
            />
            <span className="text-sm text-muted-foreground">{countText}</span>
          </div>

          <div className="space-y-1.5" aria-hidden="true">
            {summary.distribution.map((bucket, i) => {
              const star = 5 - i
              const pct = summary.count > 0 ? (bucket / summary.count) * 100 : 0
              return (
                <div key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="w-3 text-right tabular-nums">{star}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-foreground"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-6 tabular-nums">{bucket}</span>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {labels.noReviews} {labels.beFirst}
        </p>
      )}

      <Separator className="my-6" />

      {/* Write-a-review affordance */}
      {posted && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border bg-muted/40 p-4">
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-foreground text-background">
            <Check className="h-4 w-4" />
          </span>
          <p className="text-sm font-medium">
            {posted.pending ? labels.thanksPending : labels.thanks}
          </p>
        </div>
      )}

      {!posted && !formOpen && (
        <div className="mb-6">
          {!user ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-muted-foreground">{labels.signInPrompt}</p>
              <Button variant="outline" size="sm" onClick={() => setAuthOpen(true)}>
                {labels.signInCta}
              </Button>
            </div>
          ) : alreadyReviewed ? (
            <p className="text-sm text-muted-foreground">{labels.alreadyReviewed}</p>
          ) : canReview === false ? (
            <p className="text-sm text-muted-foreground">{labels.mustPurchase}</p>
          ) : canReview === true ? (
            <Button variant="outline" onClick={() => setFormOpen(true)}>
              <PenLine className="h-4 w-4" />
              {labels.writeReview}
            </Button>
          ) : null}
        </div>
      )}

      {/* Form */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="mb-8 space-y-4 rounded-lg border bg-muted/40 p-5">
          <p className="text-sm font-medium">{labels.writeReviewTitle}</p>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">{labels.yourRating}</label>
            <StarRating value={rating} onChange={setRating} size="lg" />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-title" className="text-sm font-medium">
              {labels.reviewTitleLabel}
            </label>
            <Input
              id="review-title"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              maxLength={120}
              placeholder={labels.reviewTitlePlaceholder}
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="review-comment" className="text-sm font-medium">
              {labels.reviewCommentLabel}
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={2000}
              rows={4}
              required
              placeholder={labels.reviewCommentPlaceholder}
              aria-invalid={error ? true : undefined}
              className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? labels.submitting : labels.submit}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setFormOpen(false)
                setError('')
              }}
            >
              {labels.cancel}
            </Button>
          </div>
        </form>
      )}

      {/* Review list */}
      {reviews.length > 0 && (
        <ul className="space-y-6">
          {reviews.map((review) => (
            <li key={review.id} className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium uppercase">
                  {review.authorName.charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-medium">{review.authorName}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(review.created)}</p>
                </div>
              </div>
              <StarRating value={review.rating} size="sm" />
              {review.title && <p className="text-sm font-medium">{review.title}</p>}
              <p className="text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
            </li>
          ))}
        </ul>
      )}

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
    </section>
  )
}

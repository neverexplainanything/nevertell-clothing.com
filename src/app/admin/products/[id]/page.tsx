'use client'

import { use, useEffect, useState } from 'react'
import { ProductForm } from '../product-form'
import { adminGetProduct } from '@/lib/admin-api'
import type { Product } from '@/lib/products'

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    adminGetProduct(id)
      .then((p) => {
        if (!cancelled) setProduct(p)
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load product')
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (error) return <p className="text-sm text-destructive">{error}</p>
  if (!product) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-48 rounded-lg bg-muted animate-pulse" />
        <div className="h-64 rounded-xl bg-muted animate-pulse" />
      </div>
    )
  }
  return <ProductForm mode={{ kind: 'edit', product }} />
}

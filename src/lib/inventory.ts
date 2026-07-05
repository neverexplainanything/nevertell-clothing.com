import type { Product } from './products'

export const LOW_STOCK_PER_SIZE = 3
export const LOW_STOCK_TOTAL = 5

export function getSizeStock(product: Product, size: string): number | null {
  const stock = product.stockBySize?.[size]
  return typeof stock === 'number' ? stock : null
}

export function getTotalStock(product: Product): number | null {
  if (!product.stockBySize) return null
  const values = Object.values(product.stockBySize)
  if (values.length === 0) return null
  return values.reduce((sum, n) => sum + (typeof n === 'number' ? n : 0), 0)
}

export function isSizeOutOfStock(product: Product, size: string): boolean {
  return getSizeStock(product, size) === 0
}

export function isSizeLowStock(product: Product, size: string): boolean {
  const stock = getSizeStock(product, size)
  return stock !== null && stock > 0 && stock <= LOW_STOCK_PER_SIZE
}

export function isProductSoldOut(product: Product): boolean {
  return getTotalStock(product) === 0
}

export function isProductLowStock(product: Product): boolean {
  const total = getTotalStock(product)
  return total !== null && total > 0 && total <= LOW_STOCK_TOTAL
}

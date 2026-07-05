import type { Product } from './products'

export const SIZE_GROUPS: { id: string; sizes: string[] }[] = [
  { id: 'apparel', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  { id: 'waist', sizes: ['28', '30', '32', '34', '36', '38'] },
  { id: 'oneSize', sizes: ['One Size'] },
]

export const ALL_SIZES: string[] = SIZE_GROUPS.flatMap((g) => g.sizes)

export type ColorFamilyId =
  'black' | 'white' | 'grey' | 'blue' | 'green' | 'brown' | 'red' | 'pink' | 'multi'

export type ColorFamily = {
  id: ColorFamilyId
  swatch: string
  ring?: boolean
  members: string[]
}

export const COLOR_FAMILIES: ColorFamily[] = [
  { id: 'black', swatch: '#111111', members: ['Black'] },
  {
    id: 'white',
    swatch: '#f5f3ec',
    ring: true,
    members: ['White', 'Ivory', 'Cream'],
  },
  {
    id: 'grey',
    swatch: '#7a7a7a',
    members: ['Grey', 'Charcoal', 'Clear'],
  },
  {
    id: 'blue',
    swatch: '#2c4a7c',
    members: ['Navy', 'Mid Blue', 'Dark Blue', 'Slate Blue', 'Blue Print'],
  },
  { id: 'green', swatch: '#5b6e3a', members: ['Olive'] },
  {
    id: 'brown',
    swatch: '#7a5232',
    members: ['Brown', 'Tan', 'Camel', 'Khaki', 'Tortoise', 'Sand'],
  },
  { id: 'red', swatch: '#6e2730', members: ['Burgundy'] },
  { id: 'pink', swatch: '#d9a3a1', members: ['Blush', 'Dusty Rose'] },
  {
    id: 'multi',
    swatch: 'conic-gradient(from 0deg, #e5b97b, #b76e6e, #6b8caf, #6b8a5a, #d9a3a1, #e5b97b)',
    members: ['Floral Print'],
  },
]

const COLOR_TO_FAMILY: Map<string, ColorFamilyId> = new Map(
  COLOR_FAMILIES.flatMap((f) => f.members.map((m) => [m.toLowerCase(), f.id] as const))
)

export function colorFamilyOf(color: string): ColorFamilyId | undefined {
  return COLOR_TO_FAMILY.get(color.toLowerCase())
}

export function isColorFamilyId(value: string): value is ColorFamilyId {
  return COLOR_FAMILIES.some((f) => f.id === value)
}

export type ProductFilterState = {
  sizes: string[]
  colors: ColorFamilyId[]
  minPrice?: number
  maxPrice?: number
  onSale: boolean
  isNew: boolean
}

export const EMPTY_FILTER_STATE: ProductFilterState = {
  sizes: [],
  colors: [],
  onSale: false,
  isNew: false,
}

export function parseFilterParams(params: {
  size?: string
  color?: string
  minPrice?: string
  maxPrice?: string
  sale?: string
  new?: string
}): ProductFilterState {
  const sizes = (params.size?.split(',') ?? [])
    .map((s) => s.trim())
    .filter((s) => ALL_SIZES.includes(s))

  const colors = (params.color?.split(',') ?? [])
    .map((c) => c.trim().toLowerCase())
    .filter(isColorFamilyId)

  const minPrice = parsePositiveInt(params.minPrice)
  const maxPrice = parsePositiveInt(params.maxPrice)

  return {
    sizes,
    colors,
    minPrice,
    maxPrice,
    onSale: params.sale === '1',
    isNew: params.new === '1',
  }
}

function parsePositiveInt(value: string | undefined): number | undefined {
  if (!value) return undefined
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

export function activeFilterCount(state: ProductFilterState): number {
  let count = 0
  if (state.sizes.length) count += state.sizes.length
  if (state.colors.length) count += state.colors.length
  if (state.minPrice !== undefined) count += 1
  if (state.maxPrice !== undefined) count += 1
  if (state.onSale) count += 1
  if (state.isNew) count += 1
  return count
}

export function applyProductFilters(products: Product[], state: ProductFilterState): Product[] {
  return products.filter((p) => {
    if (state.sizes.length && !state.sizes.some((s) => p.sizes.includes(s))) {
      return false
    }
    if (state.colors.length) {
      const productFamilies = new Set(p.colors.map(colorFamilyOf).filter(Boolean))
      if (!state.colors.some((c) => productFamilies.has(c))) return false
    }
    if (state.minPrice !== undefined && p.price < state.minPrice) return false
    if (state.maxPrice !== undefined && p.price > state.maxPrice) return false
    if (state.onSale && !p.onSale) return false
    if (state.isNew && !p.isNew) return false
    return true
  })
}

export type ProductStatus = 'available' | 'preorder' | 'coming-soon'

export type Product = {
  id: string
  slug: string
  name: string
  price: number
  originalPrice?: number
  // A category slug. Historically one of men/women/accessories, but now
  // backed by the admin-managed `categories` collection, so any slug is valid.
  category: string
  subcategory: string
  image: string
  images: string[]
  description: string
  details: string[]
  sizes: string[]
  colors: string[]
  stockBySize?: Record<string, number>
  featured?: boolean
  isNew?: boolean
  onSale?: boolean
  // When true the purchase UI is gated behind sign-in: only registered
  // customers can add the product to the cart. Guests still see the product
  // (with an "Early Access" badge) but get a sign-in prompt instead.
  earlyAccess?: boolean
  // Defaults to 'available' when missing — keeps existing seed data working
  // without touching every entry.
  status?: ProductStatus
  // ISO timestamp; only shown for preorder / coming-soon items.
  releaseDate?: string
}

export const products: Product[] = [
  {
    id: '1',
    slug: 'classic-white-tee',
    name: 'Classic White Tee',
    price: 29,
    category: 'men',
    subcategory: 'tops',
    image: 'https://picsum.photos/seed/men-tee/600/800',
    images: [
      'https://picsum.photos/seed/men-tee/600/800',
      'https://picsum.photos/seed/men-tee2/600/800',
    ],
    description:
      'A timeless white tee crafted from 100% organic cotton. The perfect foundation for any outfit, featuring a relaxed fit and crew neck.',
    details: ['100% organic cotton', 'Crew neck', 'Relaxed fit', 'Machine washable'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    colors: ['White', 'Black', 'Grey'],
    stockBySize: { XS: 8, S: 12, M: 2, L: 15, XL: 7, XXL: 4 },
    featured: true,
    isNew: false,
  },
  {
    id: '2',
    slug: 'slim-fit-chinos',
    name: 'Slim Fit Chinos',
    price: 79,
    category: 'men',
    subcategory: 'bottoms',
    image: 'https://picsum.photos/seed/men-chinos/600/800',
    images: [
      'https://picsum.photos/seed/men-chinos/600/800',
      'https://picsum.photos/seed/men-chinos2/600/800',
    ],
    description:
      'Clean-cut chinos with a modern slim fit. Made from stretch cotton twill for all-day comfort without sacrificing style.',
    details: [
      '98% cotton, 2% elastane',
      'Slim fit',
      'Zip fly',
      'Two side pockets, two back pockets',
    ],
    sizes: ['28', '30', '32', '34', '36', '38'],
    colors: ['Khaki', 'Navy', 'Olive'],
    stockBySize: { '28': 5, '30': 9, '32': 1, '34': 12, '36': 0, '38': 6 },
    featured: true,
    isNew: false,
  },
  {
    id: '3',
    slug: 'wool-blazer',
    name: 'Wool Blazer',
    price: 199,
    category: 'men',
    subcategory: 'outerwear',
    image: 'https://picsum.photos/seed/men-blazer/600/800',
    images: [
      'https://picsum.photos/seed/men-blazer/600/800',
      'https://picsum.photos/seed/men-blazer2/600/800',
    ],
    description:
      'A refined wool blazer that works from the boardroom to a weekend dinner. Tailored for a sharp silhouette with subtle stretch for comfort.',
    details: ['80% wool, 20% polyester', 'Slim fit', 'Two-button closure', 'Interior pocket'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Charcoal', 'Navy', 'Camel'],
    stockBySize: { S: 3, M: 6, L: 4, XL: 9, XXL: 2 },
    featured: false,
    isNew: true,
  },
  {
    id: '4',
    slug: 'denim-jacket',
    name: 'Denim Jacket',
    price: 129,
    originalPrice: 159,
    category: 'men',
    subcategory: 'outerwear',
    image: 'https://picsum.photos/seed/men-denim/600/800',
    images: [
      'https://picsum.photos/seed/men-denim/600/800',
      'https://picsum.photos/seed/men-denim2/600/800',
    ],
    description:
      'A classic denim jacket with a modern twist. Features a washed finish for a lived-in look that only gets better with wear.',
    details: [
      '100% cotton denim',
      'Button-front closure',
      'Chest and side pockets',
      'Adjustable button cuffs',
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Mid Blue', 'Dark Blue', 'Black'],
    stockBySize: { S: 0, M: 1, L: 4, XL: 8, XXL: 5 },
    featured: true,
    onSale: true,
  },
  {
    id: '5',
    slug: 'floral-midi-dress',
    name: 'Floral Midi Dress',
    price: 89,
    category: 'women',
    subcategory: 'dresses',
    image: 'https://picsum.photos/seed/women-dress/600/800',
    images: [
      'https://picsum.photos/seed/women-dress/600/800',
      'https://picsum.photos/seed/women-dress2/600/800',
    ],
    description:
      'An effortlessly elegant midi dress with a subtle floral print. Features a flattering wrap silhouette and floaty fabric that moves beautifully.',
    details: ['100% viscose', 'Wrap design', 'V-neckline', 'Midi length', 'Adjustable tie belt'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Floral Print', 'Blue Print'],
    stockBySize: { XS: 6, S: 2, M: 11, L: 8, XL: 3 },
    featured: true,
    isNew: true,
  },
  {
    id: '6',
    slug: 'linen-wide-leg-trousers',
    name: 'Linen Wide-Leg Trousers',
    price: 99,
    category: 'women',
    subcategory: 'bottoms',
    image: 'https://picsum.photos/seed/women-trousers/600/800',
    images: [
      'https://picsum.photos/seed/women-trousers/600/800',
      'https://picsum.photos/seed/women-trousers2/600/800',
    ],
    description:
      'Relaxed wide-leg trousers in breathable linen. A summer wardrobe staple that pairs perfectly with everything from a simple tee to a silk blouse.',
    details: [
      '100% linen',
      'High-rise waist',
      'Wide-leg cut',
      'Elasticated waistband',
      'Side pockets',
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Sand', 'White', 'Black'],
    stockBySize: { XS: 10, S: 14, M: 18, L: 12, XL: 6 },
    featured: false,
    isNew: false,
  },
  {
    id: '7',
    slug: 'cashmere-sweater',
    name: 'Cashmere Sweater',
    price: 149,
    originalPrice: 189,
    category: 'women',
    subcategory: 'tops',
    image: 'https://picsum.photos/seed/women-sweater/600/800',
    images: [
      'https://picsum.photos/seed/women-sweater/600/800',
      'https://picsum.photos/seed/women-sweater2/600/800',
    ],
    description:
      'Luxuriously soft 100% cashmere sweater in a relaxed fit. A wardrobe investment that transcends seasons and occasions.',
    details: ['100% grade-A cashmere', 'Relaxed fit', 'Ribbed cuffs and hem', 'Dry clean only'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Cream', 'Blush', 'Slate Blue'],
    stockBySize: { XS: 4, S: 1, M: 2, L: 3, XL: 0 },
    featured: true,
    onSale: true,
  },
  {
    id: '8',
    slug: 'silk-blouse',
    name: 'Silk Blouse',
    price: 79,
    category: 'women',
    subcategory: 'tops',
    image: 'https://picsum.photos/seed/women-blouse/600/800',
    images: [
      'https://picsum.photos/seed/women-blouse/600/800',
      'https://picsum.photos/seed/women-blouse2/600/800',
    ],
    description:
      'A fluid silk blouse with a relaxed collar and button-front fastening. Equally at home dressed up for the office or styled casually at weekends.',
    details: ['100% silk', 'Relaxed fit', 'Button-front', 'Long sleeves with button cuffs'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Ivory', 'Black', 'Dusty Rose'],
    stockBySize: { XS: 7, S: 9, M: 11, L: 8, XL: 5 },
    featured: false,
    isNew: true,
  },
  {
    id: '9',
    slug: 'leather-tote-bag',
    name: 'Leather Tote Bag',
    price: 199,
    category: 'accessories',
    subcategory: 'bags',
    image: 'https://picsum.photos/seed/bag-tote/600/800',
    images: [
      'https://picsum.photos/seed/bag-tote/600/800',
      'https://picsum.photos/seed/bag-tote2/600/800',
    ],
    description:
      'A spacious full-grain leather tote with a structured silhouette. Effortlessly transitions from work to weekend with a timeless design.',
    details: [
      'Full-grain leather',
      'Interior zip pocket',
      'Magnetic snap closure',
      'Fits a 13" laptop',
    ],
    sizes: ['One Size'],
    colors: ['Tan', 'Black', 'Burgundy'],
    stockBySize: { 'One Size': 2 },
    featured: true,
    isNew: false,
  },
  {
    id: '10',
    slug: 'polarized-sunglasses',
    name: 'Polarized Sunglasses',
    price: 89,
    category: 'accessories',
    subcategory: 'eyewear',
    image: 'https://picsum.photos/seed/sunglasses/600/800',
    images: [
      'https://picsum.photos/seed/sunglasses/600/800',
      'https://picsum.photos/seed/sunglasses2/600/800',
    ],
    description:
      'Classic square-frame sunglasses with polarized lenses for superior UV protection. Lightweight acetate frames in a universally flattering shape.',
    details: [
      'Acetate frames',
      'Polarized CR-39 lenses',
      '100% UV protection',
      'Includes hard case',
    ],
    sizes: ['One Size'],
    colors: ['Tortoise', 'Black', 'Clear'],
    stockBySize: { 'One Size': 14 },
    featured: false,
    isNew: true,
  },
  {
    id: '11',
    slug: 'wool-beanie',
    name: 'Wool Beanie',
    price: 39,
    category: 'accessories',
    subcategory: 'hats',
    image: 'https://picsum.photos/seed/beanie/600/800',
    images: [
      'https://picsum.photos/seed/beanie/600/800',
      'https://picsum.photos/seed/beanie2/600/800',
    ],
    description:
      'A chunky-knit merino wool beanie that keeps you warm without compromising on style. Generously sized for a classic slouch.',
    details: ['100% merino wool', 'One size fits most', 'Ribbed knit', 'Hand wash cold'],
    sizes: ['One Size'],
    colors: ['Camel', 'Charcoal', 'Burgundy', 'Cream'],
    stockBySize: { 'One Size': 22 },
    featured: false,
    isNew: false,
  },
  {
    id: '12',
    slug: 'leather-belt',
    name: 'Leather Belt',
    price: 49,
    originalPrice: 65,
    category: 'accessories',
    subcategory: 'belts',
    image: 'https://picsum.photos/seed/belt/600/800',
    images: ['https://picsum.photos/seed/belt/600/800', 'https://picsum.photos/seed/belt2/600/800'],
    description:
      'A full-grain leather belt with a polished silver buckle. Crafted to develop a beautiful patina over time.',
    details: ['Full-grain leather', 'Silver-tone buckle', 'Width: 35mm', 'Made in Italy'],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Brown', 'Black'],
    stockBySize: { S: 8, M: 3, L: 5, XL: 12 },
    featured: false,
    onSale: true,
  },
]

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug)
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured)
}

export function getProductsByCategory(category: string): Product[] {
  return products.filter((p) => p.category === category)
}

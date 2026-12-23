// Demo catalog. Product structure is Printy's own definition; companies and prices are
// fictional demo data (PRODUCT.md: no real printing-company data). Amounts in tetri.
import type { QuantityTier } from '@shared/pricing'

export type Lang = 'ka' | 'en'
export type L10n = Record<Lang, string>

export type CategoryId = 'posters' | 'canvas' | 'mugs' | 'stickers' | 'notebooks' | 'business-cards' | 'merch'

export interface Category {
  id: CategoryId
  name: L10n
  blurb: L10n
}

export interface OptionValue {
  id: string
  label: L10n
  factor: number
  /** physical print size, used for the DPI pre-flight check */
  printMm?: [number, number]
}

export interface OptionGroup {
  id: string
  label: L10n
  values: OptionValue[]
}

export interface Product {
  slug: string
  category: CategoryId
  art: ArtKind
  name: L10n
  description: L10n
  options: OptionGroup[]
  minDpi: number
  formats: string
  minQty: number
}

export type ArtKind = 'poster' | 'canvas' | 'mug' | 'stickers' | 'notebook' | 'cards' | 'tote' | 'tshirt'

export type DeliveryMethod = 'pickup' | 'company_delivery' | 'courier'

export interface Company {
  id: string
  name: L10n
  city: L10n
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  categories: CategoryId[]
  description?: string
  phone?: string
  isDemo?: boolean
}

export interface Offering {
  id: string
  companyId: string
  productSlug: string
  baseUnit: number
  productionDays: number
  delivery: DeliveryMethod[]
  deliveryFee: number
  tiers: QuantityTier[]
  active: boolean
  /** switched off by an administrator; the company cannot re-enable it */
  moderatedOff?: boolean
}

const l = (ka: string, en: string): L10n => ({ ka, en })

export const categories: Category[] = [
  { id: 'posters', name: l('პოსტერები', 'Posters'), blurb: l('A3-დან A1-მდე, მქრქალ ან პრიალა ქაღალდზე', 'A3 to A1, matte or gloss paper') },
  { id: 'canvas', name: l('ტილოზე ბეჭდვა', 'Canvas prints'), blurb: l('ჩარჩოზე გადაჭიმული, ჩამოსაკიდად მზად', 'Stretched on a frame, ready to hang') },
  { id: 'mugs', name: l('ფინჯნები', 'Mugs'), blurb: l('საჩუქრად ან გუნდისთვის', 'For gifts or for your team') },
  { id: 'stickers', name: l('სტიკერები', 'Stickers'), blurb: l('კონტურზე ამოჭრილი ვინილი', 'Die-cut vinyl') },
  { id: 'notebooks', name: l('ბლოკნოტები', 'Notebooks'), blurb: l('შენი ყდით, შენთვის სასურველი ფურცლით', 'Your cover, your choice of pages') },
  { id: 'business-cards', name: l('სავიზიტო ბარათები', 'Business cards'), blurb: l('სქელი ქაღალდი, სხვადასხვა ფაქტურა', 'Heavy stock, several finishes') },
  { id: 'merch', name: l('ბრენდირებული პროდუქცია', 'Branded merchandise'), blurb: l('ჩანთები და მაისურები', 'Totes and T-shirts') },
]

export const products: Product[] = [
  {
    slug: 'poster',
    category: 'posters',
    art: 'poster',
    name: l('პოსტერი', 'Poster'),
    description: l(
      'შენი ფოტო, ილუსტრაცია ან გრაფიკა მაღალი ხარისხის პოსტერად. აირჩიე ზომა და ქაღალდი, ფასები და ვადები კი რამდენიმე სტამბისთვის ერთად შეადარე.',
      'Your photo, illustration or artwork as a high-quality poster. Choose size and paper, then compare price and production time across printers.',
    ),
    options: [
      {
        id: 'size',
        label: l('ზომა', 'Size'),
        values: [
          { id: 'a3', label: l('A3 · 297×420 მმ', 'A3 · 297×420 mm'), factor: 1, printMm: [297, 420] },
          { id: 'a2', label: l('A2 · 420×594 მმ', 'A2 · 420×594 mm'), factor: 1.6, printMm: [420, 594] },
          { id: 'a1', label: l('A1 · 594×841 მმ', 'A1 · 594×841 mm'), factor: 2.5, printMm: [594, 841] },
        ],
      },
      {
        id: 'paper',
        label: l('ქაღალდი', 'Paper'),
        values: [
          { id: 'matte', label: l('მქრქალი 200 გ', 'Matte 200 gsm'), factor: 1 },
          { id: 'gloss', label: l('პრიალა 200 გ', 'Gloss 200 gsm'), factor: 1.05 },
          { id: 'satin', label: l('პრემიუმ სატინი 250 გ', 'Premium satin 250 gsm'), factor: 1.3 },
        ],
      },
    ],
    minDpi: 150,
    formats: 'PDF, PNG, JPG',
    minQty: 1,
  },
  {
    slug: 'canvas',
    category: 'canvas',
    art: 'canvas',
    name: l('ტილო ჩარჩოზე', 'Stretched canvas'),
    description: l(
      'ბამბის ტილოზე დაბეჭდილი და ხის ჩარჩოზე გადაჭიმული ნამუშევარი. ჩამოსაკიდებელი უკვე დამაგრებულია.',
      'Printed on cotton canvas and stretched over a wooden frame. Arrives with hanging hardware attached.',
    ),
    options: [
      {
        id: 'size',
        label: l('ზომა', 'Size'),
        values: [
          { id: '30x40', label: l('30×40 სმ', '30×40 cm'), factor: 1, printMm: [300, 400] },
          { id: '40x60', label: l('40×60 სმ', '40×60 cm'), factor: 1.55, printMm: [400, 600] },
          { id: '60x90', label: l('60×90 სმ', '60×90 cm'), factor: 2.4, printMm: [600, 900] },
        ],
      },
      {
        id: 'depth',
        label: l('ჩარჩოს სისქე', 'Frame depth'),
        values: [
          { id: '2cm', label: l('2 სმ', '2 cm'), factor: 1 },
          { id: '4cm', label: l('4 სმ, გალერეის სტილი', '4 cm, gallery style'), factor: 1.2 },
        ],
      },
    ],
    minDpi: 120,
    formats: 'PDF, PNG, JPG',
    minQty: 1,
  },
  {
    slug: 'mug',
    category: 'mugs',
    art: 'mug',
    name: l('კერამიკული ფინჯანი', 'Ceramic mug'),
    description: l(
      '330 მლ კერამიკული ფინჯანი შენი დიზაინით, ჭურჭლის სარეცხ მანქანაში რეცხვას უძლებს.',
      '330 ml ceramic mug with your design, dishwasher safe.',
    ),
    options: [
      {
        id: 'type',
        label: l('ტიპი', 'Type'),
        values: [
          { id: 'white', label: l('თეთრი', 'Classic white'), factor: 1, printMm: [200, 90] },
          { id: 'inner', label: l('ფერადი შიგნით', 'Coloured inside'), factor: 1.2, printMm: [200, 90] },
          { id: 'magic', label: l('თერმო (ფერს იცვლის)', 'Heat-reveal'), factor: 1.6, printMm: [200, 90] },
        ],
      },
    ],
    minDpi: 200,
    formats: 'PNG, JPG',
    minQty: 1,
  },
  {
    slug: 'stickers',
    category: 'stickers',
    art: 'stickers',
    name: l('ვინილის სტიკერები', 'Vinyl stickers'),
    description: l(
      'კონტურზე ამოჭრილი წყალგამძლე ვინილის სტიკერები ლეპტოპისთვის, ბოთლისთვის ან შეფუთვისთვის.',
      'Waterproof die-cut vinyl stickers for laptops, bottles or packaging.',
    ),
    options: [
      {
        id: 'size',
        label: l('ზომა', 'Size'),
        values: [
          { id: '5', label: l('5 სმ', '5 cm'), factor: 1, printMm: [50, 50] },
          { id: '8', label: l('8 სმ', '8 cm'), factor: 1.5, printMm: [80, 80] },
          { id: '10', label: l('10 სმ', '10 cm'), factor: 1.9, printMm: [100, 100] },
        ],
      },
      {
        id: 'finish',
        label: l('ზედაპირი', 'Finish'),
        values: [
          { id: 'gloss', label: l('პრიალა', 'Gloss'), factor: 1 },
          { id: 'matte', label: l('მქრქალი', 'Matte'), factor: 1.05 },
        ],
      },
    ],
    minDpi: 300,
    formats: 'PDF, PNG, SVG',
    minQty: 10,
  },
  {
    slug: 'notebook',
    category: 'notebooks',
    art: 'notebook',
    name: l('ბლოკნოტი შენი ყდით', 'Custom notebook'),
    description: l('მაგარყდიანი ბლოკნოტი შენი დიზაინით, 120 ფურცლით.', 'Hardcover notebook with your cover design, 120 pages.'),
    options: [
      {
        id: 'size',
        label: l('ფორმატი', 'Format'),
        values: [
          { id: 'a5', label: l('A5', 'A5'), factor: 1, printMm: [148, 210] },
          { id: 'a6', label: l('A6', 'A6'), factor: 0.75, printMm: [105, 148] },
        ],
      },
      {
        id: 'pages',
        label: l('ფურცლები', 'Pages'),
        values: [
          { id: 'ruled', label: l('ხაზოვანი', 'Ruled'), factor: 1 },
          { id: 'dotted', label: l('წერტილოვანი', 'Dotted'), factor: 1 },
          { id: 'blank', label: l('სუფთა', 'Blank'), factor: 1 },
        ],
      },
    ],
    minDpi: 300,
    formats: 'PDF, PNG',
    minQty: 1,
  },
  {
    slug: 'business-cards',
    category: 'business-cards',
    art: 'cards',
    name: l('სავიზიტო ბარათები', 'Business cards'),
    description: l('90×50 მმ ბარათები სქელ ქაღალდზე, ორმხრივი ბეჭდვით. ფასი 100 ცალიან შეკვრაზეა.', '90×50 mm cards on heavy stock, printed both sides. Priced per pack of 100.'),
    options: [
      {
        id: 'paper',
        label: l('ქაღალდი', 'Paper'),
        values: [
          { id: '350', label: l('350 გ მქრქალი', '350 gsm matte'), factor: 1, printMm: [90, 50] },
          { id: '450', label: l('450 გ soft-touch', '450 gsm soft-touch'), factor: 1.45, printMm: [90, 50] },
        ],
      },
    ],
    minDpi: 300,
    formats: 'PDF',
    minQty: 1,
  },
  {
    slug: 'tote',
    category: 'merch',
    art: 'tote',
    name: l('ბამბის ჩანთა', 'Cotton tote bag'),
    description: l('ბამბის მკვრივი ჩანთა, ერთ ან ორივე მხარეს დაბეჭდილი.', 'Heavy cotton tote, printed on one or both sides.'),
    options: [
      {
        id: 'colour',
        label: l('ფერი', 'Colour'),
        values: [
          { id: 'natural', label: l('ნატურალური', 'Natural'), factor: 1, printMm: [300, 300] },
          { id: 'black', label: l('შავი', 'Black'), factor: 1.1, printMm: [300, 300] },
        ],
      },
      {
        id: 'sides',
        label: l('ბეჭდვა', 'Print'),
        values: [
          { id: 'one', label: l('ერთი მხარე', 'One side'), factor: 1 },
          { id: 'two', label: l('ორივე მხარე', 'Both sides'), factor: 1.5 },
        ],
      },
    ],
    minDpi: 150,
    formats: 'PNG, SVG, PDF',
    minQty: 1,
  },
  {
    slug: 'tshirt',
    category: 'merch',
    art: 'tshirt',
    name: l('მაისური', 'T-shirt'),
    description: l('100% ბამბის მაისური, DTG ბეჭდვით.', '100% cotton T-shirt, direct-to-garment print.'),
    options: [
      {
        id: 'colour',
        label: l('ფერი', 'Colour'),
        values: [
          { id: 'white', label: l('თეთრი', 'White'), factor: 1, printMm: [280, 350] },
          { id: 'black', label: l('შავი', 'Black'), factor: 1.15, printMm: [280, 350] },
        ],
      },
      {
        id: 'size',
        label: l('ზომა', 'Size'),
        values: ['S', 'M', 'L', 'XL', 'XXL'].map((s) => ({ id: s.toLowerCase(), label: l(s, s), factor: s === 'XXL' ? 1.1 : 1 })),
      },
    ],
    minDpi: 150,
    formats: 'PNG, PDF',
    minQty: 1,
  },
]

export const demoCompanies: Company[] = [
  { id: 'demo-a', name: l('დემო სტამბა A', 'Demo Print House A'), city: l('თბილისი', 'Tbilisi'), status: 'approved', categories: ['posters', 'canvas', 'business-cards', 'stickers', 'notebooks'], isDemo: true },
  { isDemo: true, id: 'demo-b', name: l('დემო სტამბა B', 'Demo Print House B'), city: l('თბილისი', 'Tbilisi'), status: 'approved', categories: ['posters', 'mugs', 'merch', 'stickers', 'canvas'] },
  { isDemo: true, id: 'demo-c', name: l('დემო სტამბა C', 'Demo Print House C'), city: l('ბათუმი', 'Batumi'), status: 'approved', categories: ['posters', 'canvas', 'mugs', 'notebooks', 'business-cards', 'merch'] },
  { isDemo: true, id: 'demo-d', name: l('დემო სტამბა D', 'Demo Print House D'), city: l('ქუთაისი', 'Kutaisi'), status: 'approved', categories: ['posters', 'stickers', 'business-cards', 'mugs'] },
  { isDemo: true, id: 'demo-e', name: l('დემო სტამბა E', 'Demo Print House E'), city: l('რუსთავი', 'Rustavi'), status: 'pending', categories: ['posters', 'merch'] },
]

const tiersStd: QuantityTier[] = [
  { minQty: 10, discountBps: 500 },
  { minQty: 50, discountBps: 1000 },
  { minQty: 100, discountBps: 1500 },
]
const tiersBulk: QuantityTier[] = [
  { minQty: 50, discountBps: 800 },
  { minQty: 200, discountBps: 1500 },
]

// [companyId, productSlug, baseUnit tetri, productionDays, delivery, deliveryFee]
const rows: [string, string, number, number, DeliveryMethod[], number][] = [
  ['demo-a', 'poster', 2400, 2, ['pickup', 'courier'], 800],
  ['demo-b', 'poster', 2150, 3, ['pickup', 'company_delivery'], 600],
  ['demo-c', 'poster', 1990, 4, ['courier'], 1200],
  ['demo-d', 'poster', 2600, 1, ['pickup', 'courier'], 900],
  ['demo-a', 'canvas', 6900, 4, ['pickup', 'courier'], 1000],
  ['demo-b', 'canvas', 7400, 3, ['company_delivery'], 700],
  ['demo-c', 'canvas', 6400, 5, ['courier'], 1500],
  ['demo-b', 'mug', 2200, 2, ['pickup', 'company_delivery'], 600],
  ['demo-c', 'mug', 1950, 3, ['courier'], 1200],
  ['demo-d', 'mug', 2400, 1, ['pickup'], 0],
  ['demo-a', 'stickers', 120, 3, ['pickup', 'courier'], 800],
  ['demo-b', 'stickers', 140, 2, ['pickup', 'company_delivery'], 600],
  ['demo-d', 'stickers', 110, 4, ['courier'], 900],
  ['demo-a', 'notebook', 2900, 5, ['pickup', 'courier'], 800],
  ['demo-c', 'notebook', 2700, 6, ['courier'], 1200],
  ['demo-a', 'business-cards', 4500, 2, ['pickup', 'courier'], 800],
  ['demo-c', 'business-cards', 3900, 3, ['courier'], 1200],
  ['demo-d', 'business-cards', 4200, 1, ['pickup', 'courier'], 900],
  ['demo-b', 'tote', 2500, 4, ['pickup', 'company_delivery'], 600],
  ['demo-c', 'tote', 2350, 5, ['courier'], 1200],
  ['demo-b', 'tshirt', 3400, 4, ['pickup', 'company_delivery'], 600],
  ['demo-c', 'tshirt', 3100, 5, ['courier'], 1200],
  ['demo-e', 'poster', 2050, 3, ['pickup'], 0],
]

export const demoOfferings: Offering[] = rows.map(([companyId, productSlug, baseUnit, productionDays, delivery, deliveryFee]) => ({
  id: `${companyId}:${productSlug}`,
  companyId,
  productSlug,
  baseUnit,
  productionDays,
  delivery,
  deliveryFee,
  tiers: productSlug === 'stickers' ? tiersBulk : tiersStd,
  active: true,
}))

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug)
export const categoryById = (id: string) => categories.find((c) => c.id === id)

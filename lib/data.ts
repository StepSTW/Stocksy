export interface Product {
  id: number
  name: string
  sku: string
  cat: string
  price: number
  cost: number
  stock: number
  min: number
  unit: string
}

export const products: Product[] = [
  { id: 1, name: 'Aceite Motor 10W40 1L', sku: 'ACE-10W40-1L', cat: 'Aceites', price: 8500, cost: 5200, stock: 45, min: 10, unit: 'litro' },
  { id: 2, name: 'Aceite Motor 20W50 4L', sku: 'ACE-20W50-4L', cat: 'Aceites', price: 28000, cost: 18000, stock: 22, min: 5, unit: 'galón' },
  { id: 3, name: 'Filtro Aceite Toyota', sku: 'FIL-ACE-TOY', cat: 'Filtros', price: 4500, cost: 2800, stock: 30, min: 8, unit: 'unidad' },
  { id: 4, name: 'Filtro Aire Honda Civic', sku: 'FIL-AIR-HON', cat: 'Filtros', price: 7200, cost: 4500, stock: 15, min: 5, unit: 'unidad' },
  { id: 5, name: 'Pastillas Freno Del.', sku: 'FRE-PAS-DEL', cat: 'Frenos', price: 18000, cost: 11000, stock: 12, min: 4, unit: 'juego' },
  { id: 6, name: 'Batería 12V 60Ah', sku: 'ELE-BAT-60A', cat: 'Electricidad', price: 65000, cost: 42000, stock: 6, min: 2, unit: 'unidad' },
  { id: 7, name: 'Líquido Frenos DOT4', sku: 'FRE-LIQ-DOT', cat: 'Frenos', price: 5500, cost: 3200, stock: 18, min: 6, unit: 'litro' },
  { id: 8, name: 'Amortiguador Del.', sku: 'SUS-AMO-DEL', cat: 'Suspensión', price: 42000, cost: 28000, stock: 0, min: 2, unit: 'unidad' },
  { id: 9, name: 'Bujías NGK (x4)', sku: 'ELE-BUJ-NGK', cat: 'Electricidad', price: 12000, cost: 7500, stock: 3, min: 5, unit: 'juego' },
]

export interface CartItem {
  id: number
  name: string
  price: number
  cost: number
  qty: number
  max: number
  unit: string
}

export function formatCurrency(n: number): string {
  return '₡' + Math.round(n).toLocaleString('es')
}

export function calculateMargin(price: number, cost: number): string {
  return (((price - cost) / price) * 100).toFixed(1)
}

// Static chart data to avoid hydration mismatch
export const chartData = [
  { rev: 85000, profit: 34000 },
  { rev: 72000, profit: 29000 },
  { rev: 95000, profit: 42000 },
  { rev: 68000, profit: 27000 },
  { rev: 110000, profit: 49000 },
  { rev: 88000, profit: 35000 },
  { rev: 75000, profit: 30000 },
  { rev: 92000, profit: 41000 },
  { rev: 65000, profit: 26000 },
  { rev: 105000, profit: 47000 },
  { rev: 78000, profit: 31000 },
  { rev: 98000, profit: 44000 },
  { rev: 82000, profit: 33000 },
  { rev: 115000, profit: 52000 },
  { rev: 70000, profit: 28000 },
  { rev: 90000, profit: 36000 },
  { rev: 85000, profit: 38000 },
  { rev: 100000, profit: 45000 },
]

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatCurrency(value) {
  const n = Number(value || 0)
  return currencyFormatter.format(n)
}

export function formatSigned(value) {
  const n = Number(value || 0)
  const sign = n > 0 ? '+' : ''
  return `${sign}${currencyFormatter.format(n)}`
}

export function formatDate(value) {
  if (!value) return ''
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function balanceTone(balance) {
  if (balance > 0.01) return 'pos'
  if (balance < -0.01) return 'neg'
  return 'zero'
}

export const CATEGORIES = [
  'Food',
  'Groceries',
  'Rent',
  'Utilities',
  'Transport',
  'Stay',
  'Entertainment',
  'Shopping',
  'Other',
]

export const CATEGORY_ICONS = {
  Food: '🍽️',
  Groceries: '🛒',
  Rent: '🏠',
  Utilities: '💡',
  Transport: '🚕',
  Stay: '🏨',
  Entertainment: '🎬',
  Shopping: '🛍️',
  Other: '💳',
}

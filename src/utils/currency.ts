const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const weightFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatCurrency(amount: number): string {
  return inrFormatter.format(amount)
}

export function formatNumber(value: number): string {
  return weightFormatter.format(value)
}

export function formatWeight(kg: number): string {
  return `${weightFormatter.format(kg)} KG`
}

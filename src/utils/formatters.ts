import { format, parseISO } from 'date-fns'

export function formatDate(value?: string) {
  if (!value) return 'Date not recorded'
  const date = parseISO(value)
  return Number.isNaN(date.getTime()) ? value : format(date, 'MMM d, yyyy')
}

export function shortDate(value?: string) {
  if (!value) return ''
  const date = parseISO(value)
  return Number.isNaN(date.getTime()) ? value : format(date, 'MMM d')
}

export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

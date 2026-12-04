import { merchantById } from "@/data/merchants"
import { Payment } from "@/data/types"
import { formatMoney } from "./money"

/**
 * CSV export for the payments table.
 *
 * Ops picks the columns. The card last four is left out unless asked for,
 * so a file can go to a merchant without being cleaned up by hand.
 */

export const EXPORT_COLUMNS = [
  "id",
  "created_at",
  "merchant",
  "description",
  "status",
  "method",
  "card_brand",
  "last4",
  "amount",
  "currency",
] as const

export type ExportColumn = (typeof EXPORT_COLUMNS)[number]

export const DEFAULT_EXPORT_COLUMNS: readonly ExportColumn[] =
  EXPORT_COLUMNS.filter((column) => column !== "last4")

function isExportColumn(value: string): value is ExportColumn {
  return (EXPORT_COLUMNS as readonly string[]).includes(value)
}

/**
 * Reads the comma-separated `columns` parameter, keeping the requested order.
 * Absent means the default set. Empty or unknown names return null, so the
 * caller rejects the request instead of writing a file nobody asked for.
 */
export function parseExportColumns(
  raw: string | null,
): readonly ExportColumn[] | null {
  if (raw === null) return DEFAULT_EXPORT_COLUMNS
  const names = raw.split(",")
  if (!names.every(isExportColumn)) return null
  return Array.from(new Set(names))
}

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function cell(payment: Payment, column: ExportColumn): string {
  switch (column) {
    case "id":
      return payment.id
    case "created_at":
      return payment.createdAt
    case "merchant":
      return merchantById(payment.merchantId)?.name ?? payment.merchantId
    case "description":
      return payment.description
    case "status":
      return payment.status
    case "method":
      return payment.method
    case "card_brand":
      return payment.cardBrand ?? ""
    case "last4":
      return payment.last4 ?? ""
    case "amount":
      return formatMoney(payment.amount, payment.currency)
    case "currency":
      return payment.currency
  }
}

export function toCsv(
  payments: Payment[],
  columns: readonly ExportColumn[] = EXPORT_COLUMNS,
): string {
  const header = columns.join(",")
  const rows = payments.map((payment) =>
    columns.map((column) => escapeCell(cell(payment, column))).join(","),
  )
  return [header, ...rows].join("\n")
}

/** `scope` ends up in a header, so pass only values from an allowlist. */
export function exportFilename(date = new Date(), scope?: string): string {
  const prefix = scope ? `payments-${scope}` : "payments"
  return `${prefix}-${date.toISOString().slice(0, 10)}.csv`
}

import { filterPayments, parseFilters, sortPayments } from "@/data/queries"
import { PaymentFilters } from "@/data/types"
import { exportFilename, parseExportColumns, toCsv } from "@/lib/csv"
import { NextRequest, NextResponse } from "next/server"

/** Names the rows in the file. Built from parsed filters, never raw input. */
function filenameScope(filters: PaymentFilters): string {
  if (filters.status && filters.status !== "all") return filters.status
  const narrowed =
    filters.merchantId || filters.search || filters.from || filters.to
  return narrowed ? "filtered" : "all"
}

/**
 * Exports payments as CSV. `columns` picks and orders the columns, `scope`
 * picks the current filter (default) or all payments.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams

  const columns = parseExportColumns(params.get("columns"))
  if (!columns) {
    return NextResponse.json(
      { error: "Choose at least one valid column." },
      { status: 400 },
    )
  }

  const scope = params.get("scope") ?? "current"
  if (scope !== "current" && scope !== "all") {
    return NextResponse.json(
      { error: "Scope must be current or all." },
      { status: 400 },
    )
  }

  const parsed = parseFilters(params)
  const filters: PaymentFilters =
    scope === "all"
      ? { sort: parsed.sort, direction: parsed.direction }
      : parsed
  const rows = sortPayments(
    filterPayments(filters),
    filters.sort,
    filters.direction,
  )

  return new Response(toCsv(rows, columns), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${exportFilename(new Date(), filenameScope(filters))}"`,
    },
  })
}

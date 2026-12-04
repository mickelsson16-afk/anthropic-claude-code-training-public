"use client"

import { Button } from "@/components/Button"
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Drawer"
import {
  DEFAULT_EXPORT_COLUMNS,
  EXPORT_COLUMNS,
  ExportColumn,
} from "@/lib/csv"
import { Download } from "lucide-react"
import { useState } from "react"

const COLUMN_LABELS: Record<ExportColumn, string> = {
  id: "Payment ID",
  created_at: "Created at (UTC)",
  merchant: "Merchant",
  description: "Description",
  status: "Status",
  method: "Method",
  card_brand: "Card brand",
  last4: "Card last four",
  amount: "Amount",
  currency: "Currency",
}

type Scope = "current" | "all"

export function ExportDialog({
  query,
  currentCount,
  totalCount,
}: {
  query: string
  currentCount: number
  totalCount: number
}) {
  const [selected, setSelected] = useState(DEFAULT_EXPORT_COLUMNS)
  const [scope, setScope] = useState<Scope>("current")

  const toggle = (column: ExportColumn) =>
    setSelected(
      EXPORT_COLUMNS.filter((c) =>
        c === column ? !selected.includes(c) : selected.includes(c),
      ),
    )

  const params = new URLSearchParams(query)
  params.delete("page")
  params.set("scope", scope)
  params.set("columns", selected.join(","))

  const rowCount = scope === "all" ? totalCount : currentCount
  const scopes: { value: Scope; label: string; count: number }[] = [
    { value: "current", label: "Current filter", count: currentCount },
    { value: "all", label: "All payments", count: totalCount },
  ]
  const downloadIcon = (
    <Download className="-ml-0.5 size-4 shrink-0" aria-hidden="true" />
  )

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="secondary" className="w-full gap-2 py-1.5 sm:w-fit">
          {downloadIcon}
          Export
        </Button>
      </DrawerTrigger>
      <DrawerContent className="sm:max-w-md">
        <DrawerHeader>
          <DrawerTitle>Export payments</DrawerTitle>
          <DrawerDescription className="text-sm">
            Choose which rows and columns go into the CSV file.
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="space-y-6 text-sm text-gray-900 dark:text-gray-50">
          <fieldset className="space-y-2">
            <legend className="mb-2 font-medium">Scope</legend>
            {scopes.map((option) => (
              <label key={option.value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="scope"
                  value={option.value}
                  checked={scope === option.value}
                  onChange={() => setScope(option.value)}
                />
                {option.label} ({option.count.toLocaleString("en-US")} rows)
              </label>
            ))}
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-2 font-medium">Columns</legend>
            {EXPORT_COLUMNS.map((column) => (
              <label key={column} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected.includes(column)}
                  onChange={() => toggle(column)}
                />
                {COLUMN_LABELS[column]}
              </label>
            ))}
          </fieldset>
        </DrawerBody>
        <DrawerFooter className="items-center gap-2 sm:justify-between">
          <p className="text-sm text-gray-500" aria-live="polite">
            {selected.length === 0
              ? "Select at least one column."
              : `${rowCount.toLocaleString("en-US")} rows will be exported.`}
          </p>
          <div className="flex gap-2">
            <DrawerClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DrawerClose>
            {selected.length === 0 ? (
              <Button className="gap-2" disabled>
                {downloadIcon}
                Download
              </Button>
            ) : (
              <Button className="gap-2" asChild>
                <a href={`/api/payments/export?${params.toString()}`}>
                  {downloadIcon}
                  Download
                </a>
              </Button>
            )}
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

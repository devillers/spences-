"use client"

export function FiltersBar({
  from,
  to,
  onChangeFrom,
  onChangeTo,
  onRefresh
}: {
  from: string
  to: string
  onChangeFrom: (v: string) => void
  onChangeTo: (v: string) => void
  onRefresh: () => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Du</div>
          <input
            value={from}
            onChange={(e) => onChangeFrom(e.target.value)}
            type="date"
            className="rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Au</div>
          <input
            value={to}
            onChange={(e) => onChangeTo(e.target.value)}
            type="date"
            className="rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
      </div>
      <button onClick={onRefresh} className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50">
        Rafraîchir
      </button>
    </div>
  )
}


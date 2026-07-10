import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, User, Building2, BedDouble, ClipboardList, Layers } from 'lucide-react'
import { useGlobalSearch } from '@/hooks/useSearch'
import type { SearchResult } from '@/types'

const ICONS: Record<SearchResult['type'], typeof User> = {
  patient: User,
  encounter: ClipboardList,
  hospital: Building2,
  ward: Layers,
  bed: BedDouble,
}

function resultLink(result: SearchResult): string {
  switch (result.type) {
    case 'patient':
      return `/patients/${result.id}`
    case 'encounter':
      return `/admissions?encounter_id=${result.id}`
    case 'hospital':
      return `/hospitals?hospital_id=${result.id}`
    case 'ward':
      return `/beds?ward_id=${result.id}`
    case 'bed':
      return `/beds?bed_id=${result.id}`
    default:
      return '/dashboard'
  }
}

export function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300)
    return () => clearTimeout(t)
  }, [query])

  const { data: results, isFetching } = useGlobalSearch(debounced)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleSelect(result: SearchResult) {
    setOpen(false)
    setQuery('')
    navigate(resultLink(result))
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search patients, hospitals, beds…"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:focus:bg-slate-700"
        />
      </div>

      {open && debounced.trim().length > 1 && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          {isFetching ? (
            <p className="p-4 text-sm text-slate-500 dark:text-slate-400">Searching…</p>
          ) : !results || results.length === 0 ? (
            <p className="p-4 text-sm text-slate-500 dark:text-slate-400">No results for "{debounced}"</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((result) => {
                const Icon = ICONS[result.type] ?? Search
                return (
                  <li key={`${result.type}-${result.id}`}>
                    <button
                      onClick={() => handleSelect(result)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700/50"
                    >
                      <Icon size={16} className="shrink-0 text-slate-400" />
                      <span className="flex-1 truncate">
                        <span className="font-medium text-slate-700 dark:text-slate-200">{result.label}</span>
                        {result.subtitle && (
                          <span className="ml-2 text-xs text-slate-400">{result.subtitle}</span>
                        )}
                      </span>
                      <span className="text-xs capitalize text-slate-400">{result.type}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

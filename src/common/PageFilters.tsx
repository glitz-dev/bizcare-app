// PageFilters.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState, type ReactNode } from "react";
import {
  Search,
  SlidersHorizontal,
  CalendarDays,
  Package,
  X,
  Check,
  ChevronsUpDown,
} from "lucide-react";

interface PageFiltersProps {
  fromDate: string;
  setFromDate: (value: string) => void;
  toDate: string;
  setToDate: (value: string) => void;
  selectedItem: string;
  setSelectedItem: (value: string) => void;
  items: any[];
  itemsLoading: boolean;
  loading: boolean;
  onSearch: () => void;
  // Optional — defaults keep the original "Item" behaviour for other pages
  label?: string;
  icon?: ReactNode;
  idKey?: string;
  nameKey?: string;
}

export function PageFilters({
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  selectedItem,
  setSelectedItem,
  items,
  itemsLoading,
  loading,
  onSearch,
  label = "Item",
  icon,
  idKey = "ItemID",
  nameKey = "ItemName",
}: PageFiltersProps) {
  const [itemOpen, setItemOpen] = useState(false);
  const lowerLabel = label.toLowerCase();
  const selectedItemName = items.find(
    (item) => String(item[idKey]) === selectedItem
  )?.[nameKey];

  return (
    <div className="bg-white dark:bg-[#161b22] rounded-xl border border-slate-100 dark:border-[#30363d] shadow-sm px-4 py-3">
      <div className="grid gap-3 items-end" style={{ gridTemplateColumns: "1fr 1fr 2fr auto" }}>
        {/* From Date - Calendar Picker */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <CalendarDays size={10} /> From Date
          </label>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-8 text-sm border-slate-200 dark:border-[#30363d] dark:bg-[#0d1117] dark:text-slate-200 dark:[color-scheme:dark] rounded-lg w-full"
          />
        </div>

        {/* To Date - Calendar Picker */}
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <CalendarDays size={10} /> To Date
          </label>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-8 text-sm border-slate-200 dark:border-[#30363d] dark:bg-[#0d1117] dark:text-slate-200 dark:[color-scheme:dark] rounded-lg w-full"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
            {icon ?? <Package size={10} />} {label}
          </label>
          <div className="relative">
            <Popover open={itemOpen} onOpenChange={setItemOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  role="combobox"
                  aria-expanded={itemOpen}
                  className="flex h-8 w-full items-center justify-between rounded-lg border border-slate-200 dark:border-[#30363d] bg-white dark:bg-[#0d1117] px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#004687]/30 dark:focus-visible:ring-[#58a6ff]/30"
                >
                  <span
                    className={`truncate ${selectedItemName ? "text-slate-900 dark:text-slate-200" : "text-slate-500"}`}
                  >
                    {selectedItemName ?? `Select ${label}`}
                  </span>
                  <ChevronsUpDown size={14} className="shrink-0 text-slate-400" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-[var(--radix-popover-trigger-width)] p-0 dark:bg-[#161b22] dark:border-[#30363d]"
              >
                <Command className="dark:bg-[#161b22]">
                  <CommandInput placeholder={`Search ${lowerLabel}...`} className="h-8 text-sm dark:text-slate-200" />
                  <CommandList>
                    {itemsLoading ? (
                      <div className="py-6 text-center text-xs text-slate-400">
                        Loading {lowerLabel}s...
                      </div>
                    ) : (
                      <>
                        <CommandEmpty className="py-6 text-center text-xs text-slate-400">
                          No {lowerLabel}s found.
                        </CommandEmpty>
                        <CommandGroup>
                          {items.map((item) => (
                            <CommandItem
                              key={item[idKey]}
                              value={`${item[nameKey]} ${item[idKey]}`}
                              onSelect={() => {
                                setSelectedItem(String(item[idKey]));
                                setItemOpen(false);
                              }}
                              className="text-sm dark:text-slate-200"
                            >
                              <Check
                                size={14}
                                className={`mr-2 ${
                                  selectedItem === String(item[idKey])
                                    ? "opacity-100 text-[#004687] dark:text-[#58a6ff]"
                                    : "opacity-0"
                                }`}
                              />
                              {item[nameKey]}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {selectedItem && (
              <button
                type="button"
                aria-label={`Clear ${lowerLabel}`}
                onClick={() => setSelectedItem("")}
                className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Search & Advanced */}
        <div className="flex items-center gap-2">
          <Button
            onClick={onSearch}
            disabled={loading}
            className="h-8 px-4 bg-[#004687] hover:bg-[#003a70] dark:bg-[#58a6ff] dark:hover:bg-[#79b8ff] text-white dark:text-black text-xs rounded-lg gap-1.5 shadow-none whitespace-nowrap cursor-pointer"
          >
            <Search size={12} /> {loading ? "Searching…" : "Search"}
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg border-slate-200 dark:border-[#30363d] dark:bg-transparent text-slate-500 dark:text-slate-400 hover:text-[#004687] dark:hover:text-[#58a6ff] dark:hover:bg-[#1c2432]"
              >
                <SlidersHorizontal size={13} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              Advanced filters
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

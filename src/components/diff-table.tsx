"use client";

import { useState } from "react";
import { RevealButton, SecretValue } from "@/components/secret-value";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRevealed } from "@/hooks/use-revealed";
import type { DiffRow, DiffStatus } from "@/lib/env-diff";

const STATUS: Record<
  DiffStatus,
  { label: string; row: string; badge: string }
> = {
  added: {
    label: "Added",
    row: "bg-emerald-500/10 hover:bg-emerald-500/15",
    badge: "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300",
  },
  removed: {
    label: "Removed",
    row: "bg-red-500/10 hover:bg-red-500/15",
    badge: "bg-red-600/15 text-red-800 dark:text-red-300",
  },
  changed: {
    label: "Changed",
    row: "bg-amber-500/10 hover:bg-amber-500/15",
    badge: "bg-amber-600/15 text-amber-900 dark:text-amber-300",
  },
  unchanged: {
    label: "Unchanged",
    row: "",
    badge: "bg-muted text-muted-foreground",
  },
};

type Filter = "differences" | "all" | DiffStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "differences", label: "Differences" },
  { value: "added", label: "Added" },
  { value: "removed", label: "Removed" },
  { value: "changed", label: "Changed" },
  { value: "unchanged", label: "Unchanged" },
  { value: "all", label: "All" },
];

function matches(row: DiffRow, filter: Filter): boolean {
  if (filter === "all") return true;
  if (filter === "differences") return row.status !== "unchanged";
  return row.status === filter;
}

export function DiffTable({
  rows,
  fromName,
  toName,
}: {
  rows: DiffRow[];
  fromName: string;
  toName: string;
}) {
  const [filter, setFilter] = useState<Filter>("differences");
  const [search, setSearch] = useState("");
  const reveal = useRevealed(rows.map((row) => row.key));
  const query = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) => matches(row, filter) && row.key.toLowerCase().includes(query),
  );
  const identical = rows.every((row) => row.status === "unchanged");

  return (
    <div className="grid gap-4">
      <div
        role="group"
        aria-label="Filter by status"
        className="flex flex-wrap gap-2"
      >
        {FILTERS.map(({ value, label }) => (
          <Button
            key={value}
            variant={filter === value ? "default" : "outline"}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
            <span className="tabular-nums opacity-70">
              {rows.filter((row) => matches(row, value)).length}
            </span>
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <Input
          type="search"
          placeholder="Search keys"
          aria-label="Search keys"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-64"
        />
        <Button variant="outline" onClick={reveal.toggleAll}>
          {reveal.allRevealed ? "Hide all values" : "Show all values"}
        </Button>
      </div>
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Key</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="max-w-60 truncate">{fromName}</TableHead>
              <TableHead className="max-w-60 truncate">{toName}</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => {
              const status = STATUS[row.status];
              const revealed = reveal.isRevealed(row.key);
              return (
                <TableRow key={row.key} className={status.row}>
                  <TableCell className="font-mono font-medium">
                    {row.key}
                  </TableCell>
                  <TableCell>
                    <Badge className={status.badge}>{status.label}</Badge>
                  </TableCell>
                  <TableCell className="min-w-40 whitespace-normal">
                    <SecretValue value={row.from} revealed={revealed} />
                  </TableCell>
                  <TableCell className="min-w-40 whitespace-normal">
                    <SecretValue value={row.to} revealed={revealed} />
                  </TableCell>
                  <TableCell>
                    <RevealButton
                      name={row.key}
                      revealed={revealed}
                      onClick={() => reveal.toggle(row.key)}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
            {visible.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  {identical && filter === "differences"
                    ? "These versions have the same keys and values."
                    : "No keys match this filter."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

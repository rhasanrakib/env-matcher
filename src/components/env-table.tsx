"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { RevealButton, SecretValue } from "@/components/secret-value";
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

export function EnvTable({
  entries,
}: {
  entries: { key: string; value: string }[];
}) {
  const [search, setSearch] = useState("");
  const reveal = useRevealed(entries.map((entry) => entry.key));
  const query = search.trim().toLowerCase();
  const visible = entries.filter(({ key }) =>
    key.toLowerCase().includes(query),
  );

  return (
    <div className="grid gap-4">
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
              <TableHead>Value</TableHead>
              <TableHead className="w-20">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(({ key, value }) => (
              <TableRow key={key}>
                <TableCell className="font-mono font-medium">{key}</TableCell>
                <TableCell className="min-w-48 whitespace-normal">
                  <SecretValue
                    value={value}
                    revealed={reveal.isRevealed(key)}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <RevealButton
                      name={key}
                      revealed={reveal.isRevealed(key)}
                      onClick={() => reveal.toggle(key)}
                    />
                    <CopyButton text={value} label={`Copy value of ${key}`} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {visible.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="h-24 text-center text-muted-foreground"
                >
                  No keys match your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

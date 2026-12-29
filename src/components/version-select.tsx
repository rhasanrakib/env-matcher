"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type VersionOption = { id: string; name: string; isDefault: boolean };

export function VersionSelect({
  id,
  versions,
  value,
  placeholder = "Choose a version",
  disabled,
  onChange,
}: {
  id: string;
  versions: VersionOption[];
  value: string | null;
  placeholder?: string;
  disabled?: boolean;
  onChange: (id: string) => void;
}) {
  const items = versions.map((version) => ({
    value: version.id,
    label: version.isDefault ? `${version.name} (default)` : version.name,
  }));
  return (
    <Select
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(next) => next && onChange(next)}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

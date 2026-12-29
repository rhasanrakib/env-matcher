import { parse } from "dotenv";

export type EnvMap = Record<string, string>;
export type DiffStatus = "added" | "removed" | "changed" | "unchanged";

/** `from` / `to` are undefined when the key is missing on that side. */
export type DiffRow = {
  key: string;
  status: DiffStatus;
  from?: string;
  to?: string;
};

/** Parses with dotenv, so quotes, comments and repeated keys work as in real apps. */
export function parseEnv(content: string): EnvMap {
  return parse(content);
}

export function diffEnv(from: EnvMap, to: EnvMap): DiffRow[] {
  const keys = [...new Set([...Object.keys(from), ...Object.keys(to)])].sort();
  return keys.map((key) => {
    const inFrom = Object.hasOwn(from, key);
    const inTo = Object.hasOwn(to, key);
    if (!inFrom) return { key, status: "added", to: to[key] };
    if (!inTo) return { key, status: "removed", from: from[key] };
    return {
      key,
      status: from[key] === to[key] ? "unchanged" : "changed",
      from: from[key],
      to: to[key],
    };
  });
}

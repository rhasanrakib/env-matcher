import { describe, expect, it } from "vitest";
import { diffEnv, parseEnv } from "@/lib/env-diff";

const diff = (from: string, to: string) =>
  diffEnv(parseEnv(from), parseEnv(to));

describe("diffEnv", () => {
  it("reports added, removed, changed and unchanged keys, sorted by key", () => {
    expect(diff("SAME=1\nOLD=x\nPORT=80", "PORT=443\nNEW=y\nSAME=1")).toEqual([
      { key: "NEW", status: "added", to: "y" },
      { key: "OLD", status: "removed", from: "x" },
      { key: "PORT", status: "changed", from: "80", to: "443" },
      { key: "SAME", status: "unchanged", from: "1", to: "1" },
    ]);
  });

  it("treats an empty value as set, not missing", () => {
    expect(diff("A=", "A=1")).toEqual([
      { key: "A", status: "changed", from: "", to: "1" },
    ]);
    expect(diff("", "A=")).toEqual([{ key: "A", status: "added", to: "" }]);
  });

  it("ignores quoting, comments and order", () => {
    const rows = diff(
      "# note\nA=one\nB=two # why",
      "B='two'\nexport A=\"one\"",
    );
    expect(rows.map((row) => row.status)).toEqual(["unchanged", "unchanged"]);
  });

  it("compares multi-line values and Windows line endings", () => {
    expect(diff('K="a\nb"', 'K="a\nc"')[0].status).toBe("changed");
    expect(diff("A=1\r\nB=2\r\n", "A=1\nB=2\n").map((r) => r.status)).toEqual([
      "unchanged",
      "unchanged",
    ]);
  });

  it("uses the last value of a repeated key", () => {
    expect(diff("A=1\nA=2", "A=2")[0].status).toBe("unchanged");
  });

  it("handles keys that match built-in object properties", () => {
    expect(diff("", "constructor=x")).toEqual([
      { key: "constructor", status: "added", to: "x" },
    ]);
  });
});

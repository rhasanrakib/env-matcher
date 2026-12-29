import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt } from "@/lib/crypto";

const newKey = () => randomBytes(32).toString("base64");

describe("crypto", () => {
  beforeEach(() => vi.stubEnv("ENV_ENCRYPTION_KEY", newKey()));

  it("round-trips text, including unicode and empty content", () => {
    for (const text of ["A=1\nB='দুই'\n", ""]) {
      expect(decrypt(encrypt(text, "id"), "id")).toBe(text);
    }
  });

  it("gives different output each time and never contains the plaintext", () => {
    const first = encrypt("SECRET=hunter2", "id");
    expect(first).not.toBe(encrypt("SECRET=hunter2", "id"));
    expect(first).not.toContain("hunter2");
  });

  it("rejects tampered content", () => {
    const parts = encrypt("A=1", "id").split(".");
    const body = Buffer.from(parts[3], "base64");
    body[0] ^= 1;
    parts[3] = body.toString("base64");
    expect(() => decrypt(parts.join("."), "id")).toThrow();
  });

  it("rejects a different version id", () => {
    expect(() => decrypt(encrypt("A=1", "one"), "two")).toThrow();
  });

  it("rejects a different key", () => {
    const payload = encrypt("A=1", "id");
    vi.stubEnv("ENV_ENCRYPTION_KEY", newKey());
    expect(() => decrypt(payload, "id")).toThrow();
  });

  it("rejects a missing or short key", () => {
    vi.stubEnv("ENV_ENCRYPTION_KEY", "");
    expect(() => encrypt("A=1", "id")).toThrow(/not set/);
    vi.stubEnv("ENV_ENCRYPTION_KEY", "c2hvcnQ=");
    expect(() => encrypt("A=1", "id")).toThrow(/32 bytes/);
  });
});

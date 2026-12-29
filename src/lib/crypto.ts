import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { requireEnv } from "@/lib/env";

const ALGORITHM = "aes-256-gcm";
const FORMAT = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

function getKey(): Buffer {
  const key = Buffer.from(requireEnv("ENV_ENCRYPTION_KEY"), "base64");
  if (key.length !== 32) {
    throw new Error("ENV_ENCRYPTION_KEY must be 32 bytes, base64 encoded.");
  }
  return key;
}

/**
 * `context` is authenticated but not stored. The same value is needed to
 * decrypt, so a block copied onto another record will not open there.
 */
export function encrypt(plaintext: string, context: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv, {
    authTagLength: TAG_BYTES,
  });
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  return [FORMAT, iv, cipher.getAuthTag(), body]
    .map((part) => (typeof part === "string" ? part : part.toString("base64")))
    .join(".");
}

export function decrypt(payload: string, context: string): string {
  const [format, iv, tag, body] = payload.split(".");
  if (format !== FORMAT || !iv || !tag || body === undefined) {
    throw new Error("Unknown encrypted content format.");
  }
  const decipher = createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(iv, "base64"),
    { authTagLength: TAG_BYTES },
  );
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(body, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

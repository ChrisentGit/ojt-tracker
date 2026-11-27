import bcrypt from "bcryptjs";
import { beforeAll, describe, expect, it } from "vitest";
import {
  decodePasswordHash,
  encodePasswordHash,
  verifyCredentials,
  type CredentialConfig,
} from "@/lib/auth-credentials";

let config: CredentialConfig;

beforeAll(async () => {
  // Low cost factor keeps the test fast; the real script uses 12.
  config = { email: "Me@Example.com", passwordHash: await bcrypt.hash("correct horse", 4) };
});

describe("verifyCredentials", () => {
  it("accepts the configured email and password", async () => {
    expect(await verifyCredentials({ email: "me@example.com", password: "correct horse" }, config)).toBe(true);
  });

  it("ignores email case and surrounding spaces", async () => {
    expect(await verifyCredentials({ email: "  ME@EXAMPLE.COM ", password: "correct horse" }, config)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    expect(await verifyCredentials({ email: "me@example.com", password: "wrong" }, config)).toBe(false);
  });

  it("rejects a wrong email even with the right password", async () => {
    expect(await verifyCredentials({ email: "other@example.com", password: "correct horse" }, config)).toBe(false);
  });

  it("accepts a base64-encoded hash (the format hash-password prints)", async () => {
    const encoded = { ...config, passwordHash: encodePasswordHash(config.passwordHash!) };
    expect(encoded.passwordHash).not.toContain("$");
    expect(await verifyCredentials({ email: "me@example.com", password: "correct horse" }, encoded)).toBe(true);
    expect(await verifyCredentials({ email: "me@example.com", password: "wrong" }, encoded)).toBe(false);
  });

  it("rejects everything when env is not configured", async () => {
    const input = { email: "me@example.com", password: "correct horse" };
    expect(await verifyCredentials(input, { email: undefined, passwordHash: config.passwordHash })).toBe(false);
    expect(await verifyCredentials(input, { email: config.email, passwordHash: undefined })).toBe(false);
    expect(await verifyCredentials(input, { email: "", passwordHash: "" })).toBe(false);
  });
});

describe("decodePasswordHash", () => {
  const raw = "$2b$12$" + "a".repeat(53);

  it("passes a raw bcrypt hash through", () => {
    expect(decodePasswordHash(raw)).toBe(raw);
  });

  it("decodes a base64-encoded hash", () => {
    expect(decodePasswordHash(encodePasswordHash(raw))).toBe(raw);
    expect(decodePasswordHash(`  ${encodePasswordHash(raw)}\n`)).toBe(raw);
  });

  it("returns null for empty, garbage, or a hash mangled by $ expansion", () => {
    expect(decodePasswordHash(undefined)).toBeNull();
    expect(decodePasswordHash("")).toBeNull();
    expect(decodePasswordHash("not-a-hash")).toBeNull();
    expect(decodePasswordHash(encodePasswordHash("hello world"))).toBeNull();
  });
});

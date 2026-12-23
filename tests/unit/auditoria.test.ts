import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: () => ({}) }));
import { hashIp } from "@/lib/auditoria";

afterEach(() => vi.unstubAllEnvs());

describe("hash do IP em produção", () => {
  it("sem SEGREDO_HASH, cada visitante continua com a própria chave de limite", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SEGREDO_HASH", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", "chave-de-teste");
    const a = hashIp("1.1.1.1");
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(hashIp("2.2.2.2"));
  });
});

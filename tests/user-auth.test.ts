import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemoryForgeHistory } from "@/lib/forge/forgePersistence";
import { getRender, resetMemoryJobStore } from "@/lib/forge/jobStore";
import { resetMemorySemanticCache } from "@/lib/forge/semanticCache";
import { resetMemoryRateLimit } from "@/lib/security/rate-limit";
import { resetMemoryAuthChallenges } from "@/lib/security/userAuth";

const tempDir = mkdtempSync(path.join(os.tmpdir(), "mi-hierro-auth-"));
process.env.MI_HIERRO_STORE_FILE = path.join(tempDir, "store.json");
delete process.env.DATABASE_URL;
delete process.env.RESEND_API_KEY;
delete process.env.GEMINI_API_KEY;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.KV_REST_API_URL;
delete process.env.KV_REST_API_TOKEN;

const { POST: requestAuth } = await import("@/app/api/auth/request/route");
const { GET: verifyToken, POST: verifyCode } = await import("@/app/api/auth/verify/route");
const { GET: getMe } = await import("@/app/api/auth/me/route");
const { POST: logoutAuth } = await import("@/app/api/auth/logout/route");
const { GET: listForges } = await import("@/app/api/forges/route");
const { POST: createForgeSession } = await import("@/app/api/forge/sessions/route");

const crossSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;

function extractSessionCookie(response: Response): string {
  const header = response.headers.get("set-cookie") ?? "";
  return header.split(";")[0] ?? "";
}

afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

beforeEach(() => {
  vi.unstubAllGlobals();
  resetMemoryAuthChallenges();
  resetMemoryForgeHistory();
  resetMemoryJobStore();
  resetMemorySemanticCache();
  resetMemoryRateLimit();
  process.env.MI_HIERRO_STORE_FILE = path.join(tempDir, `store-${Math.random().toString(36).slice(2)}.json`);
  delete process.env.DATABASE_URL;
  delete process.env.RESEND_API_KEY;
  delete process.env.FORGE_KILL_SWITCH;
});

describe("autenticación por correo y archivo de hierros", () => {
  it("exige correo válido, permite verificar con código de un solo uso y limpia al cerrar sesión", async () => {
    const invalid = await requestAuth(
      new Request("http://localhost:3000/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "no-valido" }),
      }),
    );
    expect(invalid.status).toBe(400);

    const requested = await requestAuth(
      new Request("http://localhost:3000/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "Ganadero@Ejemplo.ES" }),
      }),
    );
    expect(requested.status).toBe(200);
    const reqJson = (await requested.json()) as { ok: boolean; email: string; devCode?: string };
    expect(reqJson.ok).toBe(true);
    expect(reqJson.email).toBe("ganadero@ejemplo.es");
    expect(reqJson.devCode).toMatch(/^\d{6}$/);

    const wrongCode = await verifyCode(
      new Request("http://localhost:3000/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "ganadero@ejemplo.es", code: "000000" }),
      }),
    );
    expect(wrongCode.status).toBe(401);

    const verified = await verifyCode(
      new Request("http://localhost:3000/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "ganadero@ejemplo.es", code: reqJson.devCode }),
      }),
    );
    expect(verified.status).toBe(200);
    const cookie = extractSessionCookie(verified);
    expect(cookie).toContain("mihierro_session=");

    const replay = await verifyCode(
      new Request("http://localhost:3000/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "ganadero@ejemplo.es", code: reqJson.devCode }),
      }),
    );
    expect(replay.status).toBe(401);

    const meRes = await getMe(new Request("http://localhost:3000/api/auth/me", { headers: { cookie } }));
    expect(meRes.status).toBe(200);
    expect(await meRes.json()).toMatchObject({
      authenticated: true,
      email: "ganadero@ejemplo.es",
    });

    const loggedOut = await logoutAuth();
    expect(loggedOut.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("adopta forjas anónimas previas al iniciar sesión y recupera máscaras tras caducar Redis", async () => {
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
    process.env.RECRAFT_API_KEY = "test-key";
    const png = await sharp(Buffer.from(crossSvg)).png().toBuffer();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );

    const forgeResponse = await createForgeSession(
      new Request("http://localhost:3000/api/forge/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initials: "MH",
          profile: "GANADERIA_BRAVA",
          useCase: "FORJA_FISICA",
          school: "TRADICIONAL",
        }),
      }),
    );
    expect(forgeResponse.status).toBe(200);
    const anonCookie = extractSessionCookie(forgeResponse);
    expect(anonCookie).toContain("mihierro_session=");
    await forgeResponse.text();

    const unauthList = await listForges(
      new Request("http://localhost:3000/api/forges", { headers: { cookie: anonCookie } }),
    );
    expect(unauthList.status).toBe(401);

    const reqAuth = await requestAuth(
      new Request("http://localhost:3000/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "cliente@finca.es" }),
      }),
    );
    const { devCode } = (await reqAuth.json()) as { devCode: string };

    const signedIn = await verifyCode(
      new Request("http://localhost:3000/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: anonCookie },
        body: JSON.stringify({ email: "cliente@finca.es", code: devCode }),
      }),
    );
    expect(signedIn.status).toBe(200);
    const verifiedCookie = extractSessionCookie(signedIn) || anonCookie;

    const listRes = await listForges(
      new Request("http://localhost:3000/api/forges", { headers: { cookie: verifiedCookie } }),
    );
    expect(listRes.status).toBe(200);
    const payload = (await listRes.json()) as {
      user: { email: string };
      jobs: Array<{ initials: string; renders: Array<{ renderId: string; previewUrl: string; storyUrl: string }> }>;
    };
    expect(payload.user.email).toBe("cliente@finca.es");
    expect(payload.jobs).toHaveLength(1);
    expect(payload.jobs[0].initials).toBe("MH");
    expect(payload.jobs[0].renders).toHaveLength(5);

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("<svg");
    expect(serialized).not.toContain("base64");

    resetMemoryJobStore();
    const recoveredMask = await getRender(payload.jobs[0].renders[0].renderId);
    expect(recoveredMask).not.toBeNull();
    expect(recoveredMask!.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");

    const invalidLink = await verifyToken(new Request("http://localhost:3000/api/auth/verify?token=invalid-tok"));
    expect(invalidLink.status).toBe(302);
    expect(invalidLink.headers.get("location")).toContain("/entrar?error=enlace_caducado");
  });
});

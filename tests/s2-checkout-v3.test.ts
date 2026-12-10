import JSZip from "jszip";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { putJobContext, putRender, resetMemoryJobStore } from "@/lib/forge/jobStore";
import { recordForgeJob, resetMemoryForgeHistory } from "@/lib/forge/forgePersistence";
import { resetMemoryRateLimit } from "@/lib/security/rate-limit";
import { createDownloadToken } from "@/lib/security/tokens";
import { getStore } from "@/lib/store";
import { formatEurPrice, getCommercialSku, listCommercialSkus } from "@/lib/stripe/catalog";

const stripeState = vi.hoisted(() => ({
  calls: [] as Array<Record<string, unknown>>,
  rejectBizumOnce: false,
  webhookEvent: null as Record<string, unknown> | null,
  signatureValid: true,
}));

const emailState = vi.hoisted(() => ({
  sendEmail: vi.fn(async () => ({ sent: true })),
  sendAdminEmail: vi.fn(async () => ({ sent: true })),
}));

vi.mock("stripe", () => ({
  default: class MockStripe {
    checkout = {
      sessions: {
        create: async (params: Record<string, unknown>) => {
          stripeState.calls.push(params);
          const methods = (params.allowed_payment_method_types as string[] | undefined) ?? [];
          if (stripeState.rejectBizumOnce && methods.includes("bizum")) {
            stripeState.rejectBizumOnce = false;
            throw new Error("Invalid payment method type: bizum is unavailable");
          }
          return {
            id: "cs_test_v3_session",
            url: "https://checkout.stripe.com/c/pay/cs_test_v3_session",
          };
        },
      },
    };
    webhooks = {
      constructEvent: () => {
        if (!stripeState.signatureValid || !stripeState.webhookEvent) {
          throw new Error("Invalid signature");
        }
        return stripeState.webhookEvent;
      },
    };
  },
}));

vi.mock("@/lib/email/send", () => ({
  sendEmail: emailState.sendEmail,
  sendAdminEmail: emailState.sendAdminEmail,
}));

const { POST: checkoutPost } = await import("@/app/api/checkout/route");
const { POST: webhookPost } = await import("@/app/api/webhooks/stripe/route");
const { GET: descargaGet } = await import("@/app/api/descarga/[token]/route");

async function sampleRaster(): Promise<Buffer> {
  return sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#FFFFFF"/><path d="M90 80H422V165H298V432H214V165H90Z" fill="#000000"/></svg>',
    ),
  )
    .png()
    .toBuffer();
}

beforeEach(() => {
  resetMemoryJobStore();
  resetMemoryForgeHistory();
  resetMemoryRateLimit();
  stripeState.calls = [];
  stripeState.rejectBizumOnce = false;
  stripeState.webhookEvent = null;
  stripeState.signatureValid = true;
  emailState.sendEmail.mockClear();
  emailState.sendAdminEmail.mockClear();
  delete process.env.DATABASE_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.RECRAFT_API_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_WEBHOOK_SECRET;
  delete process.env.STRIPE_ENABLE_BIZUM;
  delete process.env.STRIPE_PRICE_DIGITAL_CENTS;
  delete process.env.STRIPE_PRICE_TALLER_CENTS;
  delete process.env.STRIPE_PRICE_CASA_CENTS;
  delete process.env.STRIPE_PRICE_PACK_DIGITAL_CENTS;
  delete process.env.STRIPE_PRICE_PACK_TALLER_CENTS;
  delete process.env.STRIPE_PRICE_PACK_CASA_CENTS;
});

afterEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_WEBHOOK_SECRET;
  delete process.env.STRIPE_ENABLE_BIZUM;
});

describe("catálogo comercial S2.2", () => {
  it("expone los 3 SKUs con importes por defecto y soporta overrides de entorno", () => {
    const skus = listCommercialSkus();
    expect(skus.map((item) => item.sku)).toEqual(["PACK_DIGITAL", "PACK_TALLER", "PACK_CASA"]);
    expect(getCommercialSku("PACK_DIGITAL").amountCents).toBe(1400);
    expect(getCommercialSku("PACK_TALLER").amountCents).toBe(2400);
    expect(getCommercialSku("PACK_CASA").amountCents).toBe(4400);
    expect(formatEurPrice(2400)).toBe("24 €");

    process.env.STRIPE_PRICE_PACK_DIGITAL_CENTS = "1500";
    expect(getCommercialSku("PACK_DIGITAL").amountCents).toBe(1500);
    process.env.STRIPE_PRICE_DIGITAL_CENTS = "1600";
    expect(getCommercialSku("PACK_DIGITAL").amountCents).toBe(1600);
  });
});

describe("checkout V3, webhook idempotente y entrega ZIP por SKU", () => {
  it("valida pertenencia en /api/checkout y aplica importes server-side + card/Bizum con fallback", async () => {
    const raster = await sampleRaster();
    const jobId = "11111111-1111-4111-8111-111111111111";
    const renderId = `${jobId}-r0`;
    await putJobContext({
      jobId,
      initials: "MS",
      profile: "GANADERIA_BRAVA",
      useCase: "FORJA_FISICA",
      school: "TRADICIONAL",
      architecture: "MAESTRO_AUTO",
      finial: "AUTO",
      strokeCharacter: "EQUILIBRADO",
    });
    await putRender(renderId, raster.toString("base64"));

    const mismatch = await checkoutPost(
      new Request("http://localhost:3000/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.1" },
        body: JSON.stringify({ forgeSessionId: jobId, renderId: "otro-job-r0", sku: "PACK_TALLER" }),
      }),
    );
    expect(mismatch.status).toBe(400);

    process.env.STRIPE_SECRET_KEY = "sk_test_fake";
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_fake";

    const cardOnly = await checkoutPost(
      new Request("http://localhost:3000/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.2" },
        body: JSON.stringify({
          forgeSessionId: jobId,
          renderId,
          sku: "PACK_TALLER",
          email: "cliente@mihierro.es",
        }),
      }),
    );
    expect(cardOnly.status).toBe(200);
    const cardPayload = (await cardOnly.json()) as { mode: string; orderId: string; url: string };
    expect(cardPayload.mode).toBe("stripe");
    expect(cardPayload.url).toContain("checkout.stripe.com");
    expect(stripeState.calls[0].allowed_payment_method_types).toEqual(["card"]);
    expect(
      ((stripeState.calls[0].line_items as Array<{ price_data: { currency: string; unit_amount: number } }>)[0])
        .price_data,
    ).toMatchObject({ currency: "eur", unit_amount: 2400 });

    const order = await (await getStore()).getOrder(cardPayload.orderId);
    expect(order?.amountCents).toBe(2400);
    expect(order?.status).toBe("pending");

    process.env.STRIPE_ENABLE_BIZUM = "1";
    stripeState.rejectBizumOnce = true;

    const bizumFallback = await checkoutPost(
      new Request("http://localhost:3000/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.3" },
        body: JSON.stringify({
          forgeSessionId: jobId,
          renderId,
          sku: "PACK_DIGITAL",
        }),
      }),
    );
    expect(bizumFallback.status).toBe(200);
    expect(stripeState.calls[1].allowed_payment_method_types).toEqual(["card", "bizum"]);
    expect(stripeState.calls[2].allowed_payment_method_types).toEqual(["card"]);
  });

  it("procesa el webhook con firma válida, garantiza idempotencia y entrega el ZIP según cada SKU", async () => {
    const raster = await sampleRaster();
    const jobId = "22222222-2222-4222-8222-222222222222";
    const renderId0 = `${jobId}-r0`;
    const renderId1 = `${jobId}-r1`;
    await putRender(renderId0, raster.toString("base64"));
    await putRender(renderId1, raster.toString("base64"));
    await recordForgeJob({
      jobId,
      initials: "RJ",
      profile: "YEGUADA_PRE",
      useCase: "MARROQUINERIA",
      school: "MONOGRAMA",
      architecture: "MAESTRO_AUTO",
      finial: "CORONA",
      strokeCharacter: "EQUILIBRADO",
      blacksmithNote: "",
      status: "COMPLETED",
      archetypes: ["ARQ_ASTA_COMPARTIDA", "ARQ_MONOGRAMA_ENLAZADO"],
      costEur: 0,
      retries: 0,
      renders: [
        {
          slot: 0,
          archetype: "ARQ_ASTA_COMPARTIDA",
          rasterKey: renderId0,
          rasterMaskBase64: raster.toString("base64"),
          forgeabilityIndex: 88,
        },
        {
          slot: 1,
          archetype: "ARQ_MONOGRAMA_ENLAZADO",
          rasterKey: renderId1,
          rasterMaskBase64: raster.toString("base64"),
          forgeabilityIndex: 85,
        },
      ],
    });

    const store = await getStore();
    const skuExpectations: Array<{
      sku: "PACK_DIGITAL" | "PACK_TALLER" | "PACK_CASA";
      amountCents: number;
      mustContain: string[];
      mustExclude: string[];
    }> = [
      {
        sku: "PACK_DIGITAL",
        amountCents: 1400,
        mustContain: [
          "mi-hierro-vector-negro.svg",
          "mi-hierro-vector-blanco.svg",
          "mi-hierro-hd-negro-transparente.png",
          "mi-hierro-hd-blanco-transparente.png",
          "lamina-editorial-sin-marca.png",
        ],
        mustExclude: ["mi-hierro-corte-laser.dxf", "ficha-tecnica-herrero.pdf", "lamina-enmarcar-hd.png"],
      },
      {
        sku: "PACK_TALLER",
        amountCents: 2400,
        mustContain: [
          "mi-hierro-vector-negro.svg",
          "mi-hierro-corte-laser.dxf",
          "ficha-tecnica-herrero.pdf",
        ],
        mustExclude: ["lamina-enmarcar-hd.png", "acabados-hd/forja.png"],
      },
      {
        sku: "PACK_CASA",
        amountCents: 4400,
        mustContain: [
          "mi-hierro-corte-laser.dxf",
          "ficha-tecnica-herrero.pdf",
          "lamina-enmarcar-hd.png",
          "lote-completo/arquetipo-02-arq-monograma-enlazado.svg",
          "acabados-hd/forja.png",
          "acabados-hd/cuero.png",
          "acabados-hd/lamina.png",
        ],
        mustExclude: [],
      },
    ];

    process.env.STRIPE_SECRET_KEY = "sk_test_fake";
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_fake";

    for (const [index, spec] of skuExpectations.entries()) {
      const order = await store.createOrder({
        designId: null,
        product: "premium",
        amountCents: spec.amountCents,
        email: "ganadero@mihierro.es",
        metadata: {
          engineVersion: "v3",
          sku: spec.sku,
          renderId: renderId0,
          forgeSessionId: jobId,
          initials: "RJ",
          school: "MONOGRAMA",
          archetype: "ARQ_ASTA_COMPARTIDA",
          forgeabilityIndex: 88,
        },
      });
      const token = createDownloadToken({ d: renderId0, o: order.id, p: "premium", sku: spec.sku, v: "v3" });

      const unpaidDownload = await descargaGet(new Request(`http://localhost:3000/api/descarga/${token}`), {
        params: Promise.resolve({ token }),
      });
      expect(unpaidDownload.status).toBe(403);

      stripeState.signatureValid = false;
      const badSig = await webhookPost(
        new Request("http://localhost:3000/api/webhooks/stripe", {
          method: "POST",
          headers: { "stripe-signature": "bad" },
          body: "{}",
        }),
      );
      expect(badSig.status).toBe(400);

      stripeState.signatureValid = true;
      stripeState.webhookEvent = {
        type: index === 1 ? "checkout.session.async_payment_succeeded" : "checkout.session.completed",
        data: {
          object: {
            id: `cs_test_${index}`,
            payment_status: "paid",
            payment_intent: `pi_test_${index}`,
            metadata: { orderId: order.id },
          },
        },
      };

      const emailsBefore = emailState.sendEmail.mock.calls.length;
      const firstHook = await webhookPost(
        new Request("http://localhost:3000/api/webhooks/stripe", {
          method: "POST",
          headers: { "stripe-signature": "t=1,v1=valid" },
          body: "{}",
        }),
      );
      expect(firstHook.status).toBe(200);
      expect(await firstHook.json()).toMatchObject({ received: true, duplicate: false });
      expect(emailState.sendEmail).toHaveBeenCalledTimes(emailsBefore + 1);

      const secondHook = await webhookPost(
        new Request("http://localhost:3000/api/webhooks/stripe", {
          method: "POST",
          headers: { "stripe-signature": "t=1,v1=valid" },
          body: "{}",
        }),
      );
      expect(secondHook.status).toBe(200);
      expect(await secondHook.json()).toMatchObject({ received: true, duplicate: true });
      expect(emailState.sendEmail).toHaveBeenCalledTimes(emailsBefore + 1);

      const zipResponse = await descargaGet(new Request(`http://localhost:3000/api/descarga/${token}`), {
        params: Promise.resolve({ token }),
      });
      expect(zipResponse.status).toBe(200);
      expect(zipResponse.headers.get("Content-Type")).toBe("application/zip");
      const zipBuffer = Buffer.from(await zipResponse.arrayBuffer());
      const archive = await JSZip.loadAsync(zipBuffer);
      const entries = Object.keys(archive.files);
      for (const expected of spec.mustContain) {
        expect(entries).toContain(expected);
      }
      for (const forbidden of spec.mustExclude) {
        expect(entries).not.toContain(forbidden);
      }
    }
  });
});

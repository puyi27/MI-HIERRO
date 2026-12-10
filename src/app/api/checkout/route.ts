import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { checkoutRequestSchema } from "@/types/forge";
import { getStore } from "@/lib/store";
import { getJob, getJobContext, getRender } from "@/lib/forge/jobStore";
import { getPersistedForgeJobById, getPersistedRenderInfo, getPersistedRenderMask } from "@/lib/forge/forgePersistence";
import { readMasterPng } from "@/lib/storage/masterStore";
import { createDownloadToken } from "@/lib/security/tokens";
import { clientKey, rateLimit } from "@/lib/security/rate-limit";
import { getCommercialSku } from "@/lib/stripe/catalog";
import {
  PRODUCT_COPY,
  checkoutPaymentMethodTypes,
  getStripe,
  isBizumUnsupportedError,
  siteOrigin,
} from "@/lib/stripe/client";
import { fulfilPaidOrder } from "@/lib/stripe/fulfilment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

async function createStripeCheckoutSession(
  stripe: Stripe,
  params: Omit<Stripe.Checkout.SessionCreateParams, "allowed_payment_method_types">,
): Promise<Stripe.Checkout.Session> {
  const methods = checkoutPaymentMethodTypes();
  try {
    return await stripe.checkout.sessions.create({
      ...params,
      allowed_payment_method_types: methods,
    });
  } catch (error) {
    if (methods.includes("bizum") && isBizumUnsupportedError(error)) {
      return stripe.checkout.sessions.create({
        ...params,
        allowed_payment_method_types: ["card"],
      });
    }
    throw error;
  }
}

export async function POST(request: Request) {
  const limit = await rateLimit(clientKey(request, "checkout"), 12, 3600);
  if (!limit.success) {
    return NextResponse.json({ error: "Demasiados intentos de compra. Espera unos minutos." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Datos de compra no válidos",
        issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
      { status: 400, headers: NO_STORE },
    );
  }

  const store = await getStore();
  const origin = siteOrigin(request);
  const stripe = getStripe();

  if ("sku" in parsed.data) {
    const { sku, renderId, forgeSessionId, email } = parsed.data;
    const cleanEmail = email?.trim() ? email.trim() : null;

    const [persistedJob, activeJob, jobContext, renderInfo] = await Promise.all([
      getPersistedForgeJobById(forgeSessionId),
      getJob(forgeSessionId),
      getJobContext(forgeSessionId),
      getPersistedRenderInfo(renderId),
    ]);

    const matchesPrefix = renderId.startsWith(`${forgeSessionId}-r`);
    const inPersisted = persistedJob?.renders.some((item) => item.renderId === renderId) ?? false;
    const inActive = activeJob?.proposals.some((item) => item.renderId === renderId) ?? false;
    if (!matchesPrefix && !inPersisted && !inActive) {
      return NextResponse.json(
        { error: "La lámina seleccionada no corresponde a esta sesión de forja." },
        { status: 400, headers: NO_STORE },
      );
    }

    const exists =
      (await getRender(renderId)) ??
      (await readMasterPng(renderId).catch(() => null)) ??
      (await getPersistedRenderMask(renderId));
    if (!exists) {
      return NextResponse.json(
        { error: "El diseño ya no está disponible. Vuelve a forjarlo." },
        { status: 404, headers: NO_STORE },
      );
    }

    const spec = getCommercialSku(sku);
    const activeProposal = activeJob?.proposals.find((item) => item.renderId === renderId);
    const initials = renderInfo?.initials ?? jobContext?.initials ?? persistedJob?.initials ?? "MH";
    const school = renderInfo?.school ?? jobContext?.school ?? persistedJob?.school ?? "TRADICIONAL";
    const archetype = renderInfo?.archetype ?? activeProposal?.archetype ?? "ARQ_ASTA_COMPARTIDA";
    const forgeabilityIndex = renderInfo?.forgeabilityIndex ?? activeProposal?.forgeabilityIndex ?? 85;

    const order = await store.createOrder({
      designId: null,
      product: "premium",
      amountCents: spec.amountCents,
      email: cleanEmail,
      metadata: {
        engineVersion: "v3",
        sku,
        renderId,
        forgeSessionId,
        initials,
        school,
        archetype,
        forgeabilityIndex,
        origin,
      },
    });

    const token = createDownloadToken({
      d: renderId,
      o: order.id,
      p: "premium",
      sku,
      v: "v3",
    });

    if (stripe) {
      try {
        const session = await createStripeCheckoutSession(stripe, {
          mode: "payment",
          ...(cleanEmail ? { customer_email: cleanEmail } : {}),
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: spec.currency,
                unit_amount: spec.amountCents,
                product_data: { name: spec.name, description: spec.description },
              },
            },
          ],
          success_url: `${origin}/descarga/${token}?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/forjar?cancelado=1`,
          metadata: {
            orderId: order.id,
            renderId,
            forgeSessionId,
            sku,
            engineVersion: "v3",
            product: "premium",
          },
        });

        await store.attachStripeSession(order.id, session.id);

        return NextResponse.json(
          {
            mode: "stripe",
            orderId: order.id,
            sku,
            url: session.url ?? undefined,
            message: "Redirigiendo a Stripe Checkout.",
          },
          { status: 200, headers: NO_STORE },
        );
      } catch {
        if (process.env.NODE_ENV === "production") {
          return NextResponse.json({ error: "No se pudo iniciar el pago." }, { status: 502, headers: NO_STORE });
        }
      }
    }

    await fulfilPaidOrder(order.id, "simulated-local", origin);

    return NextResponse.json(
      {
        mode: "simulation",
        orderId: order.id,
        sku,
        downloadUrl: `/descarga/${token}`,
        message: `Modo simulación local: ${spec.name} desbloqueado.`,
      },
      { status: 200, headers: NO_STORE },
    );
  }

  const { product, designId, email } = parsed.data;
  const design = await store.getDesign(designId);
  if (!design) {
    return NextResponse.json({ error: "El diseño ya no está disponible. Vuelve a forjarlo." }, { status: 404, headers: NO_STORE });
  }

  const copy = PRODUCT_COPY[product];

  const order = await store.createOrder({
    designId: design.id,
    product,
    amountCents: copy.amountCents,
    email,
    metadata: { initials: design.initials, style: design.style, origin },
  });

  const token = createDownloadToken({ d: design.id, o: order.id, p: product });

  if (stripe) {
    try {
      const session = await createStripeCheckoutSession(stripe, {
        mode: "payment",
        customer_email: email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: copy.amountCents,
              product_data: { name: copy.name, description: copy.description },
            },
          },
        ],
        success_url: `${origin}/descarga/${token}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/forjar?cancelado=1`,
        metadata: { orderId: order.id, designId: design.id, product },
      });

      await store.attachStripeSession(order.id, session.id);

      return NextResponse.json(
        {
          mode: "stripe",
          orderId: order.id,
          url: session.url ?? undefined,
          message: "Redirigiendo a Stripe Checkout.",
        },
        { status: 200, headers: NO_STORE },
      );
    } catch {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "No se pudo iniciar el pago." }, { status: 502, headers: NO_STORE });
      }
    }
  }

  await fulfilPaidOrder(order.id, "simulated-local", origin);

  return NextResponse.json(
    {
      mode: "simulation",
      orderId: order.id,
      downloadUrl: `/descarga/${token}`,
      message:
        product === "premium"
          ? "Modo simulación local: pago aprobado y pack desbloqueado."
          : "Modo simulación local: informe registrado y aviso enviado al administrador.",
    },
    { status: 200, headers: NO_STORE },
  );
}

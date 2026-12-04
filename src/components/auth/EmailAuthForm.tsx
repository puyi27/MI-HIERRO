"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";

interface EmailAuthFormProps {
  initialError?: string | null;
  redirectTo?: string;
}

const ERROR_COPY: Record<string, string> = {
  enlace_caducado: "Ese enlace de acceso ya caducó o ya se usó. Pide uno nuevo.",
  almacen_no_disponible: "La base de datos no está disponible ahora mismo. Inténtalo en unos minutos.",
};

export function EmailAuthForm({ initialError = null, redirectTo = "/mis-hierros" }: EmailAuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError ? (ERROR_COPY[initialError] ?? "No pudimos completar tu acceso. Pide otro enlace.") : null,
  );
  const [devCode, setDevCode] = useState<string | null>(null);

  async function handleRequest(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    setDevCode(null);
    try {
      const response = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, next: redirectTo }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        email?: string;
        devCode?: string;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "No hemos podido enviar el enlace de acceso.");
        return;
      }
      if (data?.email) setEmail(data.email);
      if (data?.devCode) setDevCode(data.devCode);
      setStep("code");
    } catch {
      setError("Error de red al pedir el enlace. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "Código incorrecto o caducado.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("No se pudo verificar el código. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-forge-border bg-forge-white p-6 sm:p-8">
      <p className="eyebrow">Acceso por correo</p>
      <h2 className="mt-3 font-display text-2xl text-forge-ink">Guarda tus hierros</h2>
      <p className="mt-2 text-sm leading-relaxed text-forge-graphite">
        Te enviamos un enlace directo y un código de 6 dígitos para consultar tus láminas guardadas desde cualquier
        dispositivo. Los hierros forjados en este navegador se vincularán automáticamente.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-5 flex gap-3 border border-forge-grana/40 bg-forge-grana/5 p-3.5 text-sm text-forge-grana"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error}</p>
        </div>
      ) : null}

      {step === "email" ? (
        <form onSubmit={handleRequest} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-forge-graphite">
              Correo electrónico
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ganaderia@ejemplo.es"
              className="mt-2 w-full rounded-[2px] border border-forge-border bg-forge-paper px-3.5 py-3 text-sm text-forge-ink placeholder:text-forge-graphite/50 focus:border-forge-leather focus:outline-none"
            />
          </label>
          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Mail className="h-4 w-4" aria-hidden />}
            {loading ? "Enviando acceso..." : "Enviar enlace de acceso"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div className="flex gap-3 border border-forge-gold/50 bg-forge-paper p-3.5 text-sm text-forge-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forge-leather" aria-hidden />
            <div>
              <p>
                Hemos enviado el enlace y el código a <strong className="font-semibold">{email}</strong>.
              </p>
              <p className="mt-1 text-xs text-forge-graphite">
                Puedes pulsar el botón del correo o introducir aquí los 6 dígitos.
              </p>
              {devCode ? (
                <p className="mt-1 font-mono text-xs text-forge-leather">Código local de prueba: {devCode}</p>
              ) : null}
            </div>
          </div>

          <label className="block">
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-forge-graphite">
              Código de 6 dígitos
            </span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className="mt-2 w-full rounded-[2px] border border-forge-border bg-forge-paper px-3.5 py-3 text-center font-mono text-lg tracking-[0.3em] text-forge-ink focus:border-forge-leather focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button type="submit" disabled={loading || code.length !== 6} className="btn-primary flex-1 justify-center">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <KeyRound className="h-4 w-4" aria-hidden />
              )}
              {loading ? "Verificando..." : "Confirmar código"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setError(null);
              }}
              className="btn-ghost justify-center"
            >
              Cambiar correo
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

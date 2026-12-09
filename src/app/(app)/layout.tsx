import Link from "next/link";
import { ArrowLeft, Bookmark, RotateCcw } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-forge-border bg-forge-paper/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-8">
          <Link href="/" aria-label="MI HIERRO, inicio" className="shrink-0">
            <Wordmark compact />
          </Link>
          <nav aria-label="Navegación de taller" className="flex items-center gap-1 sm:gap-3">
            <Link
              href="/mis-hierros"
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap px-2 text-[0.68rem] font-medium uppercase tracking-[0.1em] text-forge-ink transition hover:text-forge-grana sm:px-2.5"
            >
              <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>Mis hierros</span>
            </Link>
            <Link
              href="/forjar"
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap px-2 text-[0.68rem] font-medium uppercase tracking-[0.1em] text-forge-leather transition hover:text-forge-ink sm:px-2.5"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="hidden xs:inline sm:inline">Nuevo</span>
              <span className="hidden md:inline">diseño</span>
            </Link>
            <Link
              href="/"
              aria-label="Volver a inicio"
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap px-2 text-[0.68rem] uppercase tracking-[0.1em] text-forge-graphite transition hover:text-forge-ink sm:px-2.5"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="hidden sm:inline">Inicio</span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-forge-border px-5 py-6 text-center text-xs text-forge-graphite">
        MI HIERRO propone y orienta · No certifica disponibilidad registral
      </footer>
    </div>
  );
}

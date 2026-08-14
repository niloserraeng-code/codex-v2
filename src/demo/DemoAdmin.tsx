import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { demoBusiness, demoServices, readDemoBookings, resetDemoData } from "./store";
import { formatBRL, formatDateTimeBR } from "@/lib/format";
import { Footer } from "@/components/Footer";

export function DemoAdmin() {
  const [bookings, setBookings] = useState(readDemoBookings());
  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const reset = () => {
    resetDemoData();
    setBookings([]);
  };
  return (
    <div className="min-h-screen flex flex-col bg-[var(--cream)]">
      <header className="bg-[var(--forest-deep)] text-[var(--cream)]">
        <div className="mx-auto max-w-5xl px-5 py-5 flex flex-wrap justify-between gap-3">
          <div>
            <p className="text-xs">Modo demonstração</p>
            <h1 className="text-xl font-extrabold">{demoBusiness.name}</h1>
          </div>
          <Link to="/$slug" params={{ slug: demoBusiness.slug }} className="btn-outline">
            Página pública
          </Link>
        </div>
      </header>
      <main className="flex-1 mx-auto max-w-5xl px-5 py-8 w-full">
        <div className="rounded-xl border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-950">
          Dados fictícios, salvos somente neste navegador. Nenhuma informação é enviada ao Supabase.
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Metric label="Reservas confirmadas" value={String(confirmed.length)} />
          <Metric
            label="Receita demonstrativa"
            value={formatBRL(
              confirmed.reduce(
                (sum, booking) =>
                  sum +
                  booking.items.reduce(
                    (total, item) =>
                      total +
                      (demoServices.find((service) => service.id === item.serviceId)?.price_cents ??
                        0),
                    0,
                  ),
                0,
              ),
            )}
          />
          <Metric label="Integrações" value="Preparadas, não conectadas" />
        </div>
        <section className="mt-8 card-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Agenda de demonstração</h2>
            <button onClick={reset} className="btn-outline">
              Resetar dados
            </button>
          </div>
          {bookings.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted-foreground)]">
              Ainda não há reservas. Use a página pública para criar uma.
            </p>
          ) : (
            <ul className="mt-4 divide-y">
              {bookings.map((booking) => (
                <li key={booking.token} className="py-3 text-sm">
                  <b>{booking.code}</b> · {booking.customerName} ·{" "}
                  {formatDateTimeBR(booking.startsAt)} ·{" "}
                  {booking.status === "confirmed" ? "Confirmado" : "Cancelado"}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-soft">
      <p className="text-sm text-[var(--muted-foreground)]">{label}</p>
      <p className="mt-2 text-xl font-extrabold text-[var(--forest-deep)]">{value}</p>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Footer } from "@/components/Footer";
import {
  formatBRL,
  buildSaoPauloISO,
  formatDateInputValue,
  waLink,
  mapsLink,
  buildIcs,
  icsDataUrl,
  mailtoLink,
  formatDateTimeBR,
} from "@/lib/format";
import { CalendarPlus, Mail, Navigation, Trash2, RefreshCcw } from "lucide-react";
import { isDemoMode } from "@/lib/app-mode";
import {
  cancelDemoBooking,
  demoBusiness,
  demoProfessionals,
  demoServices,
  findDemoBooking,
} from "@/demo/store";

export const Route = createFileRoute("/reserva/$token")({
  head: () => ({
    meta: [
      { title: "Sua reserva — Consult Agenda Fácil" },
      { name: "description", content: "Consulte, remarque ou cancele sua reserva sem cadastro." },
      { property: "og:title", content: "Sua reserva" },
      { property: "og:description", content: "Consulte, remarque ou cancele sua reserva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReservationPage,
});

type Booking = {
  id: string;
  code: string;
  starts_at: string;
  ends_at: string;
  status: string;
  customer_name: string;
  customer_whatsapp: string;
  service_name: string;
  service_duration: number;
  service_price_cents: number;
  professional_name: string;
  business_slug: string;
  business_name: string;
  business_whatsapp: string | null;
  business_address: string | null;
};

type GroupItem = {
  id: string;
  code: string;
  public_token: string;
  starts_at: string;
  ends_at: string;
  status: string;
  service_id: string;
  service_name: string;
  service_duration: number;
  service_price_cents: number;
  professional_id: string;
  professional_name: string;
  is_current: boolean;
};

type Slot = { slot_start: string; professional_id: string; professional_name: string };

const STATUS_PT: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Não compareceu",
};

function ReservationPage() {
  const { token } = Route.useParams();
  return isDemoMode() ? (
    <DemoReservation token={token} />
  ) : (
    <ProductionReservationPage token={token} />
  );
}

function ProductionReservationPage({ token }: { token: string }) {
  const [b, setB] = useState<Booking | null>(null);
  const [items, setItems] = useState<GroupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reschId, setReschId] = useState<string | null>(null);

  const load = async () => {
    const [{ data: head }, { data: group }] = await Promise.all([
      supabase.rpc("get_booking_by_token", { _token: token }),
      supabase.rpc("get_booking_group_by_token", { _token: token }),
    ]);
    const rows = (head ?? []) as Booking[];
    if (!rows.length) {
      setInvalid(true);
      setLoading(false);
      return;
    }
    setB(rows[0]);
    setItems((group ?? []) as GroupItem[]);
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, [token]);

  const cancelOne = async (itemToken: string) => {
    if (!confirm("Cancelar este atendimento?")) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    const { data, error } = await supabase.rpc("cancel_booking_by_token", { _token: itemToken });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    if (!data) {
      setErr("Este atendimento já estava cancelado.");
      return;
    }
    setMsg("Atendimento cancelado. Avise o salão pelo WhatsApp abaixo.");
    load();
  };

  const cancelAll = async () => {
    if (!confirm("Cancelar todos os atendimentos desta reserva?")) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    const { data, error } = await supabase.rpc("cancel_booking_group_by_token", { _token: token });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg(`${data ?? 0} atendimento(s) cancelado(s). Avise o salão pelo WhatsApp abaixo.`);
    load();
  };

  if (loading) return <div className="min-h-screen grid place-items-center">Carregando…</div>;
  if (invalid || !b) {
    return (
      <div className="min-h-screen grid place-items-center px-5 text-center">
        <div>
          <h1 className="text-2xl font-bold">Link inválido</h1>
          <p className="mt-2 text-[var(--muted-foreground)]">Confira o endereço da sua reserva.</p>
        </div>
      </div>
    );
  }

  const active = items.filter((i) => i.status === "pending" || i.status === "confirmed");
  const total = active.reduce((a, i) => a + i.service_price_cents, 0);
  const url = typeof window !== "undefined" ? window.location.href : "";

  const summary = active.length
    ? active
        .map(
          (i) =>
            `• ${formatDateTimeBR(i.starts_at)} — ${i.service_name} com ${i.professional_name}`,
        )
        .join("\n")
    : "Nenhum atendimento ativo (reserva cancelada).";

  const emailBody =
    `Reserva ${b.code} — ${b.business_name}\n\nCliente: ${b.customer_name}\n\n${summary}\n\n` +
    `Total: ${formatBRL(total)}\n${b.business_address ? `Endereço: ${b.business_address}\n` : ""}` +
    `Gerenciar (remarcar/cancelar): ${url}`;

  const ics = buildIcs(
    active.map((i) => ({
      title: `${i.service_name} — ${b.business_name}`,
      description: `Código ${i.code}. Gerenciar: ${url}`,
      location: b.business_address ?? "",
      start: i.starts_at,
      end: i.ends_at,
    })),
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cream)]">
      <header className="bg-[var(--forest-deep)] text-[var(--cream)] py-6">
        <div className="mx-auto max-w-2xl px-5">
          <p className="text-sm text-[var(--cream-deep)]">Reserva em</p>
          <h1 className="text-2xl font-extrabold">{b.business_name}</h1>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-2xl px-5 py-6 w-full space-y-5">
        <div className="card-soft">
          <p className="text-sm text-[var(--muted-foreground)]">Código da reserva</p>
          <p className="text-2xl font-extrabold text-[var(--forest-deep)]">{b.code}</p>
          <p className="mt-2 text-sm">
            <b>Cliente:</b> {b.customer_name}
          </p>
          <p className="text-sm">
            <b>Total ativo:</b> {formatBRL(total)}
          </p>

          {msg && <p className="mt-4 text-sm font-semibold text-[var(--forest-deep)]">{msg}</p>}
          {err && <p className="mt-4 text-sm font-semibold text-[var(--destructive)]">{err}</p>}

          <div className="mt-5 flex flex-wrap gap-3">
            {b.business_whatsapp && (
              <a
                href={waLink(
                  b.business_whatsapp,
                  `Olá! Sobre a reserva ${b.code} (${b.customer_name}).\n\n${summary}`,
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                Falar no WhatsApp
              </a>
            )}
            {active.length > 0 && (
              <a href={icsDataUrl(ics)} download={`reserva-${b.code}.ics`} className="btn-outline">
                <CalendarPlus className="h-4 w-4 inline mr-1" /> Adicionar ao calendário
              </a>
            )}
            <a
              href={mailtoLink("", `Reserva ${b.code} — ${b.business_name}`, emailBody)}
              className="btn-outline"
            >
              <Mail className="h-4 w-4 inline mr-1" /> Enviar por e-mail
            </a>
            {b.business_address && (
              <a
                href={mapsLink(b.business_address)}
                target="_blank"
                rel="noreferrer"
                className="btn-outline"
              >
                <Navigation className="h-4 w-4 inline mr-1" /> Como chegar
              </a>
            )}
          </div>
        </div>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--forest-deep)]">Atendimentos</h2>
            {active.length > 1 && (
              <button
                onClick={cancelAll}
                disabled={busy}
                className="text-sm font-semibold text-[var(--destructive)] underline"
              >
                Cancelar todos
              </button>
            )}
          </div>

          <ul className="mt-3 grid gap-3">
            {items.map((i) => {
              const cancelled = i.status === "cancelled";
              return (
                <li key={i.id} className="card-soft">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-[var(--forest-deep)]">
                        {formatDateTimeBR(i.starts_at)}
                      </p>
                      <p className="text-sm">
                        {i.service_name} · {i.service_duration} min ·{" "}
                        {formatBRL(i.service_price_cents)}
                      </p>
                      <p className="text-sm text-[var(--muted-foreground)]">
                        Profissional: {i.professional_name}
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-[var(--cream-deep)] px-2 py-0.5 text-xs font-semibold">
                        {STATUS_PT[i.status] ?? i.status}
                      </span>
                    </div>
                    {!cancelled && i.status !== "completed" && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setReschId(reschId === i.id ? null : i.id)}
                          className="btn-outline px-3 py-2 text-sm"
                        >
                          <RefreshCcw className="h-4 w-4 inline mr-1" /> Remarcar
                        </button>
                        <button
                          onClick={() => cancelOne(i.public_token)}
                          disabled={busy}
                          className="btn-outline px-3 py-2 text-sm"
                          style={{ color: "var(--destructive)", borderColor: "var(--destructive)" }}
                        >
                          <Trash2 className="h-4 w-4 inline mr-1" /> Cancelar
                        </button>
                      </div>
                    )}
                  </div>

                  {reschId === i.id && (
                    <RescheduleBox
                      item={i}
                      businessSlug={b.business_slug}
                      onDone={(text) => {
                        setReschId(null);
                        setMsg(text);
                        setErr(null);
                        load();
                      }}
                      onError={(text) => {
                        setErr(text);
                        setMsg(null);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <p className="text-xs text-[var(--muted-foreground)]">
          Guarde este link: ele permite consultar, remarcar ou cancelar sem cadastro. Cancelamentos
          e remarcações aparecem na hora na agenda da equipe do salão.
        </p>
      </main>
      <Footer />
    </div>
  );
}

function DemoReservation({ token }: { token: string }) {
  const [booking, setBooking] = useState(() => findDemoBooking(token));
  if (!booking) {
    return (
      <div className="min-h-screen grid place-items-center px-5 text-center">
        <div>
          <h1 className="text-2xl font-bold">Link de demonstração inválido</h1>
          <Link
            to="/$slug"
            params={{ slug: demoBusiness.slug }}
            className="mt-4 inline-block btn-primary"
          >
            Voltar ao agendamento
          </Link>
        </div>
      </div>
    );
  }
  const cancel = () => {
    cancelDemoBooking(token);
    setBooking(findDemoBooking(token));
  };
  return (
    <div className="min-h-screen flex flex-col bg-[var(--cream)]">
      <main className="flex-1 mx-auto max-w-2xl px-5 py-10 w-full">
        <div className="rounded-xl border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-950">
          Reserva fictícia: nenhuma alteração é enviada a sistemas externos.
        </div>
        <section className="mt-5 card-soft">
          <h1 className="text-2xl font-extrabold text-[var(--forest-deep)]">{booking.code}</h1>
          <p className="mt-2 text-sm">
            <b>Cliente:</b> {booking.customerName}
          </p>
          <p className="text-sm">
            <b>Status:</b> {booking.status === "confirmed" ? "Confirmado" : "Cancelado"}
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {booking.items.map((item) => (
              <li key={`${item.serviceId}-${item.startsAt}`}>
                {formatDateTimeBR(item.startsAt)} ·{" "}
                {demoServices.find((service) => service.id === item.serviceId)?.name} ·{" "}
                {
                  demoProfessionals.find((professional) => professional.id === item.professionalId)
                    ?.name
                }
              </li>
            ))}
          </ul>
          {booking.status === "confirmed" && (
            <button
              onClick={cancel}
              className="mt-5 btn-outline"
              style={{ color: "var(--destructive)", borderColor: "var(--destructive)" }}
            >
              Cancelar reserva de demonstração
            </button>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

function RescheduleBox({
  item,
  businessSlug,
  onDone,
  onError,
}: {
  item: GroupItem;
  businessSlug: string;
  onDone: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [date, setDate] = useState(formatDateInputValue(new Date(item.starts_at)));
  const [slots, setSlots] = useState<string[]>([]);
  const [time, setTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setTime("");
    (async () => {
      const { data } = await supabase.rpc("get_available_slots", {
        _business_slug: businessSlug,
        _service_ids: [item.service_id],
        _day: date,
        _professional_id: item.professional_id,
      });
      if (!alive) return;
      const rows = (data ?? []) as Slot[];
      setSlots(
        rows.map((r) =>
          new Date(r.slot_start).toLocaleTimeString("pt-BR", {
            timeZone: "America/Sao_Paulo",
            hour: "2-digit",
            minute: "2-digit",
          }),
        ),
      );
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [date, businessSlug, item.service_id, item.professional_id]);

  const save = async () => {
    if (!time) return;
    setSaving(true);
    const { error } = await supabase.rpc("reschedule_booking_by_token", {
      _token: item.public_token,
      _new_starts_at: buildSaoPauloISO(date, time),
    });
    setSaving(false);
    if (error) {
      onError(error.message);
      return;
    }
    onDone("Atendimento remarcado. A agenda da equipe já foi atualizada.");
  };

  return (
    <div className="mt-4 border-t pt-4">
      <p className="font-bold text-[var(--forest-deep)] text-sm">
        Nova data para {item.service_name}
      </p>
      <input
        type="date"
        min={formatDateInputValue(new Date())}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="mt-2 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
      />
      {loading ? (
        <p className="mt-3 text-sm text-[var(--muted-foreground)]">Buscando horários livres…</p>
      ) : slots.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--muted-foreground)]">
          Sem horários livres com {item.professional_name} nesse dia. Escolha outra data.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2">
          {slots.map((s) => (
            <button
              key={s}
              onClick={() => setTime(s)}
              className={`rounded-xl border-2 py-2 font-semibold text-sm ${
                time === s
                  ? "border-[var(--forest-deep)] bg-[var(--forest-deep)] text-[var(--cream)]"
                  : "border-transparent bg-[var(--muted)]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <button
        onClick={save}
        disabled={!time || saving}
        className="mt-4 btn-primary w-full disabled:opacity-50"
      >
        {saving ? "Remarcando…" : "Confirmar remarcação"}
      </button>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Footer } from "@/components/Footer";
import {
  MapPin,
  Phone,
  Instagram,
  Clock,
  ArrowLeft,
  CheckCircle2,
  Navigation,
  Plus,
  Trash2,
  CalendarPlus,
  Mail,
} from "lucide-react";
import {
  formatBRL,
  formatDateInputValue,
  buildSaoPauloISO,
  waLink,
  mapsLink,
  formatDateTimeBR,
  buildIcs,
  icsDataUrl,
  mailtoLink,
} from "@/lib/format";
import { MediaGallery } from "@/components/MediaGallery";
import { parseMedia, type MediaItem } from "@/lib/media";
import { isDemoMode } from "@/lib/app-mode";
import {
  createDemoBooking,
  demoAvailableSlots,
  demoBusiness,
  demoHours,
  demoProfessionals,
  demoServices,
} from "@/demo/store";

export const Route = createFileRoute("/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `Agendamento — ${params.slug}` },
      {
        name: "description",
        content: "Escolha um ou mais serviços, o profissional e o horário. Sem cadastro.",
      },
      { property: "og:title", content: `Agendamento — ${params.slug}` },
      { property: "og:description", content: "Agende de forma rápida e simples." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BusinessPage,
});

type Business = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  logo_url: string | null;
  pact_text: string | null;
  msg_confirmation: string | null;
};
type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_cents: number;
  media?: MediaItem[] | unknown;
};
type Professional = { id: string; name: string; media?: MediaItem[] | unknown };
type Hours = {
  day_of_week: number;
  open_time: string;
  close_time: string;
  lunch_start: string | null;
  lunch_end: string | null;
  closed: boolean;
};
type Slot = { slot_start: string; professional_id: string; professional_name: string };

/** One confirmed block in the cart: consecutive services with the same professional/date/time. */
type CartEntry = { serviceIds: string[]; professionalId: string; date: string; time: string };

const DAYS_PT = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function BusinessPage() {
  const { slug } = Route.useParams();
  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [hours, setHours] = useState<Hours[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      if (isDemoMode()) {
        if (slug !== demoBusiness.slug) {
          setNotFound(true);
        } else {
          setBusiness(demoBusiness);
          setServices(demoServices);
          setProfessionals(demoProfessionals);
          setHours(demoHours);
        }
        setLoading(false);
        return;
      }
      const { data: biz } = await supabase
        .from("businesses")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (!biz) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setBusiness(biz as Business);
      const [{ data: svc }, { data: pros }, { data: hrs }] = await Promise.all([
        supabase
          .from("services")
          .select("id,name,description,duration_minutes,price_cents,media")
          .eq("business_id", biz.id)
          .eq("active", true)
          .order("sort_order"),
        supabase
          .from("professionals")
          .select("id,name,media")
          .eq("business_id", biz.id)
          .eq("active", true),
        supabase.from("business_hours").select("*").eq("business_id", biz.id).order("day_of_week"),
      ]);
      setServices((svc ?? []) as unknown as Service[]);
      setProfessionals((pros ?? []) as unknown as Professional[]);
      setHours((hrs ?? []) as Hours[]);
      setLoading(false);
    })();
  }, [slug]);

  if (loading)
    return (
      <div className="min-h-screen grid place-items-center text-[var(--muted-foreground)]">
        Carregando…
      </div>
    );
  if (notFound || !business) {
    return (
      <div className="min-h-screen grid place-items-center text-center px-5">
        <div>
          <h1 className="text-2xl font-bold">Estabelecimento não encontrado</h1>
          <p className="mt-2 text-[var(--muted-foreground)]">
            Verifique o link com o dono do negócio.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cream)]">
      <header className="bg-[var(--forest-deep)] text-[var(--cream)]">
        <div className="mx-auto max-w-3xl px-5 py-8">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-[var(--cream)] text-[var(--forest-deep)] grid place-items-center text-2xl font-extrabold">
              {business.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">{business.name}</h1>
              {business.description && (
                <p className="mt-1 text-[var(--cream-deep)] text-sm">{business.description}</p>
              )}
            </div>
          </div>
          <div className="mt-5 grid gap-2 text-sm">
            {business.address && (
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                {business.address}
              </p>
            )}
            {business.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                {business.phone}
              </p>
            )}
            {business.instagram && (
              <a
                href={`https://instagram.com/${business.instagram}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 underline"
              >
                <Instagram className="h-4 w-4" />@{business.instagram}
              </a>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {business.address && (
              <a
                href={mapsLink(business.address)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--cream)] text-[var(--forest-deep)] px-4 py-2 font-bold"
              >
                <Navigation className="h-4 w-4" /> Como chegar
              </a>
            )}
            {business.whatsapp && (
              <a
                href={waLink(
                  business.whatsapp,
                  `Olá! Vim pela página de agendamento da ${business.name}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[var(--cream)] px-4 py-2 font-bold"
              >
                Falar no WhatsApp
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-3xl px-5 py-6 w-full">
        <BookingWizard
          business={business}
          services={services}
          professionals={professionals}
          hours={hours}
        />

        <section className="mt-10">
          <h2 className="text-lg font-bold text-[var(--forest-deep)] flex items-center gap-2">
            <Clock className="h-5 w-5" /> Horário de funcionamento
          </h2>
          <div className="mt-3 card-soft">
            <ul className="divide-y">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const h = hours.find((x) => x.day_of_week === d);
                return (
                  <li key={d} className="flex justify-between py-2 text-sm">
                    <span className="font-medium">{DAYS_PT[d]}</span>
                    <span className="text-[var(--muted-foreground)]">
                      {!h || h.closed
                        ? "Fechado"
                        : `${h.open_time.slice(0, 5)} – ${h.close_time.slice(0, 5)}${h.lunch_start ? ` (almoço ${h.lunch_start.slice(0, 5)}–${h.lunch_end?.slice(0, 5)})` : ""}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

// ---- Wizard ----
function BookingWizard({
  business,
  services,
  professionals,
  hours,
}: {
  business: Business;
  services: Service[];
  professionals: Professional[];
  hours: Hours[];
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [professionalId, setProfessionalId] = useState<string>("");
  const [date, setDate] = useState<string>(formatDateInputValue(new Date()));
  const [time, setTime] = useState<string>("");
  const [slotPro, setSlotPro] = useState<string>("");
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    token: string;
    code: string;
    startsAt: string;
    count: number;
  } | null>(null);

  const svcById = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  const chosen = selected.map((id) => svcById.get(id)!).filter(Boolean);
  const totalDuration = chosen.reduce((a, s) => a + s.duration_minutes, 0);
  const totalPrice = chosen.reduce((a, s) => a + s.price_cents, 0);
  const proName = (id: string) => professionals.find((p) => p.id === id)?.name ?? "";
  const effectiveProId = slotPro;

  // Availability comes from the database: working hours, lunch, blocks, buffers and real bookings.
  const [rawSlots, setRawSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (step !== 4 || selected.length === 0) return;
    let alive = true;
    setTime("");
    setSlotPro("");
    setLoadingSlots(true);
    (async () => {
      if (isDemoMode()) {
        if (alive) setRawSlots(demoAvailableSlots(date, selected, professionalId || undefined));
        setLoadingSlots(false);
        return;
      }
      const { data } = await supabase.rpc("get_available_slots", {
        _business_slug: business.slug,
        _service_ids: selected,
        _day: date,
        _professional_id: professionalId || undefined,
      });
      if (!alive) return;
      setRawSlots((data ?? []) as Slot[]);
      setLoadingSlots(false);
    })();
    return () => {
      alive = false;
    };
  }, [step, selected, date, professionalId, business.slug]);

  /** Holds already in the cart (not persisted yet) must not be offered twice. */
  const cartBusy = useMemo(
    () =>
      cart.map((c) => {
        const dur = c.serviceIds.reduce((a, id) => a + (svcById.get(id)?.duration_minutes ?? 0), 0);
        const s = new Date(buildSaoPauloISO(c.date, c.time)).getTime();
        return { proId: c.professionalId, start: s, end: s + dur * 60000 };
      }),
    [cart, svcById],
  );

  /** One button per clock time; with "any professional" we keep the first free one. */
  const slots = useMemo(() => {
    const byTime = new Map<string, { time: string; proId: string; proName: string }>();
    for (const s of rawSlots) {
      const start = new Date(s.slot_start).getTime();
      const end = start + totalDuration * 60000;
      if (cartBusy.some((c) => c.proId === s.professional_id && start < c.end && end > c.start))
        continue;
      const t = new Date(s.slot_start).toLocaleTimeString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
      });
      if (!byTime.has(t))
        byTime.set(t, { time: t, proId: s.professional_id, proName: s.professional_name });
    }
    return [...byTime.values()].sort((a, b) => a.time.localeCompare(b.time));
  }, [rawSlots, cartBusy, totalDuration]);

  const toggleService = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const addToCart = () => {
    if (!time || selected.length === 0 || !effectiveProId) return;
    setCart((c) => [
      ...c,
      { serviceIds: [...selected], professionalId: effectiveProId, date, time },
    ]);
    setSelected([]);
    setTime("");
    setSlotPro("");
    setStep(1);
  };

  const currentEntry: CartEntry | null =
    time && selected.length > 0 && effectiveProId
      ? { serviceIds: selected, professionalId: effectiveProId, date, time }
      : null;

  const allEntries = currentEntry ? [...cart, currentEntry] : cart;

  const entryLabel = (c: CartEntry) =>
    `${c.serviceIds.map((id) => svcById.get(id)?.name ?? "").join(" + ")} · ${proName(c.professionalId)} · ${new Date(buildSaoPauloISO(c.date, c.time)).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`;

  const grandTotal = allEntries.reduce(
    (a, c) => a + c.serviceIds.reduce((x, id) => x + (svcById.get(id)?.price_cents ?? 0), 0),
    0,
  );

  const submit = async () => {
    if (allEntries.length === 0) return;
    setSubmitting(true);
    setError(null);
    // Expand each entry into consecutive appointment items.
    const items = allEntries.flatMap((c) => {
      let cursor = new Date(buildSaoPauloISO(c.date, c.time));
      return c.serviceIds.map((sid) => {
        const startsAt = cursor.toISOString();
        cursor = new Date(cursor.getTime() + (svcById.get(sid)?.duration_minutes ?? 0) * 60000);
        return { service_id: sid, professional_id: c.professionalId, starts_at: startsAt };
      });
    });

    if (isDemoMode()) {
      try {
        const booking = createDemoBooking({
          customerName: name.trim(),
          customerWhatsapp: wa.replace(/\D/g, ""),
          startsAt: items[0]?.starts_at ?? "",
          items: items.map((item) => ({
            serviceId: item.service_id,
            professionalId: item.professional_id,
            startsAt: item.starts_at,
          })),
        });
        setResult({
          token: booking.token,
          code: booking.code,
          startsAt: booking.startsAt,
          count: booking.items.length,
        });
      } catch (demoError) {
        setError(
          demoError instanceof Error
            ? demoError.message
            : "Não foi possível concluir o agendamento.",
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const { data, error } = await supabase.rpc("create_public_booking_multi", {
      _business_slug: business.slug,
      _items: items,
      _customer_name: name.trim(),
      _customer_whatsapp: wa.replace(/\D/g, ""),
      _customer_email: email.trim() || undefined,
      _marketing_optin: marketing,
    });
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    const rows = (data ?? []) as Array<{ code: string; public_token: string; starts_at: string }>;
    if (rows.length === 0) {
      setError("Não foi possível concluir o agendamento.");
      return;
    }
    setResult({
      token: rows[0].public_token,
      code: rows[0].code,
      startsAt: rows[0].starts_at,
      count: rows.length,
    });
  };

  if (result) {
    const url =
      typeof window !== "undefined" ? `${window.location.origin}/reserva/${result.token}` : "";
    const lines = allEntries.map((c) => `• ${entryLabel(c)}`).join("\n");
    const msg = `${business.msg_confirmation ?? ""}\n\nCliente: ${name}\n${lines}\nTotal: ${formatBRL(grandTotal)}\nCódigo: ${result.code}\nGerenciar: ${url}`;
    const ics = buildIcs(
      allEntries.map((c) => {
        const start = new Date(buildSaoPauloISO(c.date, c.time));
        const dur = c.serviceIds.reduce((a, id) => a + (svcById.get(id)?.duration_minutes ?? 0), 0);
        return {
          title: `${c.serviceIds.map((id) => svcById.get(id)?.name ?? "").join(" + ")} — ${business.name}`,
          description: `Código ${result.code}. Gerenciar: ${url}`,
          location: business.address ?? "",
          start: start.toISOString(),
          end: new Date(start.getTime() + dur * 60000).toISOString(),
        };
      }),
    );
    return (
      <div className="card-soft">
        <div className="flex items-center gap-2 text-[var(--forest-deep)]">
          <CheckCircle2 className="h-6 w-6" />
          <h2 className="text-xl font-bold">Agendamento confirmado</h2>
        </div>
        <div className="mt-4 space-y-1 text-sm">
          <p>
            <b>Código:</b> {result.code}
          </p>
          <p>
            <b>Início:</b> {formatDateTimeBR(result.startsAt)}
          </p>
          <p>
            <b>Atendimentos:</b> {result.count}
          </p>
          <p>
            <b>Total:</b> {formatBRL(grandTotal)}
          </p>
        </div>
        <ul className="mt-3 text-sm list-disc pl-5 text-[var(--muted-foreground)]">
          {allEntries.map((c, i) => (
            <li key={i}>{entryLabel(c)}</li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          {business.whatsapp && (
            <a
              href={waLink(business.whatsapp, msg)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              Confirmar pelo WhatsApp
            </a>
          )}
          <a href={`/reserva/${result.token}`} className="btn-outline">
            Gerenciar reserva
          </a>
          <a
            href={icsDataUrl(ics)}
            download={`agendamento-${result.code}.ics`}
            className="btn-outline"
          >
            <CalendarPlus className="h-4 w-4 inline mr-1" /> Adicionar ao calendário
          </a>
          <a
            href={mailtoLink(
              email.trim(),
              `Seu agendamento em ${business.name} — código ${result.code}`,
              `${msg}\n\nAdicione também ao seu calendário pelo link da reserva.`,
            )}
            className="btn-outline"
          >
            <Mail className="h-4 w-4 inline mr-1" /> Enviar por e-mail
          </a>
          {business.address && (
            <a
              href={mapsLink(business.address)}
              target="_blank"
              rel="noreferrer"
              className="btn-outline"
            >
              Como chegar
            </a>
          )}
        </div>
        <p className="mt-4 text-xs text-[var(--muted-foreground)]">
          Guarde o link acima. Ele permite remarcar ou cancelar a reserva sem login.
        </p>
      </div>
    );
  }

  return (
    <div className="card-soft">
      <div className="flex items-center gap-2 mb-4">
        {step > 1 && (
          <button
            onClick={() => setStep((step - 1) as 1 | 2 | 3)}
            className="text-sm text-[var(--forest-deep)] flex items-center gap-1 font-semibold"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>
        )}
        <span className="ml-auto text-xs text-[var(--muted-foreground)]">Passo {step} de 4</span>
      </div>

      {cart.length > 0 && (
        <div className="mb-5 rounded-xl bg-[var(--cream-deep)] p-4">
          <p className="font-bold text-[var(--forest-deep)] text-sm">Atendimentos já escolhidos</p>
          <ul className="mt-2 space-y-2">
            {cart.map((c, i) => (
              <li key={i} className="flex items-center justify-between gap-3 text-sm">
                <span>{entryLabel(c)}</span>
                <button
                  onClick={() => setCart((prev) => prev.filter((_, j) => j !== i))}
                  className="text-[var(--destructive)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {step === 1 && (
        <div>
          <h2 className="text-xl font-bold text-[var(--forest-deep)]">Escolha os serviços</h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Você pode marcar mais de um; eles serão feitos em sequência.
          </p>
          <ul className="mt-4 grid gap-3">
            {services.map((s) => {
              const on = selected.includes(s.id);
              return (
                <li key={s.id}>
                  <button
                    onClick={() => toggleService(s.id)}
                    className={`w-full text-left rounded-xl border-2 p-4 transition ${on ? "border-[var(--forest-deep)] bg-[var(--cream-deep)]" : "border-transparent bg-[var(--muted)] hover:border-[var(--forest)]/40"}`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold text-lg">
                          {on ? "✓ " : ""}
                          {s.name}
                        </p>
                        {s.description && (
                          <p className="text-sm text-[var(--muted-foreground)]">{s.description}</p>
                        )}
                        <p className="text-xs mt-1 text-[var(--muted-foreground)]">
                          {s.duration_minutes} min
                        </p>
                      </div>
                      <span className="font-bold text-[var(--forest-deep)] whitespace-nowrap">
                        {formatBRL(s.price_cents)}
                      </span>
                    </div>
                  </button>
                  <MediaGallery items={parseMedia(s.media)} alt={`Fotos e vídeos de ${s.name}`} />
                </li>
              );
            })}
          </ul>
          {selected.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-semibold">
                Total: {formatBRL(totalPrice)} · {totalDuration} min
              </p>
              <button onClick={() => setStep(2)} className="mt-2 btn-primary w-full">
                Continuar
              </button>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 className="text-xl font-bold text-[var(--forest-deep)]">Escolha o profissional</h2>
          <ul className="mt-4 grid gap-3">
            <li>
              <button
                onClick={() => {
                  setProfessionalId("");
                  setStep(3);
                }}
                className={`w-full text-left rounded-xl border-2 p-4 ${!professionalId ? "border-[var(--forest-deep)] bg-[var(--cream-deep)]" : "border-transparent bg-[var(--muted)]"}`}
              >
                <p className="font-bold">Qualquer disponível</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Escolhemos o primeiro livre
                </p>
              </button>
            </li>
            {professionals.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => {
                    setProfessionalId(p.id);
                    setStep(3);
                  }}
                  className={`w-full text-left rounded-xl border-2 p-4 ${professionalId === p.id ? "border-[var(--forest-deep)] bg-[var(--cream-deep)]" : "border-transparent bg-[var(--muted)]"}`}
                >
                  <p className="font-bold">{p.name}</p>
                </button>
                <MediaGallery
                  items={parseMedia(p.media)}
                  alt={`Fotos e vídeos de ${p.name}`}
                  size="sm"
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {step === 3 && (
        <div>
          <h2 className="text-xl font-bold text-[var(--forest-deep)]">Escolha a data</h2>
          <input
            type="date"
            className="mt-4 w-full rounded-xl border-2 p-4 text-lg bg-[var(--cream)]"
            value={date}
            min={formatDateInputValue(new Date())}
            onChange={(e) => setDate(e.target.value)}
          />
          <button onClick={() => setStep(4)} className="mt-5 btn-primary w-full">
            Ver horários
          </button>
        </div>
      )}

      {step === 4 && (
        <div>
          <h2 className="text-xl font-bold text-[var(--forest-deep)]">Escolha o horário</h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            {chosen.map((s) => s.name).join(" + ")} · {totalDuration} min
          </p>
          {loadingSlots ? (
            <p className="mt-4 text-[var(--muted-foreground)]">Buscando horários livres…</p>
          ) : slots.length === 0 ? (
            <p className="mt-4 text-[var(--muted-foreground)]">
              Nenhum horário disponível nesse dia. Tente outra data.
            </p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button
                    key={s.time}
                    onClick={() => {
                      setTime(s.time);
                      setSlotPro(s.proId);
                    }}
                    className={`rounded-xl border-2 py-3 font-semibold ${time === s.time ? "border-[var(--forest-deep)] bg-[var(--forest-deep)] text-[var(--cream)]" : "border-transparent bg-[var(--muted)]"}`}
                  >
                    {s.time}
                  </button>
                ))}
              </div>
              {time && slotPro && (
                <p className="mt-3 text-sm text-[var(--muted-foreground)]">
                  Profissional: <b className="text-[var(--forest-deep)]">{proName(slotPro)}</b>
                </p>
              )}
            </>
          )}

          {time && (
            <div className="mt-6 space-y-4 border-t pt-6">
              <button onClick={addToCart} className="btn-outline w-full">
                <Plus className="h-4 w-4 inline mr-1" /> Adicionar outro atendimento
              </button>

              <h3 className="font-bold text-[var(--forest-deep)]">Seus dados</h3>
              <div>
                <label className="text-sm font-semibold">Nome completo</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">WhatsApp (com DDD)</label>
                <input
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  placeholder="(11) 90000-0000"
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">E-mail (opcional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
                />
              </div>

              <div className="rounded-xl bg-[var(--cream-deep)] p-4 text-sm">
                <p className="font-bold text-[var(--forest-deep)] mb-2">Pacto de agendamento</p>
                <p className="text-[var(--foreground)]/80">{business.pact_text}</p>
              </div>

              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-1 h-5 w-5"
                />
                <span>
                  Li e aceito o pacto de agendamento e o{" "}
                  <a href="/privacidade" className="underline">
                    aviso de privacidade
                  </a>
                  .
                </span>
              </label>

              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="mt-1 h-5 w-5"
                />
                <span>Quero receber lembretes e novidades pelo WhatsApp (opcional).</span>
              </label>

              <p className="text-sm font-semibold">Total geral: {formatBRL(grandTotal)}</p>

              {error && <p className="text-sm text-[var(--destructive)] font-semibold">{error}</p>}

              <button
                onClick={submit}
                disabled={
                  submitting ||
                  !accepted ||
                  name.trim().length < 2 ||
                  wa.replace(/\D/g, "").length < 10
                }
                className="btn-primary w-full disabled:opacity-50"
              >
                {submitting ? "Confirmando…" : "Confirmar agendamento"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

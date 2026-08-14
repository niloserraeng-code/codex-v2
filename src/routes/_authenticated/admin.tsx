import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Footer } from "@/components/Footer";
import {
  formatBRL,
  formatDateInputValue,
  buildSaoPauloISO,
  waLink,
  formatTimeBR,
  googleCalendarLink,
  downloadIcs,
} from "@/lib/format";
import {
  LogOut,
  Link2,
  Plus,
  Trash2,
  CheckCircle2,
  X,
  Calendar,
  Download,
  Upload,
} from "lucide-react";
import { IntegrationsTab } from "@/components/admin/IntegrationsTab";
import { BusinessDashboard } from "@/components/admin/BusinessDashboard";
import { PlatformDashboard } from "@/components/admin/PlatformDashboard";
import { BusinessesTab } from "@/components/admin/BusinessesTab";
import { MediaManager } from "@/components/admin/MediaManager";
import { parseMedia, type MediaItem } from "@/lib/media";
import { isDemoMode } from "@/lib/app-mode";
import { DemoAdmin } from "@/demo/DemoAdmin";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel — Consult Agenda Fácil" },
      { name: "description", content: "Painel administrativo." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

type Business = {
  id: string;
  slug: string;
  name: string;
  whatsapp: string | null;
  brand_primary: string | null;
  address: string | null;
  description: string | null;
};
type Service = {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number;
  active: boolean;
  media?: MediaItem[] | unknown;
};
type Professional = { id: string; name: string; active: boolean; media?: MediaItem[] | unknown };
type Appointment = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  customer_name: string;
  customer_whatsapp: string;
  service_id: string;
  professional_id: string;
};

const DAYS_PT = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function Admin() {
  return isDemoMode() ? <DemoAdmin /> : <ProductionAdmin />;
}

function ProductionAdmin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>("");
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [business, setBusiness] = useState<Business | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [tab, setTab] = useState<
    | "dashboard"
    | "today"
    | "week"
    | "services"
    | "professionals"
    | "hours"
    | "clients"
    | "settings"
    | "integrations"
    | "businesses"
    | "platform"
  >("dashboard");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      setEmail(userData.user.email ?? "");
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role,business_id")
        .eq("user_id", userData.user.id);
      const isAdmin = roles?.some((r) => r.role === "platform_admin") ?? false;
      setIsPlatformAdmin(isAdmin);
      const ownerBiz = roles?.find(
        (r) => r.role === "business_owner" || r.role === "business_admin",
      )?.business_id;

      if (isAdmin) {
        const { data: all } = await supabase.from("businesses").select("*").order("name");
        setBusinesses((all ?? []) as Business[]);
        // pick demo by default
        const demo = all?.find((b) => b.slug === "ney-cabeleireiros") ?? all?.[0];
        if (demo) setBusiness(demo as Business);
      } else if (ownerBiz) {
        const { data: biz } = await supabase
          .from("businesses")
          .select("*")
          .eq("id", ownerBiz)
          .maybeSingle();
        if (biz) setBusiness(biz as Business);
      }
      setLoading(false);
    })();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  if (loading)
    return <div className="min-h-screen grid place-items-center">Carregando painel…</div>;

  if (!business) {
    return (
      <div className="min-h-screen grid place-items-center px-5 text-center">
        <div>
          <h1 className="text-xl font-bold">Sem estabelecimento vinculado</h1>
          <p className="mt-2 text-[var(--muted-foreground)] text-sm">
            Peça a um administrador para vincular seu usuário a um estabelecimento.
          </p>
          <button onClick={signOut} className="mt-5 btn-outline">
            Sair
          </button>
        </div>
      </div>
    );
  }

  const publicUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/${business.slug}`
      : `/${business.slug}`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cream)]">
      <header className="bg-[var(--forest-deep)] text-[var(--cream)]">
        <div className="mx-auto max-w-5xl px-5 py-4 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-[var(--cream-deep)]">Painel</p>
            <h1 className="text-lg font-extrabold truncate">{business.name}</h1>
          </div>
          {isPlatformAdmin && businesses.length > 1 && (
            <select
              value={business.id}
              onChange={(e) => setBusiness(businesses.find((b) => b.id === e.target.value) ?? null)}
              className="rounded-lg text-[var(--foreground)] px-2 py-1 text-sm"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => {
              navigator.clipboard.writeText(publicUrl);
            }}
            className="text-sm inline-flex items-center gap-1 underline"
          >
            <Link2 className="h-4 w-4" /> Copiar link público
          </button>
          <button onClick={signOut} className="text-sm inline-flex items-center gap-1 underline">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
        <nav className="mx-auto max-w-5xl px-5 pb-2 flex gap-1 overflow-x-auto text-sm">
          {[
            ["dashboard", "Visão geral"],
            ["today", "Hoje"],
            ["week", "Semana"],
            ["services", "Serviços"],
            ["professionals", "Profissionais"],
            ["hours", "Horários"],
            ["clients", "Clientes"],
            ["settings", "Empresa"],
            ["integrations", "Integrações"],
            ...(isPlatformAdmin
              ? [
                  ["platform", "Plataforma"],
                  ["businesses", "Estabelecimentos"],
                ]
              : []),
          ].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k as typeof tab)}
              className={`px-3 py-2 rounded-t-lg font-semibold ${tab === k ? "bg-[var(--cream)] text-[var(--forest-deep)]" : "text-[var(--cream)]/80"}`}
            >
              {l}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 mx-auto max-w-5xl px-5 py-6 w-full">
        {tab === "dashboard" && <BusinessDashboard businessId={business.id} />}
        {(tab === "today" || tab === "week") && <AgendaTab business={business} mode={tab} />}
        {tab === "services" && <ServicesTab businessId={business.id} />}
        {tab === "professionals" && <ProfessionalsTab businessId={business.id} />}
        {tab === "hours" && <HoursTab businessId={business.id} />}
        {tab === "clients" && <ClientsTab businessId={business.id} />}
        {tab === "settings" && <SettingsTab business={business} onUpdate={setBusiness} />}
        {tab === "integrations" && <IntegrationsTab businessId={business.id} />}
        {tab === "platform" && isPlatformAdmin && <PlatformDashboard />}
        {tab === "businesses" && isPlatformAdmin && (
          <BusinessesTab
            onCreated={async () => {
              const { data: all } = await supabase.from("businesses").select("*").order("name");
              setBusinesses((all ?? []) as Business[]);
            }}
          />
        )}

        <p className="mt-6 text-xs text-[var(--muted-foreground)]">
          Sessão: {email}
          {isPlatformAdmin ? " · Administrador da plataforma" : ""}
        </p>
      </main>
      <Footer />
    </div>
  );
}

// ================= AGENDA =================
const ST_PT: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Não compareceu",
};

function AgendaTab({ business, mode }: { business: Business; mode: "today" | "week" }) {
  const [items, setItems] = useState<
    (Appointment & { service_name?: string; professional_name?: string; duration?: number })[]
  >([]);
  const [pros, setPros] = useState<Professional[]>([]);
  const [proFilter, setProFilter] = useState("all");
  const [hideCancelled, setHideCancelled] = useState(true);
  const [manual, setManual] = useState(false);
  const [q, setQ] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + (mode === "today" ? 1 : 7));
    const [{ data }, { data: p }] = await Promise.all([
      supabase
        .from("appointments")
        .select(
          "id,starts_at,ends_at,status,customer_name,customer_whatsapp,service_id,professional_id,services(name),professionals(name)",
        )
        .eq("business_id", business.id)
        .gte("starts_at", start.toISOString())
        .lt("starts_at", end.toISOString())
        .order("starts_at"),
      supabase.from("professionals").select("*").eq("business_id", business.id).order("name"),
    ]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = (data ?? []).map((r: any) => ({
      ...r,
      service_name: r.services?.name,
      professional_name: r.professionals?.name,
    }));
    setItems(rows);
    setPros((p ?? []) as Professional[]);
  };
  useEffect(() => {
    load();
  }, [business.id, mode]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const setStatus = async (
    id: string,
    status: "confirmed" | "completed" | "cancelled" | "no_show",
  ) => {
    const { error } = await supabase.rpc("admin_update_appointment_status", {
      _appointment_id: id,
      _status: status,
      _notes: undefined,
    });
    if (error) {
      flash(`Não foi possível atualizar: ${error.message}`);
      return;
    }
    flash(`Atendimento marcado como ${ST_PT[status]}.`);
    load();
  };

  /** Move o horário por RPC transacional; o banco revalida permissão, jornada, bloqueios e conflitos. */
  const move = async (a: Appointment, minutes: number) => {
    const newStart = new Date(new Date(a.starts_at).getTime() + minutes * 60000);
    const { error } = await supabase.rpc("admin_reschedule_appointment", {
      _appointment_id: a.id,
      _new_starts_at: newStart.toISOString(),
    });
    if (error) {
      flash(`Não foi possível mover: ${error.message}`);
      return;
    }
    flash(`Movido para ${formatTimeBR(newStart.toISOString())}.`);
    load();
  };

  const visible = items.filter(
    (a) =>
      (proFilter === "all" || a.professional_id === proFilter) &&
      (!hideCancelled || a.status !== "cancelled") &&
      (!q.trim() ||
        `${a.customer_name} ${a.customer_whatsapp} ${a.service_name ?? ""} ${a.professional_name ?? ""}`
          .toLowerCase()
          .includes(q.toLowerCase())),
  );

  const dayEvents = visible
    .filter((a) => a.status !== "cancelled")
    .map((a) => ({
      title: `${a.service_name ?? "Atendimento"} — ${a.customer_name}`,
      description: `${a.professional_name ?? ""} · ${a.customer_whatsapp}`,
      location: business.address ?? undefined,
      start: a.starts_at,
      end: a.ends_at,
    }));

  const days = Array.from(
    visible
      .reduce((map, a) => {
        const key = new Date(a.starts_at).toLocaleDateString("pt-BR", {
          timeZone: "America/Sao_Paulo",
        });
        const arr = map.get(key) ?? [];
        arr.push(a);
        map.set(key, arr);
        return map;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      }, new Map<string, typeof visible>())
      .entries(),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[var(--forest-deep)]">
          {mode === "today" ? "Agenda de hoje" : "Agenda consolidada — 7 dias"}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={proFilter}
            onChange={(e) => setProFilter(e.target.value)}
            className="rounded-xl border-2 px-3 py-2 text-sm bg-[var(--cream)]"
          >
            <option value="all">Todos os profissionais</option>
            {pros.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <label className="text-sm flex items-center gap-1">
            <input
              type="checkbox"
              checked={hideCancelled}
              onChange={(e) => setHideCancelled(e.target.checked)}
            />
            Ocultar cancelados
          </label>
          <button onClick={() => setManual(true)} className="btn-outline text-sm px-3 py-2">
            <Plus className="h-4 w-4 mr-1 inline" /> Manual
          </button>
          <button
            onClick={() => dayEvents.length && downloadIcs(`agenda-${business.slug}`, dayEvents)}
            disabled={dayEvents.length === 0}
            className="btn-outline text-sm px-3 py-2"
            title="Baixar arquivo .ics para Google Agenda, Apple Calendário ou Outlook"
          >
            <Download className="h-4 w-4 mr-1 inline" /> Exportar agenda
          </button>
        </div>
      </div>

      <input
        placeholder="Buscar cliente, serviço ou profissional"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="mt-3 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
      />

      {toast && (
        <p className="mt-3 rounded-xl bg-[var(--cream-deep)] px-4 py-3 text-sm font-semibold text-[var(--forest-deep)]">
          {toast}
        </p>
      )}

      <p className="mt-2 text-sm text-[var(--muted-foreground)]">
        {visible.length} atendimento(s) no período
        {proFilter !== "all" ? " para o profissional selecionado" : ""}.
      </p>

      {visible.length === 0 && (
        <p className="mt-6 text-[var(--muted-foreground)]">Nenhum agendamento no período.</p>
      )}

      {days.map(([day, list]) => (
        <section key={day} className="mt-6">
          <h3 className="font-bold text-[var(--forest-deep)]">{day}</h3>
          <ul className="mt-3 grid gap-3">
            {list.map((a) => {
              const ev = {
                title: `${a.service_name ?? "Atendimento"} — ${a.customer_name}`,
                description: `${a.professional_name ?? ""} · ${a.customer_whatsapp}`,
                location: business.address ?? undefined,
                start: a.starts_at,
                end: a.ends_at,
              };
              return (
                <li key={a.id} className="card-soft">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-[var(--forest-deep)]">
                        {formatTimeBR(a.starts_at)} – {formatTimeBR(a.ends_at)}
                      </p>
                      <p className="text-sm">
                        {a.service_name} · {a.professional_name}
                      </p>
                      <p className="text-sm text-[var(--muted-foreground)]">
                        {a.customer_name} · {a.customer_whatsapp}
                      </p>
                      <p className="text-xs mt-1">
                        <span className="rounded-full px-2 py-0.5 bg-[var(--cream-deep)] font-semibold">
                          {ST_PT[a.status] ?? a.status}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-end">
                      <a
                        href={waLink(
                          a.customer_whatsapp,
                          `Olá ${a.customer_name}! Sobre seu horário em ${business.name}.`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline px-3 py-2 text-sm"
                      >
                        WhatsApp
                      </a>
                      {a.status !== "confirmed" && a.status !== "cancelled" && (
                        <button
                          onClick={() => setStatus(a.id, "confirmed")}
                          className="btn-outline px-3 py-2 text-sm"
                        >
                          Confirmar
                        </button>
                      )}
                      {a.status !== "completed" && (
                        <button
                          onClick={() => setStatus(a.id, "completed")}
                          className="btn-outline px-3 py-2 text-sm"
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1 inline" /> Concluir
                        </button>
                      )}
                      {a.status !== "no_show" && a.status !== "cancelled" && (
                        <button
                          onClick={() => setStatus(a.id, "no_show")}
                          className="btn-outline px-3 py-2 text-sm"
                        >
                          Faltou
                        </button>
                      )}
                      {a.status !== "cancelled" && (
                        <button
                          onClick={() => setStatus(a.id, "cancelled")}
                          className="btn-outline px-3 py-2 text-sm"
                          style={{ color: "var(--destructive)", borderColor: "var(--destructive)" }}
                        >
                          <X className="h-4 w-4 mr-1 inline" /> Cancelar
                        </button>
                      )}
                    </div>
                  </div>

                  {a.status !== "cancelled" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                      <span className="text-[var(--muted-foreground)]">Mover:</span>
                      <button onClick={() => move(a, -30)} className="btn-outline px-3 py-1">
                        −30min
                      </button>
                      <button onClick={() => move(a, -15)} className="btn-outline px-3 py-1">
                        −15min
                      </button>
                      <button onClick={() => move(a, 15)} className="btn-outline px-3 py-1">
                        +15min
                      </button>
                      <button onClick={() => move(a, 30)} className="btn-outline px-3 py-1">
                        +30min
                      </button>
                      <button onClick={() => move(a, 1440)} className="btn-outline px-3 py-1">
                        <Calendar className="h-4 w-4 mr-1 inline" /> +1 dia
                      </button>
                      <a
                        href={googleCalendarLink(ev)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline px-3 py-1"
                      >
                        Google Agenda
                      </a>
                      <button
                        onClick={() =>
                          downloadIcs(
                            `atendimento-${formatTimeBR(a.starts_at).replace(":", "h")}`,
                            [ev],
                          )
                        }
                        className="btn-outline px-3 py-1"
                      >
                        .ics (Apple/Outlook)
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {manual && (
        <ManualBookingModal
          business={business}
          onClose={() => {
            setManual(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function ManualBookingModal({ business, onClose }: { business: Business; onClose: () => void }) {
  const [services, setServices] = useState<Service[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [serviceId, setServiceId] = useState("");
  const [proId, setProId] = useState("");
  const [date, setDate] = useState(formatDateInputValue(new Date()));
  const [time, setTime] = useState("09:00");
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: s }, { data: p }] = await Promise.all([
        supabase
          .from("services")
          .select("id,name,duration_minutes,price_cents,active")
          .eq("business_id", business.id)
          .eq("active", true),
        supabase
          .from("professionals")
          .select("id,name,active")
          .eq("business_id", business.id)
          .eq("active", true),
      ]);
      setServices((s ?? []) as Service[]);
      setProfessionals((p ?? []) as Professional[]);
      if (s?.[0]) setServiceId(s[0].id);
      if (p?.[0]) setProId(p[0].id);
    })();
  }, [business.id]);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    const { error } = await supabase.rpc("create_public_booking", {
      _business_slug: business.slug,
      _service_id: serviceId,
      _professional_id: proId,
      _starts_at: buildSaoPauloISO(date, time),
      _customer_name: name.trim(),
      _customer_whatsapp: wa.replace(/\D/g, ""),
      _customer_email: undefined,
      _marketing_optin: false,
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-5" onClick={onClose}>
      <div className="w-full max-w-md card-soft" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-[var(--forest-deep)]">Novo agendamento manual</h3>
        <div className="mt-4 space-y-3">
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.duration_minutes}min · {formatBRL(s.price_cents)}
              </option>
            ))}
          </select>
          <select
            value={proId}
            onChange={(e) => setProId(e.target.value)}
            className="w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
          >
            {professionals.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border-2 p-3 bg-[var(--cream)]"
            />
            <input
              type="time"
              value={time}
              step={900}
              onChange={(e) => setTime(e.target.value)}
              className="rounded-xl border-2 p-3 bg-[var(--cream)]"
            />
          </div>
          <input
            placeholder="Nome do cliente"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
          />
          <input
            placeholder="WhatsApp"
            value={wa}
            onChange={(e) => setWa(e.target.value)}
            className="w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
          />
          {err && <p className="text-sm text-[var(--destructive)]">{err}</p>}
          <div className="flex gap-2 justify-end">
            <button onClick={onClose} className="btn-outline">
              Cancelar
            </button>
            <button onClick={submit} disabled={busy} className="btn-primary">
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ================= SERVIÇOS =================
function ServicesTab({ businessId }: { businessId: string }) {
  const [items, setItems] = useState<Service[]>([]);
  const [form, setForm] = useState({ name: "", duration_minutes: 30, price_cents: 5000 });
  const load = async () => {
    const { data } = await supabase
      .from("services")
      .select("id,name,duration_minutes,price_cents,active,media")
      .eq("business_id", businessId)
      .order("sort_order");
    setItems((data ?? []) as unknown as Service[]);
  };
  useEffect(() => {
    load();
  }, [businessId]);
  const add = async () => {
    if (!form.name.trim()) return;
    await supabase.from("services").insert({ business_id: businessId, ...form });
    setForm({ name: "", duration_minutes: 30, price_cents: 5000 });
    load();
  };
  const remove = async (id: string) => {
    await supabase.from("services").update({ active: false }).eq("id", id);
    load();
  };
  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--forest-deep)]">Serviços</h2>
      <div className="card-soft mt-4 grid gap-3 sm:grid-cols-4">
        <input
          placeholder="Nome"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-xl border-2 p-3 bg-[var(--cream)] sm:col-span-2"
        />
        <input
          type="number"
          placeholder="Duração (min)"
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <input
          type="number"
          placeholder="Preço (centavos)"
          value={form.price_cents}
          onChange={(e) => setForm({ ...form, price_cents: Number(e.target.value) })}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <button onClick={add} className="btn-primary sm:col-span-4">
          <Plus className="h-4 w-4 inline mr-1" /> Adicionar serviço
        </button>
      </div>
      <ul className="mt-4 grid gap-2">
        {items
          .filter((i) => i.active)
          .map((s) => (
            <li key={s.id} className="card-soft">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold">{s.name}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {s.duration_minutes} min · {formatBRL(s.price_cents)}
                  </p>
                </div>
                <button onClick={() => remove(s.id)} className="text-[var(--destructive)]">
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
              <MediaManager
                businessId={businessId}
                entityId={s.id}
                table="services"
                value={parseMedia(s.media)}
                onChange={(next) =>
                  setItems((prev) => prev.map((i) => (i.id === s.id ? { ...i, media: next } : i)))
                }
              />
            </li>
          ))}
      </ul>
    </div>
  );
}

// ================= CLIENTES (cadastro leve) =================
type Client = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  marketing_opt_in: boolean;
  last_appointment_at: string | null;
};

function ClientsTab({ businessId }: { businessId: string }) {
  const [items, setItems] = useState<Client[]>([]);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "" });

  const load = async () => {
    const { data } = await supabase
      .from("clients")
      .select("id,full_name,phone,email,marketing_opt_in,last_appointment_at")
      .eq("business_id", businessId)
      .order("last_appointment_at", { ascending: false, nullsFirst: false })
      .limit(500);
    setItems((data ?? []) as Client[]);
  };
  useEffect(() => {
    load();
  }, [businessId]);

  const upsert = async (name: string, phone: string, email: string) => {
    await supabase.rpc("admin_upsert_client", {
      _business_id: businessId,
      _name: name,
      _phone: phone || "",
      _email: email || "",
      _marketing: false,
    });
  };

  const addManual = async () => {
    if (form.name.trim().length < 2) {
      setMsg("Informe o nome do cliente.");
      return;
    }
    setBusy(true);
    await upsert(form.name.trim(), form.phone.trim(), form.email.trim());
    setBusy(false);
    setForm({ name: "", phone: "", email: "" });
    setMsg("Cliente salvo.");
    load();
  };

  /** Importa CSV (nome, telefone, e-mail) ou vCard (.vcf exportado do celular) — 100% local, sem serviço pago. */
  const importFile = async (file: File) => {
    setBusy(true);
    setMsg(null);
    const text = await file.text();
    const rows: { name: string; phone: string; email: string }[] = [];

    if (/^BEGIN:VCARD/im.test(text)) {
      text.split(/END:VCARD/i).forEach((card) => {
        if (!/BEGIN:VCARD/i.test(card)) return;
        const name = card.match(/^FN[^:]*:(.+)$/im)?.[1]?.trim() ?? "";
        const phone = card.match(/^TEL[^:]*:(.+)$/im)?.[1]?.trim() ?? "";
        const email = card.match(/^EMAIL[^:]*:(.+)$/im)?.[1]?.trim() ?? "";
        if (name) rows.push({ name, phone, email });
      });
    } else {
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const sep = lines[0]?.includes(";") ? ";" : ",";
      const header = (lines[0] ?? "").toLowerCase();
      const hasHeader = /nome|name/.test(header);
      (hasHeader ? lines.slice(1) : lines).forEach((line) => {
        const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
        const name = cols[0] ?? "";
        const phone = cols[1] ?? "";
        const email = cols[2] ?? "";
        if (name.length >= 2) rows.push({ name, phone, email });
      });
    }

    let ok = 0;
    for (const r of rows) {
      try {
        await upsert(r.name, r.phone, r.email);
        ok++;
      } catch {
        /* ignora linha inválida */
      }
    }
    setBusy(false);
    setMsg(
      rows.length
        ? `${ok} de ${rows.length} contato(s) importado(s).`
        : "Não encontrei contatos no arquivo.",
    );
    load();
  };

  const exportCsv = () => {
    const csv = [
      "nome,telefone,email",
      ...items.map((c) => `"${c.full_name}","${c.phone ?? ""}","${c.email ?? ""}"`),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "clientes.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const filtered = items.filter((c) =>
    `${c.full_name} ${c.phone ?? ""} ${c.email ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--forest-deep)]">Clientes</h2>
      <p className="text-sm text-[var(--muted-foreground)] mt-1">
        Cadastro leve, criado automaticamente a partir dos agendamentos — e você também pode
        importar do celular ou de outra base.
      </p>

      <div className="card-soft mt-4 grid gap-3 sm:grid-cols-4">
        <input
          placeholder="Nome"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-xl border-2 p-3 bg-[var(--cream)] sm:col-span-2"
        />
        <input
          placeholder="WhatsApp"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <input
          placeholder="E-mail (opcional)"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <button onClick={addManual} disabled={busy} className="btn-primary sm:col-span-2">
          <Plus className="h-4 w-4 inline mr-1" /> Adicionar cliente
        </button>
        <label className="btn-outline sm:col-span-1 text-center cursor-pointer">
          <Upload className="h-4 w-4 inline mr-1" /> Importar CSV/contatos
          <input
            type="file"
            accept=".csv,.txt,.vcf,text/csv,text/vcard"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importFile(f);
              e.target.value = "";
            }}
          />
        </label>
        <button onClick={exportCsv} className="btn-outline sm:col-span-1">
          <Download className="h-4 w-4 inline mr-1" /> Exportar CSV
        </button>
        <p className="sm:col-span-4 text-xs text-[var(--muted-foreground)]">
          CSV com colunas nome, telefone, e-mail — ou arquivo .vcf exportado da agenda do celular.
          Contatos repetidos são unificados pelo WhatsApp.
        </p>
      </div>

      {msg && (
        <p className="mt-3 rounded-xl bg-[var(--cream-deep)] px-4 py-3 text-sm font-semibold text-[var(--forest-deep)]">
          {msg}
        </p>
      )}

      <input
        placeholder="Buscar por nome, WhatsApp ou e-mail"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="mt-4 w-full rounded-xl border-2 p-3 bg-[var(--cream)]"
      />
      {filtered.length === 0 && (
        <p className="mt-6 text-[var(--muted-foreground)]">Nenhum cliente encontrado.</p>
      )}
      <ul className="mt-4 grid gap-2">
        {filtered.map((c) => (
          <li key={c.id} className="card-soft">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">{c.full_name}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {c.phone ?? "sem WhatsApp"}
                  {c.email ? ` · ${c.email}` : ""}
                </p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  {c.last_appointment_at
                    ? `Último atendimento: ${new Date(c.last_appointment_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`
                    : "Sem atendimentos registrados"}
                  {c.marketing_opt_in ? " · aceita novidades" : ""}
                </p>
              </div>
              {c.phone && (
                <a
                  href={waLink(c.phone, `Olá ${c.full_name}!`)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline px-3 py-2 text-sm"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ================= PROFISSIONAIS =================

function ProfessionalsTab({ businessId }: { businessId: string }) {
  const [items, setItems] = useState<Professional[]>([]);
  const [name, setName] = useState("");
  const load = async () => {
    const { data } = await supabase
      .from("professionals")
      .select("id,name,active,media")
      .eq("business_id", businessId);
    setItems((data ?? []) as unknown as Professional[]);
  };
  useEffect(() => {
    load();
  }, [businessId]);
  const add = async () => {
    if (!name.trim()) return;
    await supabase.from("professionals").insert({ business_id: businessId, name: name.trim() });
    setName("");
    load();
  };
  const remove = async (id: string) => {
    await supabase.from("professionals").update({ active: false }).eq("id", id);
    load();
  };
  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--forest-deep)]">Profissionais</h2>
      <div className="card-soft mt-4 flex gap-2">
        <input
          placeholder="Nome do profissional"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <button onClick={add} className="btn-primary">
          Adicionar
        </button>
      </div>
      <ul className="mt-4 grid gap-2">
        {items
          .filter((i) => i.active)
          .map((p) => (
            <li key={p.id} className="card-soft">
              <div className="flex justify-between items-center">
                <p className="font-bold">{p.name}</p>
                <button onClick={() => remove(p.id)} className="text-[var(--destructive)]">
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
              <MediaManager
                businessId={businessId}
                entityId={p.id}
                table="professionals"
                value={parseMedia(p.media)}
                onChange={(next) =>
                  setItems((prev) => prev.map((i) => (i.id === p.id ? { ...i, media: next } : i)))
                }
              />
            </li>
          ))}
      </ul>
    </div>
  );
}

// ================= HORÁRIOS E BLOQUEIOS =================
type Hours = {
  id?: string;
  day_of_week: number;
  open_time: string;
  close_time: string;
  lunch_start: string | null;
  lunch_end: string | null;
  closed: boolean;
  business_id?: string;
};
type Block = { id: string; starts_at: string; ends_at: string; reason: string | null };

function HoursTab({ businessId }: { businessId: string }) {
  const [hours, setHours] = useState<Hours[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [nb, setNb] = useState({
    date: formatDateInputValue(new Date()),
    start: "12:30",
    end: "13:00",
    reason: "",
  });

  const load = async () => {
    const { data: h } = await supabase
      .from("business_hours")
      .select("*")
      .eq("business_id", businessId)
      .order("day_of_week");
    setHours((h ?? []) as Hours[]);
    const { data: b } = await supabase
      .from("schedule_blocks")
      .select("id,starts_at,ends_at,reason")
      .eq("business_id", businessId)
      .order("starts_at");
    setBlocks((b ?? []) as Block[]);
  };
  useEffect(() => {
    load();
  }, [businessId]);

  const save = async (h: Hours) => {
    if (h.id) {
      await supabase
        .from("business_hours")
        .update({
          open_time: h.open_time,
          close_time: h.close_time,
          lunch_start: h.lunch_start,
          lunch_end: h.lunch_end,
          closed: h.closed,
        })
        .eq("id", h.id);
    }
    load();
  };
  const addBlock = async () => {
    await supabase.from("schedule_blocks").insert({
      business_id: businessId,
      starts_at: buildSaoPauloISO(nb.date, nb.start),
      ends_at: buildSaoPauloISO(nb.date, nb.end),
      reason: nb.reason || null,
    });
    load();
  };
  const removeBlock = async (id: string) => {
    await supabase.from("schedule_blocks").delete().eq("id", id);
    load();
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--forest-deep)]">Horários por dia</h2>
      <div className="mt-4 grid gap-2">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const h = hours.find((x) => x.day_of_week === d) ?? {
            day_of_week: d,
            open_time: "09:00",
            close_time: "18:00",
            lunch_start: null,
            lunch_end: null,
            closed: true,
          };
          return (
            <div key={d} className="card-soft grid gap-2 sm:grid-cols-6 items-center">
              <p className="font-bold sm:col-span-1">{DAYS_PT[d]}</p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!h.closed}
                  onChange={(e) => save({ ...h, closed: !e.target.checked })}
                />
                Aberto
              </label>
              <input
                type="time"
                value={h.open_time.slice(0, 5)}
                onChange={(e) => save({ ...h, open_time: e.target.value })}
                className="rounded-xl border-2 p-2 bg-[var(--cream)]"
              />
              <input
                type="time"
                value={h.close_time.slice(0, 5)}
                onChange={(e) => save({ ...h, close_time: e.target.value })}
                className="rounded-xl border-2 p-2 bg-[var(--cream)]"
              />
              <input
                type="time"
                placeholder="Almoço"
                value={h.lunch_start?.slice(0, 5) ?? ""}
                onChange={(e) => save({ ...h, lunch_start: e.target.value || null })}
                className="rounded-xl border-2 p-2 bg-[var(--cream)]"
              />
              <input
                type="time"
                placeholder="Fim almoço"
                value={h.lunch_end?.slice(0, 5) ?? ""}
                onChange={(e) => save({ ...h, lunch_end: e.target.value || null })}
                className="rounded-xl border-2 p-2 bg-[var(--cream)]"
              />
            </div>
          );
        })}
      </div>

      <h3 className="mt-8 text-lg font-bold text-[var(--forest-deep)]">Bloqueios pontuais</h3>
      <div className="card-soft mt-3 grid gap-2 sm:grid-cols-5">
        <input
          type="date"
          value={nb.date}
          onChange={(e) => setNb({ ...nb, date: e.target.value })}
          className="rounded-xl border-2 p-2 bg-[var(--cream)]"
        />
        <input
          type="time"
          value={nb.start}
          onChange={(e) => setNb({ ...nb, start: e.target.value })}
          className="rounded-xl border-2 p-2 bg-[var(--cream)]"
        />
        <input
          type="time"
          value={nb.end}
          onChange={(e) => setNb({ ...nb, end: e.target.value })}
          className="rounded-xl border-2 p-2 bg-[var(--cream)]"
        />
        <input
          placeholder="Motivo"
          value={nb.reason}
          onChange={(e) => setNb({ ...nb, reason: e.target.value })}
          className="rounded-xl border-2 p-2 bg-[var(--cream)] sm:col-span-2"
        />
        <button onClick={addBlock} className="btn-primary sm:col-span-5">
          Adicionar bloqueio
        </button>
      </div>
      <ul className="mt-3 grid gap-2">
        {blocks.map((b) => (
          <li key={b.id} className="card-soft flex justify-between items-center">
            <div>
              <p className="font-bold">
                {new Date(b.starts_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} →{" "}
                {new Date(b.ends_at).toLocaleTimeString("pt-BR", {
                  timeZone: "America/Sao_Paulo",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              {b.reason && <p className="text-sm text-[var(--muted-foreground)]">{b.reason}</p>}
            </div>
            <button onClick={() => removeBlock(b.id)} className="text-[var(--destructive)]">
              <Trash2 className="h-5 w-5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ================= SETTINGS =================
function SettingsTab({
  business,
  onUpdate,
}: {
  business: Business;
  onUpdate: (b: Business) => void;
}) {
  const [name, setName] = useState(business.name);
  const [description, setDescription] = useState(business.description ?? "");
  const [address, setAddress] = useState(business.address ?? "");
  const [wa, setWa] = useState(business.whatsapp ?? "");
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    const { data, error } = await supabase
      .from("businesses")
      .update({
        name,
        description,
        address,
        whatsapp: wa,
      })
      .eq("id", business.id)
      .select()
      .single();
    if (error) {
      setMsg(error.message);
      return;
    }
    onUpdate(data as Business);
    setMsg("Salvo!");
  };
  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--forest-deep)]">Dados da empresa</h2>
      <div className="card-soft mt-4 grid gap-3">
        <label className="text-sm font-semibold">Nome</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <label className="text-sm font-semibold">Descrição</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <label className="text-sm font-semibold">Endereço</label>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <label className="text-sm font-semibold">WhatsApp (somente números, com DDI 55)</label>
        <input
          value={wa}
          onChange={(e) => setWa(e.target.value)}
          placeholder="5511900000000"
          className="rounded-xl border-2 p-3 bg-[var(--cream)]"
        />
        <button onClick={save} className="btn-primary">
          Salvar
        </button>
        {msg && <p className="text-sm font-semibold">{msg}</p>}
      </div>
    </div>
  );
}

export type DemoBusiness = {
  id: string;
  slug: string;
  name: string;
  description: string;
  address: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  logo_url: string | null;
  pact_text: string;
  msg_confirmation: string;
  timezone: string;
};

export type DemoService = {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_cents: number;
};

export type DemoProfessional = { id: string; name: string };
export type DemoHours = {
  day_of_week: number;
  open_time: string;
  close_time: string;
  lunch_start: string | null;
  lunch_end: string | null;
  closed: boolean;
};

export type DemoBooking = {
  token: string;
  code: string;
  customerName: string;
  customerWhatsapp: string;
  startsAt: string;
  items: Array<{ serviceId: string; professionalId: string; startsAt: string }>;
  status: "confirmed" | "cancelled";
};

const storageKey = "consult-agenda-demo-bookings-v1";

export const demoBusiness: DemoBusiness = {
  id: "demo-business",
  slug: "ney-cabeleireiros",
  name: "Ney Cabeleireiros — Demonstração",
  description: "Salão fictício para experimentar o fluxo de agendamento.",
  address: "Rua da Demonstração, 123 — Goiânia, GO",
  phone: "(62) 99999-0000",
  whatsapp: "62999990000",
  instagram: "consultai.demo",
  logo_url: null,
  pact_text: "Dados fictícios para demonstração. Chegue no horário combinado.",
  msg_confirmation: "Agendamento de demonstração confirmado.",
  timezone: "America/Sao_Paulo",
};

export const demoServices: DemoService[] = [
  {
    id: "corte",
    name: "Corte",
    description: "Corte masculino",
    duration_minutes: 30,
    price_cents: 5000,
  },
  {
    id: "barba",
    name: "Barba",
    description: "Barba completa",
    duration_minutes: 30,
    price_cents: 4500,
  },
  {
    id: "corte-barba",
    name: "Corte + Barba",
    description: "Pacote completo",
    duration_minutes: 60,
    price_cents: 9000,
  },
  {
    id: "acabamento",
    name: "Acabamento",
    description: "Acabamento rápido",
    duration_minutes: 20,
    price_cents: 2500,
  },
];

export const demoProfessionals: DemoProfessional[] = [
  { id: "ney", name: "Ney — Demonstração" },
  { id: "bia", name: "Bia — Demonstração" },
  { id: "leo", name: "Léo — Demonstração" },
];

export const demoHours: DemoHours[] = Array.from({ length: 7 }, (_, day_of_week) => ({
  day_of_week,
  open_time: "08:00:00",
  close_time: "19:00:00",
  lunch_start: "12:30:00",
  lunch_end: "13:00:00",
  closed: day_of_week === 0,
}));

const hasWindow = () => typeof window !== "undefined";

export const readDemoBookings = (): DemoBooking[] => {
  if (!hasWindow()) return [];
  try {
    return JSON.parse(window.localStorage.getItem(storageKey) ?? "[]") as DemoBooking[];
  } catch {
    return [];
  }
};

const saveDemoBookings = (bookings: DemoBooking[]) => {
  if (hasWindow()) window.localStorage.setItem(storageKey, JSON.stringify(bookings));
};

export const resetDemoData = () => {
  if (hasWindow()) window.localStorage.removeItem(storageKey);
};

const buildIso = (date: string, time: string) => `${date}T${time}:00-03:00`;

const durationFor = (serviceId: string) =>
  demoServices.find((service) => service.id === serviceId)?.duration_minutes ?? 0;

const overlaps = (start: number, end: number, candidateStart: number, candidateEnd: number) =>
  start < candidateEnd && end > candidateStart;

export const demoAvailableSlots = (date: string, serviceIds: string[], professionalId?: string) => {
  const weekday = new Date(`${date}T12:00:00`).getDay();
  if (weekday === 0) return [];
  const duration = serviceIds.reduce((total, id) => total + durationFor(id), 0);
  const candidates = professionalId
    ? demoProfessionals.filter((professional) => professional.id === professionalId)
    : demoProfessionals;
  const bookings = readDemoBookings().filter((booking) => booking.status === "confirmed");
  const starts = [...Array(22)].map((_, index) => {
    const minutes = 8 * 60 + index * 30;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  });

  return starts.flatMap((time) => {
    const start = new Date(buildIso(date, time));
    const end = new Date(start.getTime() + duration * 60_000);
    const isLunch = time >= "12:30" && time < "13:00";
    if (isLunch || end.getHours() > 19 || (end.getHours() === 19 && end.getMinutes() > 0))
      return [];
    const free = candidates.find(
      (professional) =>
        !bookings.some((booking) =>
          booking.items.some((item) => {
            if (item.professionalId !== professional.id) return false;
            const itemStart = new Date(item.startsAt).getTime();
            const itemEnd = itemStart + durationFor(item.serviceId) * 60_000;
            return overlaps(start.getTime(), end.getTime(), itemStart, itemEnd);
          }),
        ),
    );
    return free
      ? [
          {
            slot_start: start.toISOString(),
            professional_id: free.id,
            professional_name: free.name,
          },
        ]
      : [];
  });
};

export const createDemoBooking = (input: Omit<DemoBooking, "token" | "code" | "status">) => {
  const items = input.items;
  const first = items[0];
  if (!first) throw new Error("Selecione ao menos um atendimento.");
  const date = first.startsAt.slice(0, 10);
  const available = demoAvailableSlots(
    date,
    items.map((item) => item.serviceId),
    first.professionalId,
  );
  if (!available.some((slot) => slot.slot_start === new Date(first.startsAt).toISOString())) {
    throw new Error("Esse horário acabou de ser reservado. Escolha outro horário.");
  }
  const token = `demo-${Math.random().toString(36).slice(2, 12)}`;
  const booking: DemoBooking = {
    ...input,
    token,
    code: `DEMO-${String(readDemoBookings().length + 1).padStart(4, "0")}`,
    status: "confirmed",
  };
  saveDemoBookings([...readDemoBookings(), booking]);
  return booking;
};

export const findDemoBooking = (token: string) =>
  readDemoBookings().find((booking) => booking.token === token);

export const cancelDemoBooking = (token: string) =>
  saveDemoBookings(
    readDemoBookings().map((booking) =>
      booking.token === token ? { ...booking, status: "cancelled" } : booking,
    ),
  );

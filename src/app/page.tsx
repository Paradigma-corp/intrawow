import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createLead } from "@/lib/actions";
import {
  COUNTRY_OPTIONS,
  SERVICE_TYPES,
} from "@/lib/templates";
import {
  PaymentKind,
  PaymentStatus,
  Prisma,
  RequirementStatus,
} from "@/generated/prisma";

type LeadWithRelations = Prisma.LeadGetPayload<{
  include: { requirements: true; payments: true };
}>;

function formatDate(value?: Date | null) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-AR").format(value);
}

function formatMoney(value: Prisma.Decimal | number) {
  const numeric = typeof value === "number" ? value : Number(value);
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(numeric);
}

function completion(lead: LeadWithRelations) {
  const relevant = lead.requirements.filter((req) => !req.isOptional);
  if (!relevant.length) return 0;
  const done = relevant.filter((req) => req.status === RequirementStatus.COMPLETED).length;
  return Math.round((done / relevant.length) * 100);
}

function paymentSummary(payments: LeadWithRelations["payments"]) {
  const deposit = payments.find((p) => p.kind === PaymentKind.DEPOSIT);
  const balance = payments.find((p) => p.kind === PaymentKind.BALANCE);
  return {
    deposit,
    balance,
  };
}

function statusBadge(status?: PaymentStatus | RequirementStatus) {
  const map: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-800 border-amber-200",
    IN_PROGRESS: "bg-sky-100 text-sky-800 border-sky-200",
    COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-200",
    PAID: "bg-emerald-100 text-emerald-800 border-emerald-200",
    VALIDATED: "bg-indigo-100 text-indigo-800 border-indigo-200",
  };
  const label: Record<string, string> = {
    PENDING: "Pendiente",
    IN_PROGRESS: "En proceso",
    COMPLETED: "Completado",
    PAID: "Pagado",
    VALIDATED: "Validado",
  };
  const classes = map[status ?? ""] ?? "bg-zinc-100 text-zinc-800 border-zinc-200";
  return <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${classes}`}>{label[status ?? ""] ?? status}</span>;
}

function countryLabel(code: string) {
  return COUNTRY_OPTIONS.find((c) => c.code === code)?.label ?? code;
}

function LeadRow({ lead }: { lead: LeadWithRelations }) {
  const { deposit, balance } = paymentSummary(lead.payments);
  return (
    <tr className="border-b border-white/10 hover:bg-white/10 transition">
      <td className="px-3 py-2 font-medium">{lead.owner}</td>
      <td className="px-3 py-2">
        <div className="font-semibold text-white">{lead.clientName}</div>
        <div className="text-sm text-zinc-300">{lead.phone || "Sin teléfono"}</div>
      </td>
      <td className="px-3 py-2">{lead.petName}</td>
      <td className="px-3 py-2">
        <div className="font-semibold">{countryLabel(lead.destinationCountry)}</div>
        <div className="text-sm text-zinc-300">{lead.destinationCity || "Sin ciudad"}</div>
      </td>
      <td className="px-3 py-2">{formatDate(lead.travelDate)}</td>
      <td className="px-3 py-2">{lead.serviceType}</td>
      <td className="px-3 py-2">
        <div className="font-semibold">{completion(lead)}%</div>
        <div className="text-xs text-zinc-300">
          {lead.requirements.filter((r) => r.status === RequirementStatus.COMPLETED).length} / {lead.requirements.length} items
        </div>
      </td>
      <td className="px-3 py-2 space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase text-zinc-300">70%</span>
          {statusBadge(deposit?.status)}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase text-zinc-300">30%</span>
          {statusBadge(balance?.status)}
        </div>
      </td>
      <td className="px-3 py-2">{formatMoney(lead.price)}</td>
      <td className="px-3 py-2 text-right">
        <Link
          href={`/leads/${lead.id}`}
          className="rounded-full bg-white text-slate-900 px-4 py-2 text-sm font-semibold shadow hover:-translate-y-[1px] hover:shadow-md transition"
        >
          Ver detalle
        </Link>
      </td>
    </tr>
  );
}

function CreateLeadForm() {
  return (
    <form action={createLead} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg backdrop-blur lg:grid-cols-3">
      <div className="lg:col-span-3 flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-200">Nuevo expediente</p>
          <h2 className="text-xl font-semibold text-white">Crear lead</h2>
        </div>
        <button className="rounded-full bg-white px-5 py-2 font-semibold text-slate-900 shadow hover:-translate-y-[1px] transition">
          Guardar
        </button>
      </div>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Propietario / ejecutivo
        <input name="owner" required className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="Ej. Ana Pérez" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Cliente
        <input name="clientName" required className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="Nombre del cliente" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Teléfono
        <input name="phone" className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="+54 9 ..." />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Mascota
        <input name="petName" required className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="Nombre de la mascota" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        País destino
        <select name="destinationCountry" className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white">
          {COUNTRY_OPTIONS.map((country) => (
            <option key={country.code} value={country.code} className="text-slate-900">
              {country.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Ciudad destino
        <input name="destinationCity" className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="Ciudad" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Fecha probable
        <input type="date" name="travelDate" className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Precio del servicio (USD)
        <input type="number" step="0.01" name="price" required className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="0" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-zinc-200">
        Tipo de servicio
        <select name="serviceType" className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white">
          {SERVICE_TYPES.map((type) => (
            <option key={type} value={type} className="text-slate-900">
              {type}
            </option>
          ))}
        </select>
      </label>
      <label className="lg:col-span-3 flex flex-col gap-1 text-sm text-zinc-200">
        Notas
        <textarea name="notes" rows={2} className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400" placeholder="Detalle rápido del viaje o restricciones" />
      </label>
    </form>
  );
}

export default async function Home() {
  const leads = await prisma.lead.findMany({
    include: { requirements: true, payments: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-black text-white">
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <header className="flex flex-col gap-2">
          <p className="text-sm uppercase tracking-[0.2em] text-emerald-200">Wow Travel · Traslado de mascotas</p>
          <h1 className="text-3xl font-semibold leading-tight">Panel interno · Leads y trazabilidad</h1>
          <p className="text-zinc-200">
            Gestiona expedientes, checklist de requisitos y pagos 70/30 en un solo lugar.
          </p>
        </header>

        <CreateLeadForm />

        <section className="rounded-2xl border border-white/10 bg-white/5 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <p className="text-sm text-zinc-300">Expedientes activos</p>
              <h2 className="text-xl font-semibold">Leads</h2>
            </div>
            <span className="rounded-full bg-white/10 px-4 py-2 text-sm text-zinc-100">
              {leads.length} en total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-white/5 text-left text-xs uppercase tracking-wide text-zinc-300">
                <tr>
                  <th className="px-3 py-2 font-semibold">Propietario</th>
                  <th className="px-3 py-2 font-semibold">Cliente</th>
                  <th className="px-3 py-2 font-semibold">Mascota</th>
                  <th className="px-3 py-2 font-semibold">Destino</th>
                  <th className="px-3 py-2 font-semibold">Fecha</th>
                  <th className="px-3 py-2 font-semibold">Servicio</th>
                  <th className="px-3 py-2 font-semibold">% Checklist</th>
                  <th className="px-3 py-2 font-semibold">Pagos</th>
                  <th className="px-3 py-2 font-semibold">Precio</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <LeadRow key={lead.id} lead={lead} />
                ))}
                {leads.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-3 py-6 text-center text-zinc-300">
                      Aún no hay leads creados. Completa el formulario para iniciar un expediente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

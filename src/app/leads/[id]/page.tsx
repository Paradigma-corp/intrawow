import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addAttachment,
  addRequirement,
  applyCountryTemplate,
  updateLead,
  updatePayment,
  updateRequirement,
} from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import {
  COUNTRY_OPTIONS,
  SERVICE_TYPES,
  getCountryTemplates,
} from "@/lib/templates";
import {
  PaymentKind,
  PaymentStatus,
  Prisma,
  RequirementStatus,
} from "@/generated/prisma";

type LeadWithDetails = Prisma.LeadGetPayload<{
  include: {
    requirements: { include: { attachments: true } };
    payments: true;
  };
}>;

function formatDate(value?: Date | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-CA").format(value);
}

function formatDisplayDate(value?: Date | null) {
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

function completion(lead: LeadWithDetails) {
  const relevant = lead.requirements.filter((req) => !req.isOptional);
  if (!relevant.length) return 0;
  const done = relevant.filter((req) => req.status === RequirementStatus.COMPLETED).length;
  return Math.round((done / relevant.length) * 100);
}

function StatusSelect({
  defaultValue,
  name,
}: {
  defaultValue: RequirementStatus;
  name: string;
}) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white"
    >
      <option value={RequirementStatus.PENDING} className="text-slate-900">
        Pendiente
      </option>
      <option value={RequirementStatus.IN_PROGRESS} className="text-slate-900">
        En proceso
      </option>
      <option value={RequirementStatus.COMPLETED} className="text-slate-900">
        Completado
      </option>
    </select>
  );
}

function PaymentStatusSelect({
  defaultValue,
  name,
}: {
  defaultValue: PaymentStatus;
  name: string;
}) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white"
    >
      <option value={PaymentStatus.PENDING} className="text-slate-900">
        Pendiente
      </option>
      <option value={PaymentStatus.PAID} className="text-slate-900">
        Pagado
      </option>
      <option value={PaymentStatus.VALIDATED} className="text-slate-900">
        Validado
      </option>
    </select>
  );
}

function RequirementCard({
  requirement,
  leadId,
}: {
  requirement: LeadWithDetails["requirements"][number];
  leadId: number;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-lg font-semibold text-white">{requirement.name}</h4>
            {requirement.isOptional && (
              <span className="rounded-full bg-white/10 px-2 py-1 text-xs text-zinc-200">Opcional</span>
            )}
            {requirement.isCustom && (
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-900">
                Agregado
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-300">Última actualización: {formatDisplayDate(requirement.updatedAt)}</p>
        </div>
        <form action={updateRequirement} className="flex items-center gap-3">
          <input type="hidden" name="id" value={requirement.id} />
          <input type="hidden" name="leadId" value={leadId} />
          <StatusSelect name="status" defaultValue={requirement.status} />
          <button className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow">
            Guardar
          </button>
        </form>
      </div>
      <form action={updateRequirement} className="mt-3 flex flex-col gap-2">
        <input type="hidden" name="id" value={requirement.id} />
        <input type="hidden" name="leadId" value={leadId} />
        <label className="text-sm text-zinc-200">
          Comentarios
          <textarea
            name="comments"
            defaultValue={requirement.comments ?? ""}
            rows={2}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400"
            placeholder="Notas rápidas sobre este requisito"
          />
        </label>
        <div className="flex items-center justify-between">
          <StatusSelect name="status" defaultValue={requirement.status} />
          <button className="rounded-lg border border-white/20 px-3 py-2 text-sm text-white hover:border-white/40">
            Actualizar comentario
          </button>
        </div>
      </form>

      <div className="mt-3 space-y-2">
        <p className="text-sm font-semibold text-zinc-100">Evidencias</p>
        {requirement.attachments.length === 0 && (
          <p className="text-sm text-zinc-300">Sin archivos adjuntos aún.</p>
        )}
        {requirement.attachments.map((attachment) => (
          <div key={attachment.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
            <div>
              <p className="font-semibold">{attachment.fileName}</p>
              <p className="text-xs text-zinc-300">Subido: {formatDisplayDate(attachment.uploadedAt)}</p>
            </div>
            <Link
              href={attachment.filePath}
              className="text-emerald-200 underline-offset-2 hover:underline"
              target="_blank"
            >
              Ver
            </Link>
          </div>
        ))}
        <form action={addAttachment} className="flex flex-col gap-2 rounded-lg border border-dashed border-white/20 bg-white/5 px-3 py-3">
          <input type="hidden" name="requirementId" value={requirement.id} />
          <input type="hidden" name="leadId" value={leadId} />
          <label className="text-sm text-zinc-200">
            Subir archivos
            <input
              type="file"
              name="files"
              multiple
              className="mt-1 block w-full text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-500 file:px-3 file:py-2 file:font-semibold file:text-slate-900"
            />
          </label>
          <button className="w-fit rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow">
            Adjuntar
          </button>
        </form>
      </div>
    </div>
  );
}

function PaymentCard({
  payment,
  leadId,
}: {
  payment: LeadWithDetails["payments"][number];
  leadId: number;
}) {
  const label = payment.kind === PaymentKind.DEPOSIT ? "Pago 1 · 70%" : "Pago 2 · 30%";
  return (
    <form
      action={updatePayment}
      className="rounded-xl border border-white/10 bg-white/5 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-300">{label}</p>
          <h4 className="text-xl font-semibold text-white">{formatMoney(payment.amount)}</h4>
        </div>
        <PaymentStatusSelect name="status" defaultValue={payment.status} />
      </div>
      <input type="hidden" name="id" value={payment.id} />
      <input type="hidden" name="leadId" value={leadId} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-sm text-zinc-200">
          Monto
          <input
            type="number"
            step="0.01"
            name="amount"
            defaultValue={Number(payment.amount)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Fecha de pago/validación
          <input
            type="date"
            name="paidAt"
            defaultValue={formatDate(payment.paidAt)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
      </div>
      <button className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow">
        Guardar pago
      </button>
    </form>
  );
}

function CountryTemplateForm({ lead }: { lead: LeadWithDetails }) {
  const templateRequirements = getCountryTemplates(lead.destinationCountry);
  return (
    <form
      action={applyCountryTemplate}
      className="rounded-xl border border-white/10 bg-white/5 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-200">Opcional</p>
          <h3 className="text-lg font-semibold text-white">Cargar requisitos por país</h3>
          <p className="text-sm text-zinc-300">
            Al aplicar se reemplaza el checklist actual por el set predeterminado del país.
          </p>
        </div>
        <button className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow">
          Aplicar plantilla
        </button>
      </div>
      <input type="hidden" name="leadId" value={lead.id} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-sm text-zinc-200">
          País destino
          <select
            name="destinationCountry"
            defaultValue={lead.destinationCountry}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          >
            {COUNTRY_OPTIONS.map((option) => (
              <option key={option.code} value={option.code} className="text-slate-900">
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-zinc-200">
          Ciudad (se conserva)
          <input
            name="destinationCity"
            defaultValue={lead.destinationCity ?? ""}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-zinc-400">
        Plantilla seleccionada: {templateRequirements.length} requisitos.
      </p>
    </form>
  );
}

function LeadForm({ lead }: { lead: LeadWithDetails }) {
  return (
    <form
      action={updateLead}
      className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm text-zinc-300">Datos del lead</p>
          <h3 className="text-xl font-semibold text-white">Expediente #{lead.id}</h3>
        </div>
        <button className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-900 shadow">
          Guardar cambios
        </button>
      </div>
      <input type="hidden" name="id" value={lead.id} />
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="text-sm text-zinc-200">
          Propietario / ejecutivo
          <input
            name="owner"
            required
            defaultValue={lead.owner}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Cliente
          <input
            name="clientName"
            required
            defaultValue={lead.clientName}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Teléfono
          <input
            name="phone"
            defaultValue={lead.phone}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Mascota
          <input
            name="petName"
            required
            defaultValue={lead.petName}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          País destino
          <select
            name="destinationCountry"
            defaultValue={lead.destinationCountry}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          >
            {COUNTRY_OPTIONS.map((option) => (
              <option key={option.code} value={option.code} className="text-slate-900">
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-zinc-200">
          Ciudad destino
          <input
            name="destinationCity"
            defaultValue={lead.destinationCity}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Fecha probable de viaje
          <input
            type="date"
            name="travelDate"
            defaultValue={formatDate(lead.travelDate)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Precio del servicio (USD)
          <input
            type="number"
            step="0.01"
            name="price"
            defaultValue={Number(lead.price)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          />
        </label>
        <label className="text-sm text-zinc-200">
          Tipo de servicio
          <select
            name="serviceType"
            defaultValue={lead.serviceType}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
          >
            {SERVICE_TYPES.map((type) => (
              <option key={type} value={type} className="text-slate-900">
                {type}
              </option>
            ))}
          </select>
        </label>
        <label className="md:col-span-2 text-sm text-zinc-200">
          Notas
          <textarea
            name="notes"
            rows={3}
            defaultValue={lead.notes ?? ""}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white"
            placeholder="Información relevante, restricciones de aerolínea, etc."
          />
        </label>
      </div>
    </form>
  );
}

function NewRequirementForm({ leadId }: { leadId: number }) {
  return (
    <form
      action={addRequirement}
      className="rounded-xl border border-dashed border-white/20 bg-white/5 p-4"
    >
      <input type="hidden" name="leadId" value={leadId} />
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-300">Agregar requisito extra</p>
          <h4 className="text-lg font-semibold text-white">Permisos adicionales</h4>
        </div>
        <button className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow">
          Añadir
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
        <label className="text-sm text-zinc-200 md:col-span-2">
          Nombre del requisito
          <input
            name="name"
            required
            placeholder="Ej. Permiso municipal, autorización especial"
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-white placeholder:text-zinc-400"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-zinc-200">
          <input type="checkbox" name="isOptional" className="h-4 w-4 rounded border-white/20 bg-white/10" />
          Marcar como opcional
        </label>
      </div>
    </form>
  );
}

export default async function LeadDetail({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      requirements: { include: { attachments: true }, orderBy: { createdAt: "asc" } },
      payments: { orderBy: { kind: "asc" } },
    },
  });

  if (!lead) notFound();

  const progress = completion(lead);

  const deposit = lead.payments.find((p) => p.kind === PaymentKind.DEPOSIT);
  const balance = lead.payments.find((p) => p.kind === PaymentKind.BALANCE);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-black text-white">
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-sm text-emerald-200 underline-offset-2 hover:underline">
            ← Volver al dashboard
          </Link>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-wide text-zinc-200">
            Expediente #{lead.id}
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-emerald-500/10 via-white/5 to-cyan-500/10 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-zinc-300">Cliente</p>
              <h1 className="text-2xl font-semibold text-white">
                {lead.clientName} · {lead.petName}
              </h1>
              <p className="text-sm text-zinc-200">
                Destino: {lead.destinationCity ? `${lead.destinationCity}, ` : ""}
                {lead.destinationCountry} · Fecha probable: {formatDisplayDate(lead.travelDate)}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-zinc-300">Precio</p>
                <p className="text-xl font-semibold">{formatMoney(lead.price)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-zinc-300">Checklist</p>
                <p className="text-xl font-semibold">{progress}%</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <LeadForm lead={lead} />
            <CountryTemplateForm lead={lead} />
          </div>
          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5 shadow-lg">
            <p className="text-sm text-zinc-300">Estado de pagos</p>
            {deposit && <PaymentCard payment={deposit} leadId={lead.id} />}
            {balance && <PaymentCard payment={balance} leadId={lead.id} />}
          </div>
        </div>

        <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-zinc-300">Checklist</p>
              <h3 className="text-xl font-semibold text-white">Requisitos y evidencias</h3>
            </div>
            <span className="rounded-full bg-white/10 px-4 py-1 text-sm text-zinc-100">
              {lead.requirements.length} requisitos
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {lead.requirements.map((req) => (
              <RequirementCard key={req.id} requirement={req} leadId={lead.id} />
            ))}
          </div>
          <NewRequirementForm leadId={lead.id} />
        </section>
      </div>
    </div>
  );
}

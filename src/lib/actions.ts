"use server";

import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import {
  PaymentKind,
  PaymentStatus,
  RequirementStatus,
} from "@/generated/prisma";
import { prisma } from "./prisma";
import { getCountryTemplates } from "./templates";

const uploadDir = path.join(process.cwd(), "public", "uploads");

function toNumber(value: FormDataEntryValue | null, fallback = 0): number {
  const parsed = Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toDate(value: FormDataEntryValue | null): Date | null {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

async function revalidateLeadPaths(leadId: number) {
  revalidatePath("/");
  revalidatePath(`/leads/${leadId}`);
}

async function ensurePayments(leadId: number, price: number) {
  const deposit = Math.round(price * 0.7 * 100) / 100;
  const balance = Math.max(Math.round(price * 0.3 * 100) / 100, 0);

  await prisma.payment.upsert({
    where: { leadId_kind: { leadId, kind: PaymentKind.DEPOSIT } },
    create: {
      leadId,
      kind: PaymentKind.DEPOSIT,
      amount: deposit,
      status: PaymentStatus.PENDING,
    },
    update: {
      amount: deposit,
    },
  });

  await prisma.payment.upsert({
    where: { leadId_kind: { leadId, kind: PaymentKind.BALANCE } },
    create: {
      leadId,
      kind: PaymentKind.BALANCE,
      amount: balance,
      status: PaymentStatus.PENDING,
    },
    update: {
      amount: balance,
    },
  });
}

export async function createLead(formData: FormData) {
  const owner = String(formData.get("owner") ?? "Sin asignar");
  const clientName = String(formData.get("clientName") ?? "Cliente");
  const phone = String(formData.get("phone") ?? "");
  const petName = String(formData.get("petName") ?? "");
  const destinationCountry = String(formData.get("destinationCountry") ?? "AR");
  const destinationCity = String(formData.get("destinationCity") ?? "");
  const travelDate = toDate(formData.get("travelDate"));
  const price = toNumber(formData.get("price"), 0);
  const serviceType = String(formData.get("serviceType") ?? "Puerta a puerta");
  const notes = String(formData.get("notes") ?? "");

  const requirementTemplates = getCountryTemplates(destinationCountry);

  const lead = await prisma.lead.create({
    data: {
      owner,
      clientName,
      phone,
      petName,
      destinationCountry,
      destinationCity,
      travelDate: travelDate ?? undefined,
      price,
      serviceType,
      notes,
    },
  });

  await prisma.requirement.createMany({
    data: requirementTemplates.map((req) => ({
      leadId: lead.id,
      name: req.name,
      isOptional: Boolean(req.optional),
      status: RequirementStatus.PENDING,
      isCustom: false,
      countryCode: destinationCountry,
    })),
  });

  await ensurePayments(lead.id, price);
  await revalidateLeadPaths(lead.id);

  return { success: true, leadId: lead.id };
}

export async function updateLead(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return { success: false, message: "Lead inválido" };

  const price = toNumber(formData.get("price"));
  const travelDate = toDate(formData.get("travelDate"));

  await prisma.lead.update({
    where: { id },
    data: {
      owner: String(formData.get("owner") ?? "Sin asignar"),
      clientName: String(formData.get("clientName") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      petName: String(formData.get("petName") ?? ""),
      destinationCountry: String(formData.get("destinationCountry") ?? "AR"),
      destinationCity: String(formData.get("destinationCity") ?? ""),
      travelDate: travelDate ?? undefined,
      price,
      serviceType: String(formData.get("serviceType") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    },
  });

  await ensurePayments(id, price);
  await revalidateLeadPaths(id);
  return { success: true };
}

export async function addRequirement(formData: FormData) {
  const leadId = Number(formData.get("leadId"));
  const name = String(formData.get("name") ?? "").trim();
  const isOptional = String(formData.get("isOptional") ?? "") === "on";

  if (!leadId || !name) return { success: false, message: "Datos incompletos" };

  await prisma.requirement.create({
    data: {
      leadId,
      name,
      isOptional,
      isCustom: true,
      status: RequirementStatus.PENDING,
    },
  });

  await revalidateLeadPaths(leadId);
  return { success: true };
}

export async function updateRequirement(formData: FormData) {
  const id = Number(formData.get("id"));
  const leadId = Number(formData.get("leadId"));
  if (!id || !leadId) return { success: false, message: "Requisito inválido" };

  const status = String(formData.get("status") ?? "PENDING") as RequirementStatus;
  const comments = String(formData.get("comments") ?? "");

  await prisma.requirement.update({
    where: { id },
    data: { status, comments },
  });

  await revalidateLeadPaths(leadId);
  return { success: true };
}

export async function addAttachment(formData: FormData) {
  const requirementId = Number(formData.get("requirementId"));
  const leadId = Number(formData.get("leadId"));
  if (!requirementId || !leadId) return { success: false, message: "Requisito inválido" };

  const files = formData.getAll("files");
  if (!files.length) return { success: false, message: "Sin archivos" };

  await fs.mkdir(uploadDir, { recursive: true });

  for (const file of files) {
    if (!(file instanceof File)) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${randomUUID()}-${file.name.replace(/\s+/g, "_")}`;
    const filePath = path.join(uploadDir, fileName);
    await fs.writeFile(filePath, buffer);

    await prisma.attachment.create({
      data: {
        requirementId,
        fileName: file.name,
        filePath: `/uploads/${fileName}`,
      },
    });
  }

  await revalidateLeadPaths(leadId);
  return { success: true };
}

export async function updatePayment(formData: FormData) {
  const id = Number(formData.get("id"));
  const leadId = Number(formData.get("leadId"));
  if (!id || !leadId) return { success: false, message: "Pago inválido" };

  const status = String(formData.get("status") ?? "PENDING") as PaymentStatus;
  const amount = toNumber(formData.get("amount"));
  const paidAt = toDate(formData.get("paidAt"));

  await prisma.payment.update({
    where: { id },
    data: {
      status,
      amount,
      paidAt: paidAt ?? undefined,
    },
  });

  await revalidateLeadPaths(leadId);
  return { success: true };
}

export async function applyCountryTemplate(formData: FormData) {
  const leadId = Number(formData.get("leadId"));
  const destinationCountry = String(formData.get("destinationCountry") ?? "");
  const destinationCity = String(formData.get("destinationCity") ?? "");
  if (!leadId || !destinationCountry) return { success: false, message: "Lead inválido" };

  const template = getCountryTemplates(destinationCountry);

  await prisma.$transaction(async (tx) => {
    await tx.requirement.deleteMany({ where: { leadId } });
    await tx.lead.update({
      where: { id: leadId },
      data: {
        destinationCountry,
        destinationCity,
      },
    });
    await tx.requirement.createMany({
      data: template.map((req) => ({
        leadId,
        name: req.name,
        isOptional: Boolean(req.optional),
        isCustom: false,
        status: RequirementStatus.PENDING,
        countryCode: destinationCountry,
      })),
    });
  });

  await revalidateLeadPaths(leadId);
  return { success: true };
}

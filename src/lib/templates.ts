export type RequirementTemplate = {
  name: string;
  optional?: boolean;
};

export const BASE_REQUIREMENTS: RequirementTemplate[] = [
  { name: "Microchip" },
  { name: "Vacuna antirrábica" },
  { name: "Certificado de salud veterinario" },
  { name: "Certificado de SENASA" },
  { name: "Tratamiento antiparasitario" },
  { name: "Documento país destino" },
  { name: "Permisos adicionales" },
  { name: "Ticket de vuelo", optional: true },
];

export const COUNTRY_OPTIONS = [
  { code: "AR", label: "Argentina" },
  { code: "US", label: "Estados Unidos" },
  { code: "ES", label: "España" },
  { code: "MX", label: "México" },
  { code: "CL", label: "Chile" },
  { code: "BR", label: "Brasil" },
];

export const COUNTRY_REQUIREMENTS: Record<string, RequirementTemplate[]> = {
  AR: [
    { name: "Microchip" },
    { name: "Vacuna antirrábica" },
    { name: "Certificado de salud veterinario" },
    { name: "Certificado de SENASA" },
    { name: "Tratamiento antiparasitario" },
    { name: "Certificado CITES / permisos adicionales" },
    { name: "Ticket de vuelo", optional: true },
  ],
  US: [
    { name: "Microchip" },
    { name: "Vacuna antirrábica + etiqueta" },
    { name: "Health Certificate USDA" },
    { name: "Permiso de airline carrier" },
    { name: "Formulario CDC si aplica" },
    { name: "Ticket de vuelo", optional: true },
  ],
  ES: [
    { name: "Microchip" },
    { name: "Vacuna antirrábica" },
    { name: "Certificado de salud veterinario" },
    { name: "Certificado TRACES" },
    { name: "Tratamiento antiparasitario" },
    { name: "Ticket de vuelo", optional: true },
  ],
  MX: [
    { name: "Microchip" },
    { name: "Vacuna antirrábica" },
    { name: "Constancia zoosanitaria" },
    { name: "Tratamiento antiparasitario" },
    { name: "Ticket de vuelo", optional: true },
  ],
  CL: [
    { name: "Microchip" },
    { name: "Vacuna antirrábica" },
    { name: "Certificado de salud veterinario" },
    { name: "Certificado SAG" },
    { name: "Tratamiento antiparasitario" },
    { name: "Ticket de vuelo", optional: true },
  ],
  BR: [
    { name: "Microchip" },
    { name: "Vacuna antirrábica" },
    { name: "CZI - Certificado Zoosanitario Internacional" },
    { name: "Tratamiento antiparasitario" },
    { name: "Ticket de vuelo", optional: true },
  ],
};

export const SERVICE_TYPES = [
  "Puerta a puerta",
  "Asesoría",
  "Coordinación de vuelo",
  "SENASA / USDA",
];

export function getCountryTemplates(code?: string | null): RequirementTemplate[] {
  if (!code) return BASE_REQUIREMENTS;
  return COUNTRY_REQUIREMENTS[code] ?? BASE_REQUIREMENTS;
}

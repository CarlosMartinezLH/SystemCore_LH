/**
 * Generador determinístico de Referencia Bancaria Base-10 (Luhn) por Cliente Final (MP06/MP07).
 * Estructura espejada al estándar Banorte de LanAhora:
 * - Distribuidoras (DV): '1' + 8 dígitos de DistribuidorID + 1 dígito verificador Base-10.
 * - Clientes Finales (CF): '2' + 8 dígitos de PersonaID + 1 dígito verificador Base-10.
 * Permite pagos parciales directos sin redirecciones manuales entre cuentas de DV y CF.
 */
export function computeBase10CheckDigit(baseDigits: string): number {
  const clean = baseDigits.replace(/\D/g, '');
  let sum = 0;
  for (let i = 0; i < clean.length; i++) {
    const digit = Number(clean[clean.length - 1 - i]);
    const doubled = i % 2 === 0 ? digit * 2 : digit;
    sum += doubled > 9 ? doubled - 9 : doubled;
  }
  return (10 - (sum % 10)) % 10;
}

export function buildReferenciaClienteFinal(personaId: number | string): string {
  const num = String(personaId).replace(/\D/g, '').slice(-8).padStart(8, '0');
  const payload = `2${num}`;
  const dv = computeBase10CheckDigit(payload);
  return `${payload}${dv}`;
}

export function isValidReferenciaClienteFinal(ref: string): boolean {
  const clean = ref.replace(/\D/g, '');
  if (clean.length !== 10 || !clean.startsWith('2')) return false;
  const expected = computeBase10CheckDigit(clean.slice(0, 9));
  return Number(clean[9]) === expected;
}

/**
 * Tope duro normativo de bonificación por pago puntual (MP06/MP07): máximo 18%.
 */
export const MAX_BONIFICACION_PCT = 18;
export const PRESUPUESTO_MENSUAL_BONIFICACIONES_MXN = 1_000_000;

export function clampBonificacionPct(pct: number): number {
  if (!Number.isFinite(pct) || pct < 0) return 0;
  return Math.min(MAX_BONIFICACION_PCT, Math.round(pct * 100) / 100);
}

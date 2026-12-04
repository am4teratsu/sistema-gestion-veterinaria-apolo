const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Devuelve la fecha actual en formato YYYY-MM-DD usando la zona horaria local.
 */
export function getTodayLocalISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Verifica si una fecha (YYYY-MM-DD) es anterior al día de hoy.
 */
export function isPastDate(dateStr: string): boolean {
  if (!dateStr) return false;
  return dateStr < getTodayLocalISO();
}

/**
 * Formatea una hora HH:MM:SS o HH:MM a HH:MM.
 */
export function formatTimeShort(timeStr: string): string {
  return timeStr ? timeStr.slice(0, 5) : '';
}

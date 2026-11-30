export function formatDate(value: string): string {
  return new Date(value).toLocaleString('es-DO');
}

export function dateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('Utiliza el formato AAAA-MM-DD.');
  }

  const date = new Date(`${value}T00:00:00`);

  if (
    !Number.isFinite(date.getTime()) ||
    dateInputValue(date) !== value
  ) {
    throw new Error('La fecha no es válida.');
  }

  return date;
}

export function createDateRange(from: string, to: string) {
  const start = from ? parseLocalDate(from) : undefined;
  const end = to ? parseLocalDate(to) : undefined;

  if (start && end && start > end) {
    throw new Error('El rango de fechas no es válido.');
  }

  if (end) {
    end.setDate(end.getDate() + 1);
  }

  return {
    fromDate: start?.toISOString(),
    toDate: end?.toISOString(),
  };
}
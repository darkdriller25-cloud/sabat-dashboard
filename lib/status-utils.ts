export const DEFAULT_STATUS_COLOR = '#fde68a';

const STATUS_COLOR_MAP: Record<string, string> = {
  active: '#d1fae5',
  registered: '#d1fae5',
  in_transit: '#60a5fa',
  at_hotel: '#f59e0b',
  at_venue: '#fef3c7',
  completed: '#06b6d4',
  inactive: '#fecaca',
  pending: '#fde68a',
};

export function statusColor(status?: string | null, providedColor?: string | null) {
  if (providedColor) return providedColor;
  if (!status) return DEFAULT_STATUS_COLOR;
  const key = String(status).toLowerCase();
  return STATUS_COLOR_MAP[key] ?? DEFAULT_STATUS_COLOR;
}

export function statusLabel(status?: string | null) {
  if (!status) return 'Unknown';
  return String(status).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

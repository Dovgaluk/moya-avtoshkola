/** Display ISO dates as DD.MM.YYYY while keeping ISO values in storage. */
export const displayDate = (value?: string) => {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : value;
};

/** Accept DD.MM.YYYY (or eight digits) and return YYYY-MM-DD. */
export const dateInputToISO = (value: string) => {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/\D/g, '').slice(0, 8);
  if (digits.length !== 8) return trimmed;
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  const d = Number(day), m = Number(month), y = Number(year);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return trimmed;
  return `${year}-${month}-${day}`;
};

/** Keep partial date entry readable as DD.MM.YYYY. */
export const dateInputDisplay = (value: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return displayDate(value);
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (!digits) return '';
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join('.');
};

export const cleanNumericInput = (value: string) => value.replace(/[^\d.,]/g, '').replace(',', '.');

export const formatRuPhoneInput = (value: string) => {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (!digits) return '';
  let result = '+7';
  result += ` (${digits.slice(0, 3)}`;
  if (digits.length >= 3) result += ')';
  if (digits.length > 3) result += ` ${digits.slice(3, 6)}`;
  if (digits.length > 6) result += ` ${digits.slice(6, 8)}`;
  if (digits.length > 8) result += ` ${digits.slice(8, 10)}`;
  return result;
};

export const phoneForDial = (value: string) => {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits[0] === '8') digits = `7${digits.slice(1)}`;
  return digits;
};

export const formatRuPhoneDisplay = (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Телефон не указан';
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) return `+7 (${digits.slice(1,4)}) ${digits.slice(4,7)} ${digits.slice(7,9)} ${digits.slice(9,11)}`;
  if (digits.length === 10) return `+7 (${digits.slice(0,3)}) ${digits.slice(3,6)} ${digits.slice(6,8)} ${digits.slice(8,10)}`;
  return value;
};

// Country → currency mapping + formatting utilities for Luvio.
// Covers major markets; falls back to USD if unknown.

export type Currency = {
  code: string;   // ISO 4217, e.g. 'EUR'
  symbol: string; // display symbol, e.g. '€'
  name: string;   // human name
  position: 'before' | 'after'; // symbol before or after amount
  decimals: number; // 2 for most, 0 for JPY/BDT etc.
};

export const CURRENCIES: Record<string, Currency> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', position: 'before', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', position: 'before', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', position: 'before', decimals: 2 },
  BDT: { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', position: 'before', decimals: 0 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', position: 'before', decimals: 0 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', position: 'before', decimals: 0 },
  CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', position: 'before', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', position: 'before', decimals: 2 },
  SAR: { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal', position: 'before', decimals: 2 },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', position: 'before', decimals: 2 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', position: 'before', decimals: 2 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', position: 'before', decimals: 2 },
  MXN: { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', position: 'before', decimals: 2 },
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand', position: 'before', decimals: 2 },
  NGN: { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', position: 'before', decimals: 2 },
  PKR: { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', position: 'before', decimals: 0 },
  IDR: { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', position: 'before', decimals: 0 },
  TRY: { code: 'TRY', symbol: '₺', name: 'Turkish Lira', position: 'before', decimals: 2 },
  RUB: { code: 'RUB', symbol: '₽', name: 'Russian Ruble', position: 'before', decimals: 2 },
  CNY: { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', position: 'before', decimals: 2 },
  KRW: { code: 'KRW', symbol: '₩', name: 'Korean Won', position: 'before', decimals: 0 },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', position: 'before', decimals: 2 },
  MYR: { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', position: 'before', decimals: 2 },
  PHP: { code: 'PHP', symbol: '₱', name: 'Philippine Peso', position: 'before', decimals: 2 },
  EGP: { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', position: 'before', decimals: 2 },
};

// Country ISO-2 → currency code
export const COUNTRY_CURRENCY: Record<string, string> = {
  US: 'USD', GB: 'GBP', UK: 'GBP',
  IT: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', PT: 'EUR', NL: 'EUR', BE: 'EUR', IE: 'EUR', GR: 'EUR', AT: 'EUR',
  BD: 'BDT', IN: 'INR', PK: 'PKR', LK: 'INR',
  JP: 'JPY', CN: 'CNY', KR: 'KRW', SG: 'SGD', MY: 'MYR', ID: 'IDR', PH: 'PHP', VN: 'IDR',
  CA: 'CAD', AU: 'AUD', NZ: 'AUD',
  SA: 'SAR', AE: 'AED', TR: 'TRY', EG: 'EGP',
  CH: 'CHF', BR: 'BRL', MX: 'MXN', AR: 'BRL',
  ZA: 'ZAR', NG: 'NGN', RU: 'RUB',
};

export function currencyForCountry(code?: string | null): Currency {
  if (!code) return CURRENCIES.USD;
  const cc = code.toUpperCase();
  const curCode = COUNTRY_CURRENCY[cc] || 'USD';
  return CURRENCIES[curCode] || CURRENCIES.USD;
}

/** Format a numeric amount into a display string like "€50" or "৳1,000" */
export function formatMoney(amount: number | null | undefined, currency: string | Currency = 'USD'): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  const cur = typeof currency === 'string' ? (CURRENCIES[currency] || CURRENCIES.USD) : currency;
  const rounded = cur.decimals > 0
    ? Number(amount).toFixed(cur.decimals)
    : String(Math.round(Number(amount)));
  // add thousand separators
  const [intPart, decPart] = rounded.split('.');
  const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const num = decPart ? `${withSep}.${decPart}` : withSep;
  return cur.position === 'before' ? `${cur.symbol}${num}` : `${num}${cur.symbol}`;
}

/** Currency code list for use in a settings dropdown */
export function currencyOptions(): Currency[] {
  return Object.values(CURRENCIES);
}

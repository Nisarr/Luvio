import { useMemo } from 'react';
import { useAuth } from '@/src/context/AuthContext';
import { CURRENCIES, currencyForCountry, formatMoney, Currency } from '@/src/utils/currency';

/**
 * Returns the current user's preferred currency (falls back to country default → USD).
 * Also exposes a `format(amount)` helper for consistent price display everywhere.
 */
export function useCurrency() {
  const { user } = useAuth();
  const currency: Currency = useMemo(() => {
    if (user?.currency && CURRENCIES[user.currency]) return CURRENCIES[user.currency];
    if (user?.country_code) return currencyForCountry(user.country_code);
    return CURRENCIES.USD;
  }, [user?.currency, user?.country_code]);

  const format = (amount: number | null | undefined) => formatMoney(amount, currency);

  return { currency, format };
}

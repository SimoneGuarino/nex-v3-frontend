/** Importi FB in centesimi; lo sconto RCAU=90 è già un totale di riga, non unitario. */
export type FbProductRow = {
  prezzo: number | string;
  quantita: number | string;
  scontoIncondizionato?: number | string | null;
};

export type FbSummaryRow = {
  codice: string | number;
  totale: number | string;
  scontoIncondizionato?: number | string | null;
};

const numeric = (value: unknown): number => {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const cents = (value: number): number => Math.round(value * 100);

export interface OrderTotals {
  totaleLordo: number;
  totaleScontoIncondizionato: number;
  totaleNetto: number;
}

const fromCents = (gross: number, discount: number): OrderTotals => ({
  totaleLordo: gross / 100,
  totaleScontoIncondizionato: discount / 100,
  totaleNetto: (gross + discount) / 100,
});

export const calculateProductTotals = (rows: FbProductRow[] = []): OrderTotals => {
  const gross = rows.reduce((sum, row) => sum + cents(numeric(row.prezzo) * numeric(row.quantita)), 0);
  const discount = rows.reduce((sum, row) => sum + cents(numeric(row.scontoIncondizionato)), 0);
  return fromCents(gross, discount);
};

export const calculateSelectedFbTotals = (
  rows: FbSummaryRow[] = [],
  selectedCodes?: readonly string[]
): OrderTotals => {
  const codes = selectedCodes ? new Set(selectedCodes.map(String)) : null;
  const selected = rows.filter(row => !codes || codes.has(String(row.codice)));
  const gross = selected.reduce((sum, row) => sum + cents(numeric(row.totale)), 0);
  const discount = selected.reduce((sum, row) => sum + cents(numeric(row.scontoIncondizionato)), 0);
  return fromCents(gross, discount);
};

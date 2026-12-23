import { roundToCents } from '@/shared/domain/money/round-to-cents';

// Debts due from today up to today + 29 days (30 days counting today).
export const FORECAST_WINDOW_DAYS = 30;
// Date rows shown, not counting the overdue one; the rest are counted.
export const FORECAST_MAX_DATE_ROWS = 6;
// The surplus is the average of the last 30 days (until yesterday).
export const SURPLUS_WINDOW_DAYS = 30;

export type ForecastDebt = {
  description: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
};

export type ForecastEntry = {
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  fromDebtPayment: boolean;
};

export type ForecastRowKind = 'OVERDUE' | 'TODAY' | 'UPCOMING';

export type ForecastRow = {
  kind: ForecastRowKind;
  dueDate: string | null; // null for OVERDUE
  descriptions: string[];
  cumulativeTotal: number;
  missing: number;
  days: number;
  perDay: number | null; // null when nothing is missing
  aboveUsualSurplus: boolean;
};

export type DebtForecast = {
  dailySurplus: number | null;
  rows: ForecastRow[];
  hiddenRowsCount: number;
};

type BuildDebtForecastInput = {
  today: string;
  walletTotal: number;
  pendingDebts: ForecastDebt[];
  recentEntries: ForecastEntry[];
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function toUtcTime(dateValue: string): number {
  const [year, month, day] = dateValue.split('-').map(Number);

  return Date.UTC(year, month - 1, day);
}

function addDays(dateValue: string, days: number): string {
  return new Date(toUtcTime(dateValue) + days * DAY_IN_MS).toISOString().slice(0, 10);
}

// Calendar days from today to the date, counting today (today = 1).
function daysUntil(today: string, dateValue: string): number {
  return Math.round((toUtcTime(dateValue) - toUtcTime(today)) / DAY_IN_MS) + 1;
}

// What is left per day, before paying debts: debt payments are left out, or
// the weight of the debts would count twice (they are the rows themselves).
function getDailySurplus(entries: ForecastEntry[]): number | null {
  const counted = entries.filter((entry) => !entry.fromDebtPayment);

  // Only debt payments: nothing to compare with, same as no entries.
  if (counted.length === 0) {
    return null;
  }

  // In whole cents, so amounts that cancel out give exactly 0.
  const totalCents = counted.reduce((sum, entry) => {
    const cents = Math.round(entry.amount * 100);

    return entry.type === 'INCOME' ? sum + cents : sum - cents;
  }, 0);

  // `|| 0` turns a rounded -0 into 0, which would show as "-R$ 0,00".
  return roundToCents(totalCents / 100 / SURPLUS_WINDOW_DAYS) || 0;
}

type DueGroup = { kind: ForecastRowKind; dueDate: string | null; debts: ForecastDebt[] };

function groupByDueDate(today: string, debts: ForecastDebt[]): DueGroup[] {
  const lastDay = addDays(today, FORECAST_WINDOW_DAYS - 1);
  const overdue = debts.filter((item) => item.dueDate < today);
  const groups: DueGroup[] = overdue.length > 0 ? [{ kind: 'OVERDUE', dueDate: null, debts: overdue }] : [];
  const byDate = new Map<string, ForecastDebt[]>();

  for (const item of debts) {
    if (item.dueDate >= today && item.dueDate <= lastDay) {
      byDate.set(item.dueDate, [...(byDate.get(item.dueDate) ?? []), item]);
    }
  }

  for (const dueDate of [...byDate.keys()].sort()) {
    groups.push({ kind: dueDate === today ? 'TODAY' : 'UPCOMING', dueDate, debts: byDate.get(dueDate)! });
  }

  return groups;
}

/**
 * For each due date in the next 30 days (overdue debts first, counted as
 * today): the running total due, what is missing beyond the wallet, and how
 * much per day is needed until then. Never a verdict: the only comparison is
 * whether that per day is above the usual daily surplus.
 */
export function buildDebtForecast({
  today,
  walletTotal,
  pendingDebts,
  recentEntries,
}: BuildDebtForecastInput): DebtForecast {
  const dailySurplus = getDailySurplus(recentEntries);
  const groups = groupByDueDate(today, pendingDebts);
  const overdueRows = groups[0]?.kind === 'OVERDUE' ? 1 : 0;
  const shownGroups = groups.slice(0, overdueRows + FORECAST_MAX_DATE_ROWS);
  let cumulative = 0;

  const rows = shownGroups.map((group): ForecastRow => {
    cumulative = roundToCents(cumulative + group.debts.reduce((sum, item) => sum + item.amount, 0));
    const missing = roundToCents(Math.max(0, cumulative - walletTotal));
    const days = group.dueDate === null ? 1 : daysUntil(today, group.dueDate);
    // In whole cents, rounded up: what is needed must never come out short.
    const perDay = missing > 0 ? Math.ceil(Math.round(missing * 100) / days) / 100 : null;

    return {
      kind: group.kind,
      dueDate: group.dueDate,
      descriptions: group.debts.map((item) => item.description),
      cumulativeTotal: cumulative,
      missing,
      days,
      perDay,
      aboveUsualSurplus: perDay !== null && dailySurplus !== null && perDay > dailySurplus,
    };
  });

  return { dailySurplus, rows, hiddenRowsCount: groups.length - shownGroups.length };
}

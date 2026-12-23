import { ForecastDebt, ForecastEntry } from '../services/build-debt-forecast';

// What the forecast reads, in one contract of its own (like the balance
// module): the wallet total, the pending debts and the entries of a period.
export type DebtForecastData = {
  walletTotal: number;
  pendingDebts: ForecastDebt[];
  recentEntries: ForecastEntry[];
};

export type DebtForecastEntriesPeriod = {
  start: Date;
  endExclusive: Date;
};

export interface DebtForecastDataRepository {
  findByUserId(userId: string, entriesPeriod: DebtForecastEntriesPeriod): Promise<DebtForecastData>;
}

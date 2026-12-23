import { getCurrentBusinessDateValue } from '@/shared/domain/date/business-date';
import { DebtForecastDataRepository } from '../../domain/repositories/debt-forecast-data.repository';
import {
  buildDebtForecast,
  DebtForecast,
  SURPLUS_WINDOW_DAYS,
} from '../../domain/services/build-debt-forecast';

type GetDebtForecastInput = {
  userId: string;
};

function toUtcMidnight(dateValue: string): Date {
  return new Date(`${dateValue}T00:00:00.000Z`);
}

export class GetDebtForecastUseCase {
  constructor(
    private readonly repository: DebtForecastDataRepository,
    private readonly today: () => string = () => getCurrentBusinessDateValue(),
  ) {}

  async execute({ userId }: GetDebtForecastInput): Promise<DebtForecast> {
    const today = this.today();
    // The surplus uses the last 30 days until yesterday: today is not over.
    const endExclusive = toUtcMidnight(today);
    const start = new Date(endExclusive);
    start.setUTCDate(start.getUTCDate() - SURPLUS_WINDOW_DAYS);

    const data = await this.repository.findByUserId(userId, { start, endExclusive });

    return buildDebtForecast({
      today,
      walletTotal: data.walletTotal,
      pendingDebts: data.pendingDebts,
      recentEntries: data.recentEntries,
    });
  }
}

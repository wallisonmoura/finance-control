import { GetDebtForecastUseCase } from '@/modules/forecast/application/use-cases/get-debt-forecast.use-case';
import {
  DebtForecastData,
  DebtForecastDataRepository,
  DebtForecastEntriesPeriod,
} from '@/modules/forecast/domain/repositories/debt-forecast-data.repository';
import { buildDebtForecast } from '@/modules/forecast/domain/services/build-debt-forecast';

const data: DebtForecastData = {
  walletTotal: 1400,
  pendingDebts: [{ description: 'Cartão', amount: 1800, dueDate: '2026-12-10' }],
  recentEntries: [{ type: 'INCOME', amount: 1800, fromDebtPayment: false }],
};

class RecordingRepository implements DebtForecastDataRepository {
  calls: { userId: string; period: DebtForecastEntriesPeriod }[] = [];

  async findByUserId(userId: string, period: DebtForecastEntriesPeriod) {
    this.calls.push({ userId, period });

    return data;
  }
}

describe('GetDebtForecastUseCase', () => {
  it('should read the last 30 days until yesterday', async () => {
    const repository = new RecordingRepository();

    await new GetDebtForecastUseCase(repository, () => '2026-12-01').execute({ userId: 'user-1' });

    expect(repository.calls).toEqual([
      {
        userId: 'user-1',
        period: {
          start: new Date('2026-11-01T00:00:00.000Z'),
          endExclusive: new Date('2026-12-01T00:00:00.000Z'),
        },
      },
    ]);
  });

  it('should build the forecast from today and the repository data', async () => {
    const forecast = await new GetDebtForecastUseCase(new RecordingRepository(), () => '2026-12-01').execute({
      userId: 'user-1',
    });

    expect(forecast).toEqual(
      buildDebtForecast({
        today: '2026-12-01',
        walletTotal: data.walletTotal,
        pendingDebts: data.pendingDebts,
        recentEntries: data.recentEntries,
      }),
    );
    expect(forecast.rows[0]).toMatchObject({ missing: 400, perDay: 40 });
  });
});

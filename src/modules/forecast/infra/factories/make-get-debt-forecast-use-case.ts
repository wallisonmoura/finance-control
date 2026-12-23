import { GetDebtForecastUseCase } from '../../application/use-cases/get-debt-forecast.use-case';
import { PrismaDebtForecastDataRepository } from '../repositories/prisma-debt-forecast-data.repository';

export function makeGetDebtForecastUseCase(): GetDebtForecastUseCase {
  return new GetDebtForecastUseCase(new PrismaDebtForecastDataRepository());
}

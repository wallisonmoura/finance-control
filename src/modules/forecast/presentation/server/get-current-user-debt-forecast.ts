import { requireActiveSession } from '@/modules/auth/presentation/server/require-active-session';
import { makeGetDebtForecastUseCase } from '@/modules/forecast/infra/factories/make-get-debt-forecast-use-case';

import { DebtForecastUi } from '../ui/types/forecast-ui.types';

type CurrentUserDebtForecastResult = {
  data?: DebtForecastUi;
  error?: string;
};

export async function getCurrentUserDebtForecast(): Promise<CurrentUserDebtForecastResult> {
  // Outside the try: its redirect to the login notice must not be swallowed.
  const userId = await requireActiveSession();

  try {
    const data = await makeGetDebtForecastUseCase().execute({ userId });

    return { data };
  } catch {
    return { error: 'Não foi possível carregar os próximos vencimentos.' };
  }
}

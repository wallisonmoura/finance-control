// Without a valid session the helpers leave for the login notice (the private
// layout does not run again on a menu navigation, so they must).
jest.mock('next/navigation', () => ({
  redirect: jest.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
}));

import { redirect } from 'next/navigation';
import { SESSION_ENDED_URL } from '@/shared/presentation/http/session-ended';
import { getAuthenticatedUserId } from '@/modules/auth/presentation/server/get-authenticated-user-id';
import { makeGetDebtForecastUseCase } from '@/modules/forecast/infra/factories/make-get-debt-forecast-use-case';
import { getCurrentUserDebtForecast } from '@/modules/forecast/presentation/server/get-current-user-debt-forecast';

jest.mock('@/modules/auth/presentation/server/get-authenticated-user-id', () => ({
  getAuthenticatedUserId: jest.fn(),
}));
jest.mock('@/modules/forecast/infra/factories/make-get-debt-forecast-use-case', () => ({
  makeGetDebtForecastUseCase: jest.fn(),
}));

const getAuthenticatedUserIdMock = jest.mocked(getAuthenticatedUserId);
const makeGetDebtForecastUseCaseMock = jest.mocked(makeGetDebtForecastUseCase);

const forecast = { dailySurplus: 60, rows: [], hiddenRowsCount: 0 };

describe('getCurrentUserDebtForecast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should go to the session-ended notice when there is no valid session', async () => {
    getAuthenticatedUserIdMock.mockResolvedValueOnce(null);

    await expect(getCurrentUserDebtForecast()).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledWith(SESSION_ENDED_URL);
    expect(makeGetDebtForecastUseCaseMock).not.toHaveBeenCalled();
  });

  it('should return the forecast of the authenticated user', async () => {
    const execute = jest.fn().mockResolvedValueOnce(forecast);
    getAuthenticatedUserIdMock.mockResolvedValueOnce('user-1');
    makeGetDebtForecastUseCaseMock.mockReturnValueOnce({ execute } as never);

    await expect(getCurrentUserDebtForecast()).resolves.toEqual({ data: forecast });
    expect(execute).toHaveBeenCalledWith({ userId: 'user-1' });
  });

  it('should return the load error message when the use case fails', async () => {
    getAuthenticatedUserIdMock.mockResolvedValueOnce('user-1');
    makeGetDebtForecastUseCaseMock.mockReturnValueOnce({
      execute: jest.fn().mockRejectedValueOnce(new Error('db down')),
    } as never);

    await expect(getCurrentUserDebtForecast()).resolves.toEqual({
      error: 'Não foi possível carregar os próximos vencimentos.',
    });
  });
});

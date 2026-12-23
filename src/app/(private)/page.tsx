import type { Metadata } from 'next';
import { BalanceSummaryDashboard } from '@/modules/balance/presentation/ui/components/balance-summary-dashboard';
import { getCurrentUserBalanceSummary } from '@/modules/balance/presentation/server/get-current-user-balance-summary';
import {
  getCurrentUserIncomeGoals,
  getCurrentUserMonthlyInsights,
  getCurrentUserRecentEntries,
} from '@/modules/finance/presentation/server/get-current-user-finance-data';
import { getCurrentUserDebtForecast } from '@/modules/forecast/presentation/server/get-current-user-debt-forecast';
import { DebtForecastCard } from '@/modules/forecast/presentation/ui/components/debt-forecast-card';
import { MonthlyInsightsCard } from '@/modules/finance/presentation/ui/components/monthly-insights-card';
import { MonthlyIncomeGoalsStrip } from '@/modules/finance/presentation/ui/components/monthly-income-goals-strip';
import { RecentEntriesCard } from '@/modules/finance/presentation/ui/components/recent-entries-card';
import { PageTitle } from '@/shared/presentation/ui/components/page-title';
import { SCREEN_HELP } from '@/shared/presentation/ui/help/screen-help';

export const metadata: Metadata = {
  title: 'Página inicial',
};

export default async function HomePage() {
  const [{ data, error }, recentEntries, monthlyInsights, incomeGoals, debtForecast] =
    await Promise.all([
      getCurrentUserBalanceSummary(),
      getCurrentUserRecentEntries(),
      getCurrentUserMonthlyInsights(),
      getCurrentUserIncomeGoals(),
      getCurrentUserDebtForecast(),
    ]);

  return (
    <main className='space-y-6'>
      <PageTitle
        title='Página inicial'
        help={SCREEN_HELP.dashboard}
        description='Acompanhe sua posição financeira atual.'
      />

      <BalanceSummaryDashboard
        summary={data}
        error={error}
        goalsSlot={
          <MonthlyIncomeGoalsStrip overview={incomeGoals.data} error={incomeGoals.error} />
        }
        forecastSlot={
          <DebtForecastCard forecast={debtForecast.data} error={debtForecast.error} />
        }
        insightsSlot={
          <MonthlyInsightsCard
            insights={monthlyInsights.data}
            error={monthlyInsights.error}
            hideMonthResult={Boolean(incomeGoals.data?.profit)}
          />
        }
        recentEntriesSlot={<RecentEntriesCard entries={recentEntries.data ?? []} />}
      />
    </main>
  );
}

import { AlertTriangle, ArrowRight, CalendarClock } from 'lucide-react';
import Link from 'next/link';

import { Card } from '@/shared/presentation/ui/components/card';
import { HelpPopover } from '@/shared/presentation/ui/components/help-popover';
import { formatMoney } from '@/shared/presentation/ui/utils/format-money';

import { DebtForecastUi, ForecastRowUi } from '../types/forecast-ui.types';

const TITLE_ID = 'debt-forecast-title';

const MONTH_NAMES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function dayAndMonth(dateValue: string): { short: string; long: string } {
  const [, month, day] = dateValue.split('-');

  return {
    short: `até ${day}/${month}`,
    long: `até ${Number(day)} de ${MONTH_NAMES[Number(month) - 1]}`,
  };
}

function RowLabel({ row }: { row: ForecastRowUi }) {
  if (row.kind === 'OVERDUE') {
    return (
      <span className='inline-flex items-center gap-1 font-semibold text-warning'>
        <AlertTriangle aria-hidden='true' className='size-4' />
        Vencidas
      </span>
    );
  }

  if (row.kind === 'TODAY' || row.dueDate === null) {
    return <span className='font-semibold text-foreground'>Hoje</span>;
  }

  const date = dayAndMonth(row.dueDate);

  return (
    <span className='font-semibold text-foreground'>
      <span aria-hidden='true'>{date.short}</span>
      <span className='sr-only'>{date.long}</span>
    </span>
  );
}

function describeDebts(descriptions: string[]): string {
  const shown = descriptions.slice(0, 2).join(', ');
  const rest = descriptions.length - 2;

  return rest > 0 ? `${shown} e mais ${rest}` : shown;
}

function ForecastRow({ row }: { row: ForecastRowUi }) {
  return (
    <li className='flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4'>
      <div className='min-w-0'>
        <RowLabel row={row} />
        <p className='truncate text-sm text-muted-foreground'>{describeDebts(row.descriptions)}</p>
      </div>

      <div className='text-sm sm:text-right'>
        <p className='text-muted-foreground'>
          Total até aqui: <span className='font-semibold text-foreground'>{formatMoney(row.cumulativeTotal)}</span>
        </p>
        {row.perDay === null ? (
          <p className='font-medium text-income'>Coberto pela sua Carteira</p>
        ) : (
          <p>
            <span className='font-semibold text-foreground'>{`Faltam ${formatMoney(row.missing)}`}</span>
            <span aria-hidden='true'> · </span>
            <span className='sr-only'>, </span>
            <span className='font-semibold text-foreground'>{`${formatMoney(row.perDay)} por dia`}</span>
          </p>
        )}
        {row.aboveUsualSurplus ? (
          <p className='text-warning'>acima do que você costuma sobrar</p>
        ) : null}
      </div>
    </li>
  );
}

type DebtForecastCardProps = {
  forecast?: DebtForecastUi;
  error?: string;
};

// "Próximos vencimentos": for each due date in the next 30 days, what is
// missing beyond the wallet and how much per day until then. No verdict.
export function DebtForecastCard({ forecast, error }: DebtForecastCardProps) {
  return (
    <section aria-labelledby={TITLE_ID}>
      <Card className='space-y-4 p-5'>
        <div className='flex items-start gap-2'>
          <CalendarClock aria-hidden='true' className='mt-0.5 size-4 text-muted-foreground' />
          <div>
            <h2 id={TITLE_ID} className='text-sm font-semibold text-foreground'>
              Próximos vencimentos
            </h2>
            <p className='text-xs text-muted-foreground'>Próximos 30 dias</p>
          </div>
        </div>

        {error || !forecast ? (
          <p className='text-sm text-destructive'>
            {error ?? 'Não foi possível carregar os próximos vencimentos.'}
          </p>
        ) : (
          <>
            <div className='flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground'>
              {forecast.dailySurplus === null ? (
                <span>Sem lançamentos nos últimos 30 dias pra comparar</span>
              ) : (
                <span>
                  O que sobra por dia (média dos últimos 30 dias, sem pagamento de dívidas):{' '}
                  <span className='font-semibold text-foreground'>{formatMoney(forecast.dailySurplus)}</span>
                </span>
              )}
              <HelpPopover label='Como calculamos o que sobra por dia?' size='sm'>
                <p className='text-muted-foreground'>
                  Somamos o que entrou e tiramos o que saiu nos últimos 30 dias, sem contar os
                  pagamentos de dívida, e dividimos por 30.
                </p>
                <p className='text-muted-foreground'>
                  Os pagamentos ficam de fora porque as dívidas já aparecem abaixo: contá-los de
                  novo faria a sobra parecer menor do que é.
                </p>
              </HelpPopover>
            </div>

            {forecast.rows.length === 0 ? (
              <p className='text-sm text-muted-foreground'>Nenhuma dívida vence nos próximos 30 dias.</p>
            ) : (
              <ul className='divide-y divide-border'>
                {forecast.rows.map((row) => (
                  <ForecastRow key={row.dueDate ?? row.kind} row={row} />
                ))}
              </ul>
            )}

            {forecast.hiddenRowsCount > 0 ? (
              <Link
                href='/debts/pending'
                className='inline-flex items-center gap-1 rounded-sm text-sm font-medium text-income hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                Ver todas as dívidas pendentes
                <ArrowRight aria-hidden='true' className='size-4' />
              </Link>
            ) : null}
          </>
        )}
      </Card>
    </section>
  );
}

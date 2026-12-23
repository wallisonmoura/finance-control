import { render, screen, within } from '@testing-library/react';

import { DebtForecastCard } from '@/modules/forecast/presentation/ui/components/debt-forecast-card';
import {
  DebtForecastUi,
  ForecastRowUi,
} from '@/modules/forecast/presentation/ui/types/forecast-ui.types';
import { formatMoney } from '@/shared/presentation/ui/utils/format-money';

// getByText normalizes the page's non-breaking spaces; formatMoney keeps them.
const money = (value: number) => formatMoney(value).replace(/\u00a0/g, ' ');

function row(overrides: Partial<ForecastRowUi>): ForecastRowUi {
  return {
    kind: 'UPCOMING',
    dueDate: '2026-12-10',
    descriptions: ['Cartão'],
    cumulativeTotal: 1800,
    missing: 400,
    days: 10,
    perDay: 40,
    aboveUsualSurplus: false,
    ...overrides,
  };
}

const forecast: DebtForecastUi = {
  dailySurplus: 60,
  rows: [
    row({ kind: 'OVERDUE', dueDate: null, descriptions: ['Internet'], cumulativeTotal: 150, missing: 0, days: 1, perDay: null }),
    row({ dueDate: '2026-12-05', descriptions: ['Aluguel'], cumulativeTotal: 1050, missing: 0, days: 5, perDay: null }),
    row({}),
  ],
  hiddenRowsCount: 0,
};

function rowItems() {
  return within(screen.getByRole('list')).getAllByRole('listitem');
}

describe('DebtForecastCard', () => {
  it('should name the section by its title', () => {
    render(<DebtForecastCard forecast={forecast} />);

    expect(screen.getByRole('region', { name: 'Próximos vencimentos' })).toBeInTheDocument();
    expect(screen.getByText('Próximos 30 dias')).toBeInTheDocument();
  });

  it('should show the usual daily surplus', () => {
    render(<DebtForecastCard forecast={forecast} />);

    expect(
      screen.getByText(/O que sobra por dia \(média dos últimos 30 dias, sem pagamento de dívidas\)/),
    ).toBeInTheDocument();
    expect(screen.getByText(money(60))).toBeInTheDocument();
  });

  it('should show the overdue row first with its label', () => {
    render(<DebtForecastCard forecast={forecast} />);

    expect(within(rowItems()[0]).getByText('Vencidas')).toBeInTheDocument();
    expect(within(rowItems()[0]).getByText('Internet')).toBeInTheDocument();
  });

  it('should show what is missing and the per day of a row', () => {
    render(<DebtForecastCard forecast={forecast} />);

    const item = rowItems()[2];
    expect(within(item).getByText(`Faltam ${money(400)}`)).toBeInTheDocument();
    expect(within(item).getByText(`${money(40)} por dia`)).toBeInTheDocument();
  });

  it('should say the wallet covers a row with nothing missing', () => {
    render(<DebtForecastCard forecast={forecast} />);

    expect(within(rowItems()[1]).getByText('Coberto pela sua Carteira')).toBeInTheDocument();
  });

  it('should only mention the usual surplus when the per day is above it', () => {
    const { rerender } = render(<DebtForecastCard forecast={forecast} />);

    expect(screen.queryByText('acima do que você costuma sobrar')).not.toBeInTheDocument();

    rerender(
      <DebtForecastCard forecast={{ ...forecast, rows: [row({ perDay: 80, missing: 800, aboveUsualSurplus: true })] }} />,
    );

    expect(screen.getByText('acima do que você costuma sobrar')).toBeInTheDocument();
  });

  it('should list two descriptions and count the rest', () => {
    render(
      <DebtForecastCard forecast={{ ...forecast, rows: [row({ descriptions: ['Cartão', 'Escola', 'Gás'] })] }} />,
    );

    expect(screen.getByText('Cartão, Escola e mais 1')).toBeInTheDocument();
  });

  it('should link to all pending debts when rows are hidden', () => {
    render(<DebtForecastCard forecast={{ ...forecast, hiddenRowsCount: 2 }} />);

    expect(screen.getByRole('link', { name: 'Ver todas as dívidas pendentes' })).toHaveAttribute(
      'href',
      '/debts/pending',
    );
  });

  it('should say no debt is due in the next 30 days', () => {
    render(<DebtForecastCard forecast={{ ...forecast, rows: [] }} />);

    expect(screen.getByText('Nenhuma dívida vence nos próximos 30 dias.')).toBeInTheDocument();
  });

  it('should say there is nothing to compare without entries', () => {
    render(<DebtForecastCard forecast={{ ...forecast, dailySurplus: null }} />);

    expect(screen.getByText('Sem lançamentos nos últimos 30 dias pra comparar')).toBeInTheDocument();
  });

  it('should show a negative surplus with its sign', () => {
    render(<DebtForecastCard forecast={{ ...forecast, dailySurplus: -20 }} />);

    expect(screen.getByText(money(-20))).toBeInTheDocument();
  });

  it('should show the load error', () => {
    render(<DebtForecastCard error='Não foi possível carregar os próximos vencimentos.' />);

    expect(screen.getByText('Não foi possível carregar os próximos vencimentos.')).toBeInTheDocument();
  });

  it('should give each row an accessible text with the full date', () => {
    render(<DebtForecastCard forecast={forecast} />);

    const text = rowItems()[2].textContent ?? '';
    expect(text).toContain('até 10 de dezembro');
    expect(text).toContain(`Faltam ${formatMoney(400)}`);
    expect(text).toContain(`${formatMoney(40)} por dia`);
  });
});

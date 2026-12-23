import {
  buildDebtForecast,
  ForecastDebt,
  ForecastEntry,
} from '@/modules/forecast/domain/services/build-debt-forecast';

const debt = (description: string, amount: number, dueDate: string): ForecastDebt => ({
  description,
  amount,
  dueDate,
});

const income = (amount: number): ForecastEntry => ({ type: 'INCOME', amount, fromDebtPayment: false });
const expense = (amount: number, fromDebtPayment = false): ForecastEntry => ({
  type: 'EXPENSE',
  amount,
  fromDebtPayment,
});

// The example from the spec (section 3.4): today 01/12, R$ 1.400 in the wallet,
// R$ 60 left per day on average.
const baseDebts = [
  debt('Internet', 150, '2026-11-28'),
  debt('Aluguel', 900, '2026-12-05'),
  debt('Cartão', 750, '2026-12-10'),
  debt('Energia', 500, '2026-12-20'),
];
const baseEntries = [income(3000), expense(1200), expense(500, true)];

function build(overrides: Partial<Parameters<typeof buildDebtForecast>[0]> = {}) {
  return buildDebtForecast({
    today: '2026-12-01',
    walletTotal: 1400,
    pendingDebts: baseDebts,
    recentEntries: baseEntries,
    ...overrides,
  });
}

describe('buildDebtForecast', () => {
  it('should compute the daily surplus without debt payments', () => {
    expect(build().dailySurplus).toBe(60);
  });

  it('should put overdue debts in a first row counted as today', () => {
    expect(build().rows[0]).toEqual({
      kind: 'OVERDUE',
      dueDate: null,
      descriptions: ['Internet'],
      cumulativeTotal: 150,
      missing: 0,
      days: 1,
      perDay: null,
      aboveUsualSurplus: false,
    });
  });

  it('should accumulate and compute what is missing per day', () => {
    const [, ...rows] = build().rows;

    expect(rows).toEqual([
      expect.objectContaining({ kind: 'UPCOMING', dueDate: '2026-12-05', cumulativeTotal: 1050, missing: 0, perDay: null }),
      expect.objectContaining({ dueDate: '2026-12-10', cumulativeTotal: 1800, missing: 400, days: 10, perDay: 40 }),
      expect.objectContaining({ dueDate: '2026-12-20', cumulativeTotal: 2300, missing: 900, days: 20, perDay: 45 }),
    ]);
    expect(rows.every((row) => !row.aboveUsualSurplus)).toBe(true);
  });

  it('should flag a per day above the usual surplus', () => {
    const row = build({ walletTotal: 1000 }).rows.find((item) => item.dueDate === '2026-12-10');

    expect(row).toMatchObject({ missing: 800, perDay: 80, aboveUsualSurplus: true });
  });

  it('should make a debt due today its own TODAY row with one day', () => {
    const forecast = build({ pendingDebts: [debt('Água', 80, '2026-12-01')] });

    expect(forecast.rows).toEqual([
      expect.objectContaining({ kind: 'TODAY', dueDate: '2026-12-01', days: 1, cumulativeTotal: 80 }),
    ]);
  });

  it('should group debts with the same due date in one row', () => {
    const forecast = build({
      pendingDebts: [debt('Cartão', 300, '2026-12-10'), debt('Escola', 200, '2026-12-10')],
    });

    expect(forecast.rows).toEqual([
      expect.objectContaining({ descriptions: ['Cartão', 'Escola'], cumulativeTotal: 500 }),
    ]);
  });

  it('should include the 30th day and leave out the 31st', () => {
    const forecast = build({
      pendingDebts: [debt('Dentro', 100, '2026-12-30'), debt('Fora', 100, '2026-12-31')],
    });

    expect(forecast.rows.map((row) => row.dueDate)).toEqual(['2026-12-30']);
  });

  it('should round the per day up to the cent', () => {
    const forecast = build({ walletTotal: 0, pendingDebts: [debt('Gás', 100, '2026-12-03')] });

    expect(forecast.rows[0]).toMatchObject({ days: 3, missing: 100, perDay: 33.34 });
  });

  it('should show at most 6 date rows and count the hidden ones', () => {
    const dates = ['02', '04', '06', '08', '10', '12', '14'].map((day) => debt(`D${day}`, 10, `2026-12-${day}`));
    const forecast = build({ pendingDebts: [debt('Atrasada', 10, '2026-11-20'), ...dates] });

    expect(forecast.rows).toHaveLength(7);
    expect(forecast.rows[0].kind).toBe('OVERDUE');
    expect(forecast.rows[6].dueDate).toBe('2026-12-12');
    expect(forecast.hiddenRowsCount).toBe(1);
  });

  it('should count days across the year turn', () => {
    const forecast = build({ today: '2026-12-20', pendingDebts: [debt('IPVA', 100, '2027-01-05')] });

    expect(forecast.rows[0].days).toBe(17);
  });

  it('should leave the surplus null without entries', () => {
    const forecast = build({ walletTotal: 0, recentEntries: [] });

    expect(forecast.dailySurplus).toBeNull();
    expect(forecast.rows.every((row) => !row.aboveUsualSurplus)).toBe(true);
  });

  // Debt payments are left out of the surplus, so with only them there is
  // nothing to compare with.
  it('should leave the surplus null when the only entries are debt payments', () => {
    expect(build({ recentEntries: [expense(500, true)] }).dailySurplus).toBeNull();
  });

  // Summed in cents: amounts that cancel out must give 0, never "-R$ 0,00".
  it.each([
    ['amounts that cancel out', [income(0.3), expense(0.1), expense(0.2)]],
    ['a net loss under half a cent per day', [expense(0.01)]],
  ])('should give a plain zero surplus for %s', (_case, entries) => {
    expect(Object.is(build({ recentEntries: entries }).dailySurplus, 0)).toBe(true);
  });

  it('should keep a negative surplus and flag any missing amount', () => {
    const forecast = build({ walletTotal: 0, recentEntries: [income(300), expense(900)] });

    expect(forecast.dailySurplus).toBe(-20);
    expect(forecast.rows.filter((row) => row.missing > 0).every((row) => row.aboveUsualSurplus)).toBe(true);
  });

  it('should return no rows without debts in the window', () => {
    expect(build({ pendingDebts: [debt('Longe', 100, '2027-03-01')] })).toEqual({
      dailySurplus: 60,
      rows: [],
      hiddenRowsCount: 0,
    });
  });
});

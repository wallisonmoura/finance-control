import { DebtStatus } from '@/modules/debts/domain/enums/debt-status.enum';
import { calculateWalletTotal } from '@/modules/wallet/domain/services/calculate-wallet-total';
import { prisma } from '@/shared/infra/database/prisma/client';
import {
  DebtForecastData,
  DebtForecastDataRepository,
  DebtForecastEntriesPeriod,
} from '../../domain/repositories/debt-forecast-data.repository';

export class PrismaDebtForecastDataRepository implements DebtForecastDataRepository {
  async findByUserId(
    userId: string,
    { start, endExclusive }: DebtForecastEntriesPeriod,
  ): Promise<DebtForecastData> {
    const [wallet, debts, entries] = await Promise.all([
      prisma.wallet.findFirst({
        where: { userId, isDefault: true },
        select: { bankBalance: true, cashBalance: true, receivableBalance: true },
      }),
      prisma.debt.findMany({
        where: { userId, status: DebtStatus.PENDING },
        select: { description: true, amount: true, dueDate: true },
      }),
      prisma.transaction.findMany({
        where: { userId, transactionDate: { gte: start, lt: endExclusive } },
        select: { type: true, amount: true, debtId: true },
      }),
    ]);

    return {
      // No wallet should not happen (a trigger creates one per user).
      walletTotal: wallet
        ? calculateWalletTotal({
            bankBalance: Number(wallet.bankBalance),
            cashBalance: Number(wallet.cashBalance),
            receivableBalance: Number(wallet.receivableBalance),
          })
        : 0,
      pendingDebts: debts.map((debt) => ({
        description: debt.description,
        amount: Number(debt.amount),
        dueDate: debt.dueDate.toISOString().slice(0, 10),
      })),
      recentEntries: entries.map((entry) => ({
        type: entry.type,
        amount: Number(entry.amount),
        fromDebtPayment: entry.debtId !== null,
      })),
    };
  }
}

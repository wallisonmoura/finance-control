import { Card } from '@/shared/presentation/ui/components/card';
import { Skeleton } from '@/shared/presentation/ui/primitives/skeleton';

// Same shape as DebtForecastCard: title, the surplus line and a few rows.
export function DebtForecastCardSkeleton() {
  return (
    <Card className='space-y-4 p-5'>
      <div className='space-y-2'>
        <Skeleton className='h-4 w-40' />
        <Skeleton className='h-3 w-24' />
      </div>
      <Skeleton className='h-4 w-full max-w-md' />
      <div className='divide-y divide-border'>
        {[0, 1, 2].map((index) => (
          <div key={index} className='flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:justify-between'>
            <div className='min-w-0 flex-1 space-y-2'>
              <Skeleton className='h-4 w-full max-w-24' />
              <Skeleton className='h-3 w-full max-w-32' />
            </div>
            <div className='min-w-0 flex-1 space-y-2 sm:flex sm:flex-col sm:items-end'>
              <Skeleton className='h-4 w-full max-w-36' />
              <Skeleton className='h-4 w-full max-w-44' />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

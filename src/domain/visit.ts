export const outcomes = ['Order placed', 'No order', 'Follow up', 'Shop closed'] as const;

export type NewVisitInput = {
  shopName: string;
  outcome: (typeof outcomes)[number];
  note: string;
};

export type Visit = Omit<NewVisitInput, 'outcome'> & {
  id: string;
  outcome: NewVisitInput['outcome'] | null;
  createdAt: number;
  syncStatus: 'pending' | 'synced' | 'failed';
  retryCount: number;
  nextRetryAt: number;
};

export function localDayRange(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();
  return {
    start: new Date(year, month, date).getTime(),
    end: new Date(year, month, date + 1).getTime(),
  };
}

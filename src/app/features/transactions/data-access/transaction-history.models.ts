import { TransactionResponse } from './transaction.models';

export type TransactionHistoryFilterType = 'ALL' | 'TOPUP' | 'TRANSFER' | 'WITHDRAW' | 'PAYMENT';

export type TransactionHistoryFilterStatus =
  | 'ALL'
  | 'SUCCESS'
  | 'PENDING'
  | 'FAILED'
  | 'CANCELLED'
  | 'REVERSED';

export interface TransactionCursorPage {
  readonly items: readonly TransactionResponse[];
  readonly nextCursor: string | null;
}

export interface TransactionHistoryQuery {
  readonly limit?: number;
  readonly cursor?: string | null;
  readonly type?: TransactionHistoryFilterType;
  readonly status?: TransactionHistoryFilterStatus;
}

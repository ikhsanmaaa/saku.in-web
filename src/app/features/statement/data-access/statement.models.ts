export interface StatementEntry {
  readonly transactionId: string;
  readonly type: string;
  readonly direction: 'CREDIT' | 'DEBIT';
  readonly amount: number | string;
  readonly balanceAfter: number | string;
  readonly createdAt: string;
}

export interface StatementResponse {
  readonly openingBalance: number | string;
  readonly closingBalance: number | string;
  readonly totalCredit: number | string;
  readonly totalDebit: number | string;
  readonly entries: readonly StatementEntry[];
}

export interface TopupRequest {
  readonly amount: number;
  readonly description?: string;
}

export interface TransferRequest {
  readonly receiverUsername: string;
  readonly amount: number;
  readonly description?: string;
}

export interface WithdrawRequest {
  readonly amount: number;
  readonly description?: string;
}

export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REVERSED' | 'CANCELLED';

export type TransactionDirection = 'CREDIT' | 'DEBIT';

export interface TransactionResponse {
  readonly id: string;
  readonly referenceNumber: string;
  readonly type: string;
  readonly status: TransactionStatus | string;
  readonly amount: number | string;
  readonly fee: number | string;
  readonly senderWalletId?: string | null;
  readonly receiverWalletId?: string | null;
  readonly direction?: TransactionDirection | null;
  readonly createdAt: string;
  readonly reversalOf?: string | null;
}

export interface TransactionSubmissionResult {
  readonly transaction: TransactionResponse;
  readonly isReplayed: boolean;
}

export type AdminReversalTransactionStatus =
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'REVERSED'
  | 'CANCELLED';

export interface AdminReversalRequest {
  readonly reason: string;
}

export interface AdminReversalTransactionResponse {
  readonly id: string;
  readonly referenceNumber: string;
  readonly type: string;
  readonly status: AdminReversalTransactionStatus | string;
  readonly amount: number | string;
  readonly fee: number | string;
  readonly createdAt: string;
  readonly reversalOf?: string | null;
}

export interface AdminReversalSubmissionResult {
  readonly transaction: AdminReversalTransactionResponse;
  readonly isReplayed: boolean;
}

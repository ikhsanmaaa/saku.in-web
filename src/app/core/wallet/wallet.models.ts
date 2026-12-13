export type WalletStatus = 'ACTIVE' | 'BLOCKED' | string;

export interface WalletResponse {
  readonly id: string;
  readonly userId: string;
  readonly balance: number | string;
  readonly status: WalletStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

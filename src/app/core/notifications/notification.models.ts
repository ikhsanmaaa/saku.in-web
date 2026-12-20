export interface NotificationItem {
  readonly id: string;
  readonly type: string;
  readonly message: string;
  readonly readAt: string | null;
  readonly createdAt: string;
}

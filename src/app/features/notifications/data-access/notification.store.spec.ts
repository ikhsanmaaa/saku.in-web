import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ToastService } from '@/core/layout/toast.service';
import { NotificationApi } from './notification.api';
import { NotificationItem } from './notification.models';
import { NotificationStore } from './notification.store';

function buildNotification(id: string, readAt: string | null = null): NotificationItem {
  return {
    id,
    type: 'TRANSACTION_COMPLETED',
    message: `Transaksi ${id} berhasil`,
    readAt,
    createdAt: '2026-12-19T10:00:00Z',
  };
}

describe('NotificationStore', () => {
  let store: NotificationStore;
  let listSpy: ReturnType<typeof vi.fn>;
  let markAsReadSpy: ReturnType<typeof vi.fn>;
  let toastInfoSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listSpy = vi.fn();
    markAsReadSpy = vi.fn();
    toastInfoSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        NotificationStore,
        {
          provide: APP_CONFIG,
          useValue: {
            production: false,
            apiBaseUrl: '/api',
            topupMaxAmount: 10000000,
            transferFee: 0,
            featureFlags: {
              history: true,
              notifications: true,
              statement: false,
              admin: true,
              withdraw: true,
            },
          },
        },
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: () => true,
          },
        },
        {
          provide: ToastService,
          useValue: {
            info: toastInfoSpy,
          },
        },
        {
          provide: NotificationApi,
          useValue: {
            list: listSpy,
            markAsRead: markAsReadSpy,
          },
        },
      ],
    });

    store = TestBed.inject(NotificationStore);
  });

  afterEach(() => {
    store.reset();
  });

  it('should not spam toast on initial load and should show toast for new unread notification on next load', () => {
    listSpy
      .mockReturnValueOnce(of([buildNotification('notif-1', null)]))
      .mockReturnValueOnce(of([buildNotification('notif-2', null), buildNotification('notif-1', null)]));

    store.loadNotifications();
    expect(store.unreadCount()).toBe(1);
    expect(toastInfoSpy).not.toHaveBeenCalled();

    store.loadNotifications(false);
    expect(store.unreadCount()).toBe(2);
    expect(toastInfoSpy).toHaveBeenCalledTimes(1);
    expect(toastInfoSpy).toHaveBeenCalledWith('Notifikasi baru', 'Transaksi notif-2 berhasil');
  });

  it('should decrement unreadCount after markAsRead succeeds', () => {
    listSpy.mockReturnValue(of([buildNotification('notif-1', null)]));
    markAsReadSpy.mockReturnValue(of(undefined));

    store.loadNotifications();
    expect(store.unreadCount()).toBe(1);

    store.markAsRead('notif-1');
    expect(store.unreadCount()).toBe(0);
    expect(markAsReadSpy).toHaveBeenCalledWith('notif-1');
  });
});

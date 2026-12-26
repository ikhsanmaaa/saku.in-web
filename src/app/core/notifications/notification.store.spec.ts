import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { ToastService } from '@/core/layout/toast.service';
import { NotificationApi } from './notification.api';
import { NotificationItem } from './notification.models';
import { NotificationStore } from './notification.store';

describe('NotificationStore', () => {
  it('should run one follow-up refresh when loadNotifications is called while a request is in flight', () => {
    const firstResponseSubject = new Subject<readonly NotificationItem[]>();
    const secondResponseSubject = new Subject<readonly NotificationItem[]>();
    const listSpy = vi
      .fn()
      .mockReturnValueOnce(firstResponseSubject.asObservable())
      .mockReturnValueOnce(secondResponseSubject.asObservable());

    TestBed.configureTestingModule({
      providers: [
        NotificationStore,
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: signal<boolean>(true).asReadonly(),
          },
        },
        {
          provide: NotificationApi,
          useValue: {
            list: listSpy,
            markAsRead: vi.fn(),
          },
        },
        {
          provide: ToastService,
          useValue: {
            info: vi.fn(),
          },
        },
      ],
    });

    const store = TestBed.inject(NotificationStore);

    store.loadNotifications(false);
    store.loadNotifications(false);

    expect(listSpy).toHaveBeenCalledTimes(1);

    firstResponseSubject.next([]);
    firstResponseSubject.complete();

    expect(listSpy).toHaveBeenCalledTimes(2);

    secondResponseSubject.next([
      {
        id: 'notif-1',
        type: 'TOPUP_SUCCESS',
        message: 'Top-Up berhasil',
        readAt: null,
        createdAt: '2026-12-25T10:00:00Z',
      },
    ]);
    secondResponseSubject.complete();

    expect(store.notifications().length).toBe(1);
    expect(store.unreadCount()).toBe(1);
  });
});

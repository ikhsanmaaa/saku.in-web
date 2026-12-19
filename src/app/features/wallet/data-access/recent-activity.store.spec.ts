import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { RecentActivityApi, RecentTransactionItem } from './recent-activity.api';
import { RecentActivityStore } from './recent-activity.store';

describe('RecentActivityStore', () => {
  it('should compute credit, debit, and ratio from recent successful transactions', () => {
    const sampleItems: readonly RecentTransactionItem[] = [
      {
        id: 'tx-1',
        referenceNumber: 'TOPUP-1',
        type: 'TOPUP',
        status: 'SUCCESS',
        amount: 300000,
        fee: 0,
        createdAt: '2026-12-19T10:00:00Z',
      },
      {
        id: 'tx-2',
        referenceNumber: 'TRANSFER-1',
        type: 'TRANSFER',
        status: 'SUCCESS',
        amount: 100000,
        fee: 0,
        createdAt: '2026-12-19T11:00:00Z',
      },
      {
        id: 'tx-3',
        referenceNumber: 'WITHDRAW-1',
        type: 'WITHDRAW',
        status: 'FAILED',
        amount: 50000,
        fee: 0,
        createdAt: '2026-12-19T12:00:00Z',
      },
    ];

    TestBed.configureTestingModule({
      providers: [
        RecentActivityStore,
        {
          provide: APP_CONFIG,
          useValue: {
            production: false,
            apiBaseUrl: '/api',
            topupMaxAmount: 10000000,
            transferFee: 0,
            featureFlags: {
              history: true,
              notifications: false,
              statement: false,
              admin: false,
              withdraw: true,
            },
          },
        },
        {
          provide: RecentActivityApi,
          useValue: {
            fetchRecent: vi.fn().mockReturnValue(of(sampleItems)),
          },
        },
      ],
    });

    const store = TestBed.inject(RecentActivityStore);
    store.loadRecent();

    expect(store.items().length).toBe(3);
    expect(store.totalCredit()).toBe(300000);
    expect(store.totalDebit()).toBe(100000);
    expect(store.creditRatioPercent()).toBe(75);
  });
});

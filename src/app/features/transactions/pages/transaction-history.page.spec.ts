import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { APP_CONFIG } from '@/core/config/app-config.token';
import {
  TransactionHistoryFilterStatus,
  TransactionHistoryFilterType,
} from '../data-access/transaction-history.models';
import { TransactionHistoryStore } from '../data-access/transaction-history.store';
import { TransactionResponse } from '../data-access/transaction.models';
import { TransactionHistoryPage } from './transaction-history.page';

describe('TransactionHistoryPage', () => {
  it('should display incoming TRANSFER as credit (+) and outgoing TRANSFER as debit (-)', async () => {
    const sampleTransactions: readonly TransactionResponse[] = [
      {
        id: 'tx-in',
        referenceNumber: 'TRF-IN-001',
        type: 'TRANSFER',
        status: 'SUCCESS',
        amount: 200000,
        fee: 0,
        direction: 'CREDIT',
        createdAt: '2026-12-26T10:00:00Z',
      },
      {
        id: 'tx-out',
        referenceNumber: 'TRF-OUT-001',
        type: 'TRANSFER',
        status: 'SUCCESS',
        amount: 75000,
        fee: 0,
        direction: 'DEBIT',
        createdAt: '2026-12-26T11:00:00Z',
      },
    ];

    const loadInitialSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [TransactionHistoryPage],
      providers: [
        provideRouter([]),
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
          provide: TransactionHistoryStore,
          useValue: {
            items: signal<readonly TransactionResponse[]>(sampleTransactions).asReadonly(),
            hasMore: signal<boolean>(false).asReadonly(),
            isLoadingInitial: signal<boolean>(false).asReadonly(),
            isLoadingMore: signal<boolean>(false).asReadonly(),
            filterType: signal<TransactionHistoryFilterType>('ALL').asReadonly(),
            filterStatus: signal<TransactionHistoryFilterStatus>('ALL').asReadonly(),
            error: signal<string | null>(null).asReadonly(),
            loadInitial: loadInitialSpy,
            loadMore: vi.fn(),
            setFilterType: vi.fn(),
            setFilterStatus: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TransactionHistoryPage);
    await fixture.whenStable();

    const renderedText = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(loadInitialSpy).toHaveBeenCalled();
    expect(renderedText).toContain('+Rp 200.000,00');
    expect(renderedText).toContain('-Rp 75.000,00');
  });
});

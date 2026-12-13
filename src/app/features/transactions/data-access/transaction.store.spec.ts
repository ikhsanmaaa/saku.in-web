import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { WalletStore } from '@/core/wallet/wallet.store';
import { TransactionApi } from './transaction.api';
import { TransactionStore } from './transaction.store';

describe('TransactionStore', () => {
  let topUpSpy: ReturnType<typeof vi.fn>;
  let refreshWalletSpy: ReturnType<typeof vi.fn>;
  let toastSuccessSpy: ReturnType<typeof vi.fn>;
  let store: TransactionStore;

  beforeEach(() => {
    topUpSpy = vi.fn();
    refreshWalletSpy = vi.fn();
    toastSuccessSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: TransactionApi,
          useValue: {
            topUp: topUpSpy,
            transfer: vi.fn(),
            withdraw: vi.fn(),
          },
        },
        {
          provide: WalletStore,
          useValue: {
            refresh: refreshWalletSpy,
          },
        },
        {
          provide: ToastService,
          useValue: {
            success: toastSuccessSpy,
          },
        },
      ],
    });

    store = TestBed.inject(TransactionStore);
  });

  it('should refresh wallet and store lastResult when submitTopup succeeds', () => {
    topUpSpy.mockReturnValue(
      of({
        transaction: {
          id: 'tx-1',
          referenceNumber: 'TOPUP-001',
          type: 'TOPUP',
          status: 'SUCCESS',
          amount: 100000,
          fee: 0,
          createdAt: '2026-12-13T03:00:00Z',
        },
        isReplayed: false,
      }),
    );

    store.submitTopup({ amount: 100000 }, 'idem-key-12345678').subscribe();

    expect(store.lastResult()?.transaction.referenceNumber).toBe('TOPUP-001');
    expect(refreshWalletSpy).toHaveBeenCalled();
    expect(toastSuccessSpy).toHaveBeenCalled();
    expect(store.isSubmitting()).toBe(false);
  });

  it('should store error message when submitTopup fails with 409', () => {
    topUpSpy.mockReturnValue(
      throwError(() => new ApiError({ status: 409, message: 'Wallet is blocked' })),
    );

    store.submitTopup({ amount: 100000 }, 'idem-key-12345678').subscribe({
      error: () => {
        // Expected error path
      },
    });

    expect(store.error()).toBe('Wallet is blocked');
    expect(refreshWalletSpy).not.toHaveBeenCalled();
    expect(store.isSubmitting()).toBe(false);
  });
});

import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiError } from '@/core/http/api-error.model';
import { WalletApi } from './wallet.api';
import { WalletStore } from './wallet.store';

describe('WalletStore', () => {
  let getMyWalletSpy: ReturnType<typeof vi.fn>;
  let store: WalletStore;

  beforeEach(() => {
    getMyWalletSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: WalletApi,
          useValue: {
            getMyWallet: getMyWalletSpy,
          },
        },
      ],
    });

    store = TestBed.inject(WalletStore);
  });

  it('should load wallet and compute isBlocked when status is BLOCKED', () => {
    getMyWalletSpy.mockReturnValue(
      of({
        id: 'wallet-1',
        userId: 'user-1',
        balance: 500000,
        status: 'BLOCKED',
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      }),
    );

    store.loadWallet();

    expect(store.wallet()?.balance).toBe(500000);
    expect(store.isBlocked()).toBe(true);
    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('should store error message when loadWallet fails', () => {
    getMyWalletSpy.mockReturnValue(
      throwError(() => new ApiError({ status: 404, message: 'Wallet not found' })),
    );

    store.refresh();

    expect(store.error()).toBe('Wallet not found');
    expect(store.isLoading()).toBe(false);
  });

  it('should toggle balance visibility signal', () => {
    expect(store.isBalanceHidden()).toBe(false);
    store.toggleBalanceVisibility();
    expect(store.isBalanceHidden()).toBe(true);
  });
});

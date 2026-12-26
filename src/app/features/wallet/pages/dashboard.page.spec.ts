import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { ToastService } from '@/core/layout/toast.service';
import { WalletResponse } from '@/core/wallet/wallet.models';
import { WalletStore } from '@/core/wallet/wallet.store';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  let walletSignal: ReturnType<typeof signal<WalletResponse | null>>;
  let isLoadingSignal: ReturnType<typeof signal<boolean>>;
  let errorSignal: ReturnType<typeof signal<string | null>>;
  let isBalanceHiddenSignal: ReturnType<typeof signal<boolean>>;
  let loadWalletSpy: ReturnType<typeof vi.fn>;
  let refreshSpy: ReturnType<typeof vi.fn>;
  let toggleBalanceSpy: ReturnType<typeof vi.fn>;
  let toastErrorSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    walletSignal = signal<WalletResponse | null>({
      id: '22222222-2222-2222-2222-000000000001',
      userId: '11111111-1111-1111-1111-000000000001',
      balance: 310000,
      status: 'ACTIVE',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-12-01T08:00:00Z',
    });
    isLoadingSignal = signal<boolean>(false);
    errorSignal = signal<string | null>(null);
    isBalanceHiddenSignal = signal<boolean>(false);
    loadWalletSpy = vi.fn();
    refreshSpy = vi.fn();
    toggleBalanceSpy = vi.fn(() => isBalanceHiddenSignal.update((hidden) => !hidden));
    toastErrorSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [
        provideRouter([]),
        {
          provide: WalletStore,
          useValue: {
            wallet: walletSignal.asReadonly(),
            isLoading: isLoadingSignal.asReadonly(),
            error: errorSignal.asReadonly(),
            isBalanceHidden: isBalanceHiddenSignal.asReadonly(),
            isBlocked: computed(() => walletSignal()?.status === 'BLOCKED'),
            loadWallet: loadWalletSpy,
            refresh: refreshSpy,
            toggleBalanceVisibility: toggleBalanceSpy,
          },
        },
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: signal<boolean>(true).asReadonly(),
            user: signal({
              id: 'user-1',
              username: 'alice',
              email: 'alice@saku.in',
              phoneNumber: '+628110000001',
              role: 'USER' as const,
            }).asReadonly(),
          },
        },
        {
          provide: ToastService,
          useValue: {
            error: toastErrorSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('should render formatted IDR balance and mask it when eye toggle is clicked', async () => {
    const fixture = TestBed.createComponent(DashboardPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(loadWalletSpy).toHaveBeenCalled();
    expect(
      compiledElement.querySelector('[data-testid="wallet-balance-value"]')?.textContent?.trim(),
    ).toBe('Rp 310.000,00');

    const toggleButton = compiledElement.querySelector(
      '[data-testid="toggle-balance-button"]',
    ) as HTMLButtonElement;
    toggleButton.click();
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="wallet-balance-value"]')?.textContent?.trim(),
    ).toBe('Rp •••••••••');
  });

  it('should disable money actions and show blocked alert when wallet status is BLOCKED', async () => {
    walletSignal.set({
      id: '22222222-2222-2222-2222-000000000001',
      userId: '11111111-1111-1111-1111-000000000001',
      balance: 310000,
      status: 'BLOCKED',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-12-01T08:00:00Z',
    });

    const fixture = TestBed.createComponent(DashboardPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(compiledElement.querySelector('[data-testid="wallet-blocked-alert"]')).not.toBeNull();
    expect(compiledElement.querySelector('[data-testid="quick-action-topup"]')).toBeNull();

    const blockedTopupButton = compiledElement.querySelector(
      '[data-testid="blocked-action-topup"]',
    ) as HTMLButtonElement;
    blockedTopupButton.click();
    expect(toastErrorSpy).toHaveBeenCalled();
  });
});

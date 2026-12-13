import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WalletStore } from '@/core/wallet/wallet.store';
import { TransactionSubmissionResult } from '../data-access/transaction.models';
import { TransactionStore } from '../data-access/transaction.store';
import { TopupPage } from './topup.page';

describe('TopupPage', () => {
  let isSubmittingSignal: ReturnType<typeof signal<boolean>>;
  let errorSignal: ReturnType<typeof signal<string | null>>;
  let lastResultSignal: ReturnType<typeof signal<TransactionSubmissionResult | null>>;
  let submitTopupSpy: ReturnType<typeof vi.fn>;
  let resetStateSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    isSubmittingSignal = signal<boolean>(false);
    errorSignal = signal<string | null>(null);
    lastResultSignal = signal<TransactionSubmissionResult | null>(null);
    submitTopupSpy = vi.fn();
    resetStateSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [TopupPage],
      providers: [
        {
          provide: APP_CONFIG,
          useValue: {
            production: false,
            apiBaseUrl: '/api',
            topupMaxAmount: 10000000,
            transferFee: 0,
            featureFlags: {
              history: false,
              notifications: false,
              statement: false,
              admin: false,
              withdraw: false,
            },
          },
        },
        {
          provide: WalletStore,
          useValue: {
            wallet: signal({
              id: 'wallet-1',
              userId: 'user-1',
              balance: 300000,
              status: 'ACTIVE',
              createdAt: '2026-11-01T00:00:00Z',
              updatedAt: '2026-12-01T00:00:00Z',
            }).asReadonly(),
            isBlocked: signal(false).asReadonly(),
            loadWallet: vi.fn(),
          },
        },
        {
          provide: TransactionStore,
          useValue: {
            isSubmitting: isSubmittingSignal.asReadonly(),
            error: errorSignal.asReadonly(),
            lastResult: lastResultSignal.asReadonly(),
            submitTopup: submitTopupSpy,
            resetState: resetStateSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('should update projected balance when preset button is clicked', async () => {
    const fixture = TestBed.createComponent(TopupPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    expect(
      compiledElement.querySelector('[data-testid="projected-balance"]')?.textContent?.trim(),
    ).toBe('Rp 400.000,00');

    const presetButton = compiledElement.querySelector(
      '[data-testid="preset-500000"]',
    ) as HTMLButtonElement;
    presetButton.click();
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="projected-balance"]')?.textContent?.trim(),
    ).toBe('Rp 800.000,00');
  });

  it('should open confirm dialog and submit topup with generated Idempotency-Key', async () => {
    const sampleResult: TransactionSubmissionResult = {
      transaction: {
        id: 'tx-1',
        referenceNumber: 'TOPUP-20261213-001',
        type: 'TOPUP',
        status: 'SUCCESS',
        amount: 100000,
        fee: 0,
        createdAt: '2026-12-13T03:00:00Z',
      },
      isReplayed: false,
    };
    submitTopupSpy.mockReturnValue(of(sampleResult));

    const fixture = TestBed.createComponent(TopupPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const confirmButton = Array.from(compiledElement.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Kirim Top-Up'),
    );
    expect(confirmButton).toBeDefined();

    confirmButton?.click();
    await fixture.whenStable();

    expect(submitTopupSpy).toHaveBeenCalledTimes(1);
    const [submittedPayload, submittedKey] = submitTopupSpy.mock.calls[0] as [
      { amount: number },
      string,
    ];
    expect(submittedPayload.amount).toBe(100000);
    expect(submittedKey.length).toBeGreaterThanOrEqual(8);
  });
});

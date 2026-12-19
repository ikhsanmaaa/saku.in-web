import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ApiError, RiskReasonCode } from '@/core/http/api-error.model';
import { WalletStore } from '@/core/wallet/wallet.store';
import { TransactionSubmissionResult } from '../data-access/transaction.models';
import { TransactionStore } from '../data-access/transaction.store';
import { TransferPage } from './transfer.page';

describe('TransferPage', () => {
  let submitTransferSpy: ReturnType<typeof vi.fn>;
  let errorSignal: ReturnType<typeof signal<string | null>>;
  let riskDeniedReasonSignal: ReturnType<typeof signal<RiskReasonCode | null>>;
  let lastResultSignal: ReturnType<typeof signal<TransactionSubmissionResult | null>>;

  beforeEach(async () => {
    localStorage.clear();
    submitTransferSpy = vi.fn();
    errorSignal = signal<string | null>(null);
    riskDeniedReasonSignal = signal<RiskReasonCode | null>(null);
    lastResultSignal = signal<TransactionSubmissionResult | null>(null);

    await TestBed.configureTestingModule({
      imports: [TransferPage],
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
          provide: AuthStore,
          useValue: {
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
            isSubmitting: signal(false).asReadonly(),
            error: errorSignal.asReadonly(),
            riskDeniedReason: riskDeniedReasonSignal.asReadonly(),
            lastResult: lastResultSignal.asReadonly(),
            submitTransfer: submitTransferSpy,
            resetState: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should prevent transfer to own username when user types their own username', async () => {
    const fixture = TestBed.createComponent(TransferPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const receiverInput = compiledElement.querySelector('#transfer-receiver') as HTMLInputElement;
    receiverInput.value = 'alice';
    receiverInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="receiver-error"]')?.textContent,
    ).toContain('Tidak dapat transfer ke akun sendiri');
  });

  it('should submit transfer with Idempotency-Key and save recipient to localStorage', async () => {
    submitTransferSpy.mockReturnValue(
      of({
        transaction: {
          id: 'tx-2',
          referenceNumber: 'TRF-20261213-001',
          type: 'TRANSFER',
          status: 'SUCCESS',
          amount: 50000,
          fee: 0,
          createdAt: '2026-12-13T03:00:00Z',
        },
        isReplayed: false,
      }),
    );

    const fixture = TestBed.createComponent(TransferPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    (compiledElement.querySelector('#transfer-receiver') as HTMLInputElement).value = 'budi';
    compiledElement.querySelector('#transfer-receiver')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#transfer-amount') as HTMLInputElement).value = '50000';
    compiledElement.querySelector('#transfer-amount')?.dispatchEvent(new Event('input'));
    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const confirmButton = Array.from(compiledElement.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Kirim Transfer'),
    );
    confirmButton?.click();
    await fixture.whenStable();

    expect(submitTransferSpy).toHaveBeenCalledTimes(1);
    const [submittedPayload, submittedKey] = submitTransferSpy.mock.calls[0] as [
      { receiverUsername: string; amount: number },
      string,
    ];
    expect(submittedPayload.receiverUsername).toBe('budi');
    expect(submittedPayload.amount).toBe(50000);
    expect(submittedKey.length).toBeGreaterThanOrEqual(8);
    expect(localStorage.getItem('sakuin_recent_recipients')).toContain('budi');
  });

  it('should render risk banner and reset Idempotency-Key when 422 RISK_DENIED occurs', async () => {
    const riskError = new ApiError({
      status: 422,
      code: 'RISK_DENIED',
      reasonCode: 'DAILY_LIMIT',
      message: 'Batas total transaksi harian Anda telah tercapai. Coba lagi besok.',
    });

    submitTransferSpy.mockImplementation(() => {
      errorSignal.set(riskError.message);
      riskDeniedReasonSignal.set('DAILY_LIMIT');
      return throwError(() => riskError);
    });

    const fixture = TestBed.createComponent(TransferPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    (compiledElement.querySelector('#transfer-receiver') as HTMLInputElement).value = 'budi';
    compiledElement.querySelector('#transfer-receiver')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#transfer-amount') as HTMLInputElement).value = '50000';
    compiledElement.querySelector('#transfer-amount')?.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    Array.from(compiledElement.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Kirim Transfer'))
      ?.click();
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="transfer-risk-denied-banner"]')?.textContent,
    ).toContain('DAILY_LIMIT');

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    Array.from(compiledElement.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Kirim Transfer'))
      ?.click();
    await fixture.whenStable();

    expect(submitTransferSpy).toHaveBeenCalledTimes(2);
    const firstKey = submitTransferSpy.mock.calls[0][1] as string;
    const secondKey = submitTransferSpy.mock.calls[1][1] as string;
    expect(secondKey).not.toBe(firstKey);
  });
});

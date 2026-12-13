import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { WalletStore } from '@/core/wallet/wallet.store';
import { TransactionSubmissionResult } from '../data-access/transaction.models';
import { TransactionStore } from '../data-access/transaction.store';
import { WithdrawPage } from './withdraw.page';

describe('WithdrawPage', () => {
  let submitWithdrawSpy: ReturnType<typeof vi.fn>;
  let lastResultSignal: ReturnType<typeof signal<TransactionSubmissionResult | null>>;

  beforeEach(async () => {
    submitWithdrawSpy = vi.fn();
    lastResultSignal = signal<TransactionSubmissionResult | null>(null);

    await TestBed.configureTestingModule({
      imports: [WithdrawPage],
      providers: [
        {
          provide: WalletStore,
          useValue: {
            wallet: signal({
              id: 'wallet-1',
              userId: 'user-1',
              balance: 200000,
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
            error: signal<string | null>(null).asReadonly(),
            lastResult: lastResultSignal.asReadonly(),
            submitWithdraw: submitWithdrawSpy,
            resetState: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  it('should compute remaining balance when 50% preset is clicked and warn when exceeding balance', async () => {
    const fixture = TestBed.createComponent(WithdrawPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const halfPresetButton = compiledElement.querySelector(
      '[data-testid="withdraw-preset-50"]',
    ) as HTMLButtonElement;
    halfPresetButton.click();
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="remaining-balance"]')?.textContent?.trim(),
    ).toBe('Rp 100.000,00');

    const amountInput = compiledElement.querySelector('#withdraw-amount') as HTMLInputElement;
    amountInput.value = '300000';
    amountInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="balance-safety-hint"]')?.textContent,
    ).toContain('Nominal penarikan melebihi saldo tersedia');
  });

  it('should submit withdraw with generated Idempotency-Key after confirmation', async () => {
    submitWithdrawSpy.mockReturnValue(
      of({
        transaction: {
          id: 'tx-3',
          referenceNumber: 'WDR-20261213-001',
          type: 'WITHDRAW',
          status: 'SUCCESS',
          amount: 50000,
          fee: 0,
          createdAt: '2026-12-13T03:00:00Z',
        },
        isReplayed: false,
      }),
    );

    const fixture = TestBed.createComponent(WithdrawPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const quarterPresetButton = compiledElement.querySelector(
      '[data-testid="withdraw-preset-25"]',
    ) as HTMLButtonElement;
    quarterPresetButton.click();
    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const confirmButton = Array.from(compiledElement.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Tarik Saldo'),
    );
    confirmButton?.click();
    await fixture.whenStable();

    expect(submitWithdrawSpy).toHaveBeenCalledTimes(1);
    const [submittedPayload, submittedKey] = submitWithdrawSpy.mock.calls[0] as [
      { amount: number },
      string,
    ];
    expect(submittedPayload.amount).toBe(50000);
    expect(submittedKey.length).toBeGreaterThanOrEqual(8);
  });
});

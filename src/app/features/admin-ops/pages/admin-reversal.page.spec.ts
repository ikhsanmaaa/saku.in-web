import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AdminReversalSubmissionResult } from '../data-access/admin-reversal.models';
import { AdminReversalStore } from '../data-access/admin-reversal.store';
import { AdminReversalPage } from './admin-reversal.page';

describe('AdminReversalPage', () => {
  const isSubmittingSignal = signal<boolean>(false);
  const errorSignal = signal<string | null>(null);
  const lastResultSignal = signal<AdminReversalSubmissionResult | null>(null);

  let mockAdminReversalStore: {
    isSubmitting: ReturnType<typeof isSubmittingSignal.asReadonly>;
    error: ReturnType<typeof errorSignal.asReadonly>;
    lastResult: ReturnType<typeof lastResultSignal.asReadonly>;
    submitReversal: ReturnType<typeof vi.fn>;
    resetState: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    isSubmittingSignal.set(false);
    errorSignal.set(null);
    lastResultSignal.set(null);

    mockAdminReversalStore = {
      isSubmitting: isSubmittingSignal.asReadonly(),
      error: errorSignal.asReadonly(),
      lastResult: lastResultSignal.asReadonly(),
      submitReversal: vi.fn(),
      resetState: vi.fn(() => {
        errorSignal.set(null);
        lastResultSignal.set(null);
      }),
    };

    TestBed.configureTestingModule({
      imports: [AdminReversalPage],
      providers: [
        { provide: AdminReversalStore, useValue: mockAdminReversalStore },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ txId: 'tx-prefilled-99' }),
            },
          },
        },
      ],
    });
  });

  it('should prefill transactionId from txId query parameter and render protocol card initially', () => {
    const fixture = TestBed.createComponent(AdminReversalPage);
    fixture.detectChanges();

    const transactionInput = fixture.nativeElement.querySelector(
      '[data-testid="reversal-transaction-id-input"]',
    ) as HTMLInputElement;
    const protocolCard = fixture.nativeElement.querySelector('[data-testid="reversal-protocol-card"]');

    expect(transactionInput.value).toBe('tx-prefilled-99');
    expect(protocolCard).not.toBeNull();
  });

  it('should open confirmation dialog and submit reversal with Idempotency-Key when confirmed', () => {
    const mockResult: AdminReversalSubmissionResult = {
      transaction: {
        id: 'rev-55',
        referenceNumber: 'REV-20261213-0055',
        type: 'REVERSAL',
        status: 'REVERSED',
        amount: '75000.00',
        fee: '0.00',
        createdAt: '2026-12-13T10:30:00Z',
        reversalOf: 'tx-prefilled-99',
      },
      isReplayed: false,
    };
    mockAdminReversalStore.submitReversal.mockImplementation(() => {
      lastResultSignal.set(mockResult);
      return of(mockResult);
    });

    const fixture = TestBed.createComponent(AdminReversalPage);
    fixture.detectChanges();

    const reasonInput = fixture.nativeElement.querySelector(
      '[data-testid="reversal-reason-input"]',
    ) as HTMLTextAreaElement;
    reasonInput.value = 'Koreksi laporan #1042';
    reasonInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector(
      '[data-testid="reversal-submit-button"]',
    ) as HTMLButtonElement;
    submitButton.click();
    fixture.detectChanges();

    const confirmDialogElement = fixture.nativeElement.querySelector('app-confirm-dialog') as HTMLElement;
    expect(confirmDialogElement.textContent).toContain('Idempotency-Key:');
    expect(confirmDialogElement.querySelector('.font-mono')?.textContent?.trim()).toBe('tx-prefilled-99');

    const dialogButtons = Array.from(
      fixture.nativeElement.querySelectorAll('app-confirm-dialog button') as NodeListOf<HTMLButtonElement>,
    );
    const confirmButton = dialogButtons.find((button) =>
      button.textContent?.includes('Ya, Balik Transaksi'),
    );
    expect(confirmButton).toBeDefined();
    confirmButton?.click();
    fixture.detectChanges();

    expect(mockAdminReversalStore.submitReversal).toHaveBeenCalledTimes(1);
    const [calledTransactionId, calledPayload, calledKey] =
      mockAdminReversalStore.submitReversal.mock.calls[0];
    expect(calledTransactionId).toBe('tx-prefilled-99');
    expect(calledPayload).toEqual({ reason: 'Koreksi laporan #1042' });
    expect(typeof calledKey).toBe('string');
    expect(calledKey.length).toBeGreaterThanOrEqual(8);

    const resultCard = fixture.nativeElement.querySelector('[data-testid="reversal-result-card"]');
    const referenceElement = fixture.nativeElement.querySelector(
      '[data-testid="reversal-reference"]',
    ) as HTMLElement;
    expect(resultCard).not.toBeNull();
    expect(referenceElement.textContent?.trim()).toBe('REV-20261213-0055');
  });
});

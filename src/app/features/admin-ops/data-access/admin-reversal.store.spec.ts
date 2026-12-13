import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { WalletStore } from '@/core/wallet/wallet.store';
import { AdminReversalApi } from './admin-reversal.api';
import { AdminReversalSubmissionResult } from './admin-reversal.models';
import { AdminReversalStore } from './admin-reversal.store';

describe('AdminReversalStore', () => {
  let adminReversalStore: AdminReversalStore;
  let mockAdminReversalApi: { reverseTransaction: ReturnType<typeof vi.fn> };
  let mockWalletStore: { refresh: ReturnType<typeof vi.fn> };
  let mockToastService: { success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockAdminReversalApi = { reverseTransaction: vi.fn() };
    mockWalletStore = { refresh: vi.fn() };
    mockToastService = { success: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        AdminReversalStore,
        { provide: AdminReversalApi, useValue: mockAdminReversalApi },
        { provide: WalletStore, useValue: mockWalletStore },
        { provide: ToastService, useValue: mockToastService },
      ],
    });

    adminReversalStore = TestBed.inject(AdminReversalStore);
  });

  it('should update lastResult, refresh wallet, and show toast when reversal succeeds', () => {
    const mockResult: AdminReversalSubmissionResult = {
      transaction: {
        id: 'rev-1',
        referenceNumber: 'REV-001',
        type: 'REVERSAL',
        status: 'REVERSED',
        amount: '100000.00',
        fee: '0.00',
        createdAt: '2026-12-13T10:00:00Z',
        reversalOf: 'tx-1',
      },
      isReplayed: false,
    };
    mockAdminReversalApi.reverseTransaction.mockReturnValue(of(mockResult));

    adminReversalStore
      .submitReversal('tx-1', { reason: 'Salah nominal' }, 'idem-1')
      .subscribe();

    expect(adminReversalStore.isSubmitting()).toBe(false);
    expect(adminReversalStore.error()).toBeNull();
    expect(adminReversalStore.lastResult()).toEqual(mockResult);
    expect(mockWalletStore.refresh).toHaveBeenCalledTimes(1);
    expect(mockToastService.success).toHaveBeenCalledWith('Reversal Berhasil', 'Ref REV-001');
  });

  it('should set error signal when reversal fails with ApiError', () => {
    const apiError = new ApiError({
      status: 409,
      message: 'Transaksi sudah dibalik sebelumnya.',
    });
    mockAdminReversalApi.reverseTransaction.mockReturnValue(throwError(() => apiError));

    adminReversalStore
      .submitReversal('tx-1', { reason: 'Salah nominal' }, 'idem-2')
      .subscribe({ error: () => undefined });

    expect(adminReversalStore.isSubmitting()).toBe(false);
    expect(adminReversalStore.error()).toBe('Transaksi sudah dibalik sebelumnya.');
    expect(mockWalletStore.refresh).not.toHaveBeenCalled();
  });
});

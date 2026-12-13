import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import { AdminReversalApi } from './admin-reversal.api';
import { AdminReversalTransactionResponse } from './admin-reversal.models';

describe('AdminReversalApi', () => {
  let adminReversalApi: AdminReversalApi;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: APP_CONFIG,
          useValue: {
            apiBaseUrl: '/api',
            topupMaxAmount: 10000000,
            transferFee: 0,
            featureFlags: { history: false, notifications: false, statement: false, admin: true },
          },
        },
      ],
    });

    adminReversalApi = TestBed.inject(AdminReversalApi);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should post reversal request with Idempotency-Key header and unwrap WebResponse', () => {
    const mockTransaction: AdminReversalTransactionResponse = {
      id: 'rev-100',
      referenceNumber: 'REV-20261213-0001',
      type: 'REVERSAL',
      status: 'REVERSED',
      amount: '50000.00',
      fee: '0.00',
      createdAt: '2026-12-13T10:00:00Z',
      reversalOf: 'tx-original-1',
    };
    const mockEnvelope: WebResponse<AdminReversalTransactionResponse> = {
      data: mockTransaction,
      errors: null,
    };

    let receivedReference = '';
    let receivedReplayed = true;

    adminReversalApi
      .reverseTransaction('tx-original-1', { reason: 'Koreksi salah nominal' }, 'idem-rev-key-1')
      .subscribe((result) => {
        receivedReference = result.transaction.referenceNumber;
        receivedReplayed = result.isReplayed;
      });

    const pendingRequest = httpTestingController.expectOne('/api/transactions/tx-original-1/reverse');
    expect(pendingRequest.request.method).toBe('POST');
    expect(pendingRequest.request.headers.get('Idempotency-Key')).toBe('idem-rev-key-1');
    expect(pendingRequest.request.body).toEqual({ reason: 'Koreksi salah nominal' });

    pendingRequest.flush(mockEnvelope, { status: 201, statusText: 'Created' });

    expect(receivedReference).toBe('REV-20261213-0001');
    expect(receivedReplayed).toBe(false);
  });

  it('should detect Idempotent-Replay header when backend replays reversal response', () => {
    const mockEnvelope: WebResponse<AdminReversalTransactionResponse> = {
      data: {
        id: 'rev-101',
        referenceNumber: 'REV-20261213-0002',
        type: 'REVERSAL',
        status: 'REVERSED',
        amount: '25000.00',
        fee: '0.00',
        createdAt: '2026-12-13T10:05:00Z',
        reversalOf: 'tx-original-2',
      },
      errors: null,
    };

    let receivedReplayed = false;

    adminReversalApi
      .reverseTransaction('tx-original-2', { reason: 'Duplikat laporan' }, 'idem-rev-key-2')
      .subscribe((result) => {
        receivedReplayed = result.isReplayed;
      });

    const pendingRequest = httpTestingController.expectOne('/api/transactions/tx-original-2/reverse');
    pendingRequest.flush(mockEnvelope, {
      status: 200,
      statusText: 'OK',
      headers: { 'Idempotent-Replay': 'true' },
    });

    expect(receivedReplayed).toBe(true);
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { TransactionApi } from './transaction.api';
import { TransactionSubmissionResult } from './transaction.models';

describe('TransactionApi', () => {
  let transactionApi: TransactionApi;
  let httpController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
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
      ],
    });

    transactionApi = TestBed.inject(TransactionApi);
    httpController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpController.verify();
  });

  it('should send POST /api/transactions/topup with Idempotency-Key header and detect replay', () => {
    let receivedResult: TransactionSubmissionResult | undefined;
    transactionApi
      .topUp({ amount: 100000, description: 'Gaji' }, 'idem-key-12345678')
      .subscribe((result) => {
        receivedResult = result;
      });

    const testRequest = httpController.expectOne('/api/transactions/topup');
    expect(testRequest.request.method).toBe('POST');
    expect(testRequest.request.headers.get('Idempotency-Key')).toBe('idem-key-12345678');
    expect(testRequest.request.body).toEqual({ amount: 100000, description: 'Gaji' });

    testRequest.flush(
      {
        data: {
          id: 'tx-1',
          referenceNumber: 'TOPUP-20261213-001',
          type: 'TOPUP',
          status: 'SUCCESS',
          amount: 100000,
          fee: 0,
          createdAt: '2026-12-13T03:00:00Z',
        },
        errors: null,
      },
      {
        status: 201,
        statusText: 'Created',
        headers: { 'Idempotent-Replay': 'true' },
      },
    );

    expect(receivedResult?.transaction.referenceNumber).toBe('TOPUP-20261213-001');
    expect(receivedResult?.isReplayed).toBe(true);
  });
});

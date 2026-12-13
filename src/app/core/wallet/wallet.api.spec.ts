import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WalletApi } from './wallet.api';
import { WalletResponse } from './wallet.models';

describe('WalletApi', () => {
  let walletApi: WalletApi;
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

    walletApi = TestBed.inject(WalletApi);
    httpController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpController.verify();
  });

  it('should fetch and unwrap WebResponse from GET /api/wallet/me', () => {
    let receivedWallet: WalletResponse | undefined;
    walletApi.getMyWallet().subscribe((wallet) => {
      receivedWallet = wallet;
    });

    const testRequest = httpController.expectOne('/api/wallet/me');
    expect(testRequest.request.method).toBe('GET');
    testRequest.flush({
      data: {
        id: 'wallet-1',
        userId: 'user-1',
        balance: 310000,
        status: 'ACTIVE',
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
      errors: null,
    });

    expect(receivedWallet?.balance).toBe(310000);
    expect(receivedWallet?.status).toBe('ACTIVE');
  });
});

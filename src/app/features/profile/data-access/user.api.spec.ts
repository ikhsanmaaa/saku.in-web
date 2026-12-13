import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { UserApi } from './user.api';
import { UserResponse } from './user.models';

describe('UserApi', () => {
  let userApi: UserApi;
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

    userApi = TestBed.inject(UserApi);
    httpController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpController.verify();
  });

  it('should unwrap WebResponse when fetching current user profile', () => {
    let receivedUser: UserResponse | undefined;
    userApi.getCurrentUser().subscribe((user) => {
      receivedUser = user;
    });

    const testRequest = httpController.expectOne('/api/users/me');
    expect(testRequest.request.method).toBe('GET');
    testRequest.flush({
      data: {
        id: 'user-1',
        username: 'alice',
        email: 'alice@saku.in',
        phoneNumber: '+628110000001',
        role: 'USER',
      },
      errors: null,
    });

    expect(receivedUser?.username).toBe('alice');
  });

  it('should send PUT /api/users/me and unwrap updated profile', () => {
    let updatedUser: UserResponse | undefined;
    userApi
      .updateCurrentUser({
        username: 'alice_new',
        name: 'Alice Pratiwi',
        email: 'alice@saku.in',
        phoneNumber: '+628110000001',
      })
      .subscribe((user) => {
        updatedUser = user;
      });

    const testRequest = httpController.expectOne('/api/users/me');
    expect(testRequest.request.method).toBe('PUT');
    expect(testRequest.request.body).toEqual({
      username: 'alice_new',
      name: 'Alice Pratiwi',
      email: 'alice@saku.in',
      phoneNumber: '+628110000001',
    });

    testRequest.flush({
      data: {
        id: 'user-1',
        username: 'alice_new',
        email: 'alice@saku.in',
        phoneNumber: '+628110000001',
        role: 'USER',
      },
      errors: null,
    });

    expect(updatedUser?.username).toBe('alice_new');
  });
});

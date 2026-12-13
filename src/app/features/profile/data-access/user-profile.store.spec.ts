import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { ApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { UserApi } from './user.api';
import { UserProfileStore } from './user-profile.store';

describe('UserProfileStore', () => {
  let getCurrentUserSpy: ReturnType<typeof vi.fn>;
  let updateCurrentUserSpy: ReturnType<typeof vi.fn>;
  let setUserSpy: ReturnType<typeof vi.fn>;
  let toastSuccessSpy: ReturnType<typeof vi.fn>;
  let store: UserProfileStore;

  beforeEach(() => {
    getCurrentUserSpy = vi.fn();
    updateCurrentUserSpy = vi.fn();
    setUserSpy = vi.fn();
    toastSuccessSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: UserApi,
          useValue: {
            getCurrentUser: getCurrentUserSpy,
            updateCurrentUser: updateCurrentUserSpy,
          },
        },
        {
          provide: AuthStore,
          useValue: {
            setUser: setUserSpy,
          },
        },
        {
          provide: ToastService,
          useValue: {
            success: toastSuccessSpy,
          },
        },
      ],
    });

    store = TestBed.inject(UserProfileStore);
  });

  it('should load profile and sync AuthStore when loadProfile succeeds', () => {
    const sampleUser = {
      id: 'user-1',
      username: 'alice',
      email: 'alice@saku.in',
      phoneNumber: '+628110000001',
      role: 'USER' as const,
    };
    getCurrentUserSpy.mockReturnValue(of(sampleUser));

    store.loadProfile();

    expect(store.profile()).toEqual(sampleUser);
    expect(store.isLoading()).toBe(false);
    expect(setUserSpy).toHaveBeenCalledWith(sampleUser);
  });

  it('should store saveError and fieldErrors when updateProfile fails with 409', () => {
    updateCurrentUserSpy.mockReturnValue(
      throwError(
        () =>
          new ApiError({
            status: 409,
            message: 'username already exists!',
            fieldErrors: { username: 'username already exists!' },
          }),
      ),
    );

    store
      .updateProfile({
        username: 'budi_s',
        name: 'Alice Pratiwi',
        email: 'alice@saku.in',
      })
      .subscribe({
        error: () => {
          // Expected error path
        },
      });

    expect(store.saveError()).toBe('username already exists!');
    expect(store.fieldErrors()['username']).toBe('username already exists!');
    expect(store.isSaving()).toBe(false);
  });
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiError } from '@/core/http/api-error.model';
import { UserResponse } from '../data-access/user.models';
import { UserProfileStore } from '../data-access/user-profile.store';
import { ProfilePage } from './profile.page';

describe('ProfilePage', () => {
  let profileSignal: ReturnType<typeof signal<UserResponse | null>>;
  let isLoadingSignal: ReturnType<typeof signal<boolean>>;
  let isSavingSignal: ReturnType<typeof signal<boolean>>;
  let loadErrorSignal: ReturnType<typeof signal<string | null>>;
  let saveErrorSignal: ReturnType<typeof signal<string | null>>;
  let fieldErrorsSignal: ReturnType<typeof signal<Record<string, string>>>;
  let loadProfileSpy: ReturnType<typeof vi.fn>;
  let updateProfileSpy: ReturnType<typeof vi.fn>;
  let clearSaveErrorsSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    profileSignal = signal<UserResponse | null>({
      id: 'user-1',
      username: 'alice',
      email: 'alice@saku.in',
      phoneNumber: '+628110000001',
      role: 'USER',
    });
    isLoadingSignal = signal<boolean>(false);
    isSavingSignal = signal<boolean>(false);
    loadErrorSignal = signal<string | null>(null);
    saveErrorSignal = signal<string | null>(null);
    fieldErrorsSignal = signal<Record<string, string>>({});
    loadProfileSpy = vi.fn();
    updateProfileSpy = vi.fn();
    clearSaveErrorsSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]),
        {
          provide: UserProfileStore,
          useValue: {
            profile: profileSignal.asReadonly(),
            isLoading: isLoadingSignal.asReadonly(),
            isSaving: isSavingSignal.asReadonly(),
            loadError: loadErrorSignal.asReadonly(),
            saveError: saveErrorSignal.asReadonly(),
            fieldErrors: fieldErrorsSignal.asReadonly(),
            loadProfile: loadProfileSpy,
            updateProfile: updateProfileSpy,
            clearSaveErrors: clearSaveErrorsSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('should load profile and reflect live form input on IdPassCard', async () => {
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const nameInput = compiledElement.querySelector('#profile-name') as HTMLInputElement;
    nameInput.value = 'Alice Pratiwi';
    nameInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(loadProfileSpy).toHaveBeenCalled();
    expect(
      compiledElement.querySelector('[data-testid="id-pass-name"]')?.textContent?.trim(),
    ).toBe('Alice Pratiwi');
    expect(
      compiledElement.querySelector('[data-testid="id-pass-username"]')?.textContent?.trim(),
    ).toBe('@alice');
  });

  it('should submit updated profile and preserve inputs when 409 error occurs', async () => {
    updateProfileSpy.mockReturnValue(
      throwError(() => new ApiError({ status: 409, message: 'username already exists!' })),
    );

    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const usernameInput = compiledElement.querySelector('#profile-username') as HTMLInputElement;
    const nameInput = compiledElement.querySelector('#profile-name') as HTMLInputElement;

    usernameInput.value = 'budi_s';
    usernameInput.dispatchEvent(new Event('input'));
    nameInput.value = 'Alice Pratiwi';
    nameInput.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    saveErrorSignal.set('username already exists!');
    await fixture.whenStable();

    expect(updateProfileSpy).toHaveBeenCalledWith({
      username: 'budi_s',
      name: 'Alice Pratiwi',
      email: 'alice@saku.in',
      phoneNumber: '+628110000001',
    });
    expect(usernameInput.value).toBe('budi_s');
    expect(compiledElement.querySelector('[data-testid="profile-error-alert"]')?.textContent).toContain(
      'username already exists!',
    );
  });

  it('should call updateProfile when valid form is submitted', async () => {
    updateProfileSpy.mockReturnValue(of(profileSignal()));

    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const nameInput = compiledElement.querySelector('#profile-name') as HTMLInputElement;
    nameInput.value = 'Alice Pratiwi';
    nameInput.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(updateProfileSpy).toHaveBeenCalled();
  });
});

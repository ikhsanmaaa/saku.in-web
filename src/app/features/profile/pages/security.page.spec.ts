import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthApi } from '@/core/auth/auth.api';
import { AuthStore } from '@/core/auth/auth.store';
import { ApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { SecurityPage } from './security.page';

describe('SecurityPage', () => {
  let changePasswordSpy: ReturnType<typeof vi.fn>;
  let logoutSpy: ReturnType<typeof vi.fn>;
  let clearSessionSpy: ReturnType<typeof vi.fn>;
  let toastSuccessSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    changePasswordSpy = vi.fn();
    logoutSpy = vi.fn().mockReturnValue(of(undefined));
    clearSessionSpy = vi.fn();
    toastSuccessSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [SecurityPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthApi,
          useValue: {
            changePassword: changePasswordSpy,
          },
        },
        {
          provide: AuthStore,
          useValue: {
            accessToken: signal<string | null>(null).asReadonly(),
            logout: logoutSpy,
            clearSession: clearSessionSpy,
          },
        },
        {
          provide: ToastService,
          useValue: {
            success: toastSuccessSpy,
          },
        },
      ],
    }).compileComponents();
  });

  it('should call AuthApi.changePassword, clear session, and redirect to login when form is valid', async () => {
    changePasswordSpy.mockReturnValue(of(undefined));
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    (compiledElement.querySelector('#old-password') as HTMLInputElement).value = 'Password123';
    compiledElement.querySelector('#old-password')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#new-password') as HTMLInputElement).value = 'NewPass456';
    compiledElement.querySelector('#new-password')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#new-confirm-password') as HTMLInputElement).value =
      'NewPass456';
    compiledElement.querySelector('#new-confirm-password')?.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(changePasswordSpy).toHaveBeenCalledWith({
      oldPassword: 'Password123',
      newPassword: 'NewPass456',
      newConfirmPassword: 'NewPass456',
    });
    expect(toastSuccessSpy).toHaveBeenCalled();
    expect(clearSessionSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'password-changed' },
    });
  });

  it('should display inline error alert when backend rejects old password with 400', async () => {
    changePasswordSpy.mockReturnValue(
      throwError(() => new ApiError({ status: 400, message: 'password is invalid!' })),
    );

    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    (compiledElement.querySelector('#old-password') as HTMLInputElement).value = 'WrongOld1';
    compiledElement.querySelector('#old-password')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#new-password') as HTMLInputElement).value = 'NewPass456';
    compiledElement.querySelector('#new-password')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#new-confirm-password') as HTMLInputElement).value =
      'NewPass456';
    compiledElement.querySelector('#new-confirm-password')?.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const alertElement = compiledElement.querySelector('[data-testid="security-error-alert"]');
    expect(alertElement).not.toBeNull();
    expect(alertElement?.textContent).toContain('password is invalid!');
  });

  it('should open confirmation dialog and revoke session when confirmed', async () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(SecurityPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const logoutButton = compiledElement.querySelector(
      '[data-testid="security-logout-button"]',
    ) as HTMLButtonElement;

    logoutButton.click();
    await fixture.whenStable();

    expect(logoutSpy).not.toHaveBeenCalled();
    const dialogButtons = Array.from(
      compiledElement.querySelectorAll('app-confirm-dialog button') as NodeListOf<HTMLButtonElement>,
    );
    const confirmButton = dialogButtons.find((button) => button.textContent?.includes('Ya, Keluar'));
    expect(confirmButton).toBeDefined();

    confirmButton?.click();
    await fixture.whenStable();

    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'logged-out' },
    });
  });
});

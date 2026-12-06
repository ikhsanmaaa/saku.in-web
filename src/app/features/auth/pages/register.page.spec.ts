import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthApi } from '@/core/auth/auth.api';
import { ApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { RegisterPage } from './register.page';

describe('RegisterPage', () => {
  let registerSpy: ReturnType<typeof vi.fn>;
  let toastSuccessSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    registerSpy = vi.fn();
    toastSuccessSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthApi,
          useValue: {
            register: registerSpy,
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

  it('should update live card preview and password checklist when user types', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const usernameInput = compiledElement.querySelector('#register-username') as HTMLInputElement;
    const nameInput = compiledElement.querySelector('#register-name') as HTMLInputElement;
    const passwordInput = compiledElement.querySelector('#register-password') as HTMLInputElement;

    usernameInput.value = 'dika_p';
    usernameInput.dispatchEvent(new Event('input'));
    nameInput.value = 'Dika Pratama';
    nameInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'Secret12';
    passwordInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(
      compiledElement.querySelector('[data-testid="card-preview-name"]')?.textContent?.trim(),
    ).toBe('Dika Pratama');
    expect(
      compiledElement.querySelector('[data-testid="card-preview-username"]')?.textContent?.trim(),
    ).toBe('@dika_p');
    expect(
      (compiledElement.querySelector('[data-testid="rule-min-length"]') as HTMLElement).style.color,
    ).toBe('var(--credit)');
    expect(
      (compiledElement.querySelector('[data-testid="rule-uppercase"]') as HTMLElement).style.color,
    ).toBe('var(--credit)');
    expect(
      (compiledElement.querySelector('[data-testid="rule-digit"]') as HTMLElement).style.color,
    ).toBe('var(--credit)');
  });

  it('should submit registration and navigate to login with registered query param when form is valid', async () => {
    registerSpy.mockReturnValue(
      of({
        id: 'user-99',
        username: 'dika_p',
        email: 'dika@saku.in',
        phoneNumber: '+628123456789',
        role: 'USER',
      }),
    );

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(RegisterPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    (compiledElement.querySelector('#register-username') as HTMLInputElement).value = 'dika_p';
    compiledElement.querySelector('#register-username')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-name') as HTMLInputElement).value = 'Dika Pratama';
    compiledElement.querySelector('#register-name')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-email') as HTMLInputElement).value = 'dika@saku.in';
    compiledElement.querySelector('#register-email')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-phone') as HTMLInputElement).value = '+628123456789';
    compiledElement.querySelector('#register-phone')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-password') as HTMLInputElement).value = 'Password123';
    compiledElement.querySelector('#register-password')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-confirm-password') as HTMLInputElement).value =
      'Password123';
    compiledElement.querySelector('#register-confirm-password')?.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(registerSpy).toHaveBeenCalledWith({
      username: 'dika_p',
      name: 'Dika Pratama',
      email: 'dika@saku.in',
      phoneNumber: '+628123456789',
      password: 'Password123',
    });
    expect(toastSuccessSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { registered: 'dika_p' },
    });
  });

  it('should display 409 conflict error without clearing form inputs when username already exists', async () => {
    registerSpy.mockReturnValue(
      throwError(
        () =>
          new ApiError({
            status: 409,
            message: 'username already exists!',
            fieldErrors: { username: 'username already exists!' },
          }),
      ),
    );

    const fixture = TestBed.createComponent(RegisterPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const usernameInput = compiledElement.querySelector('#register-username') as HTMLInputElement;
    usernameInput.value = 'alice';
    usernameInput.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-name') as HTMLInputElement).value = 'Alice Pratiwi';
    compiledElement.querySelector('#register-name')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-email') as HTMLInputElement).value = 'alice@saku.in';
    compiledElement.querySelector('#register-email')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-password') as HTMLInputElement).value = 'Password123';
    compiledElement.querySelector('#register-password')?.dispatchEvent(new Event('input'));
    (compiledElement.querySelector('#register-confirm-password') as HTMLInputElement).value =
      'Password123';
    compiledElement.querySelector('#register-confirm-password')?.dispatchEvent(new Event('input'));

    compiledElement.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const alertElement = compiledElement.querySelector('[data-testid="register-error-alert"]');
    expect(alertElement).not.toBeNull();
    expect(alertElement?.textContent).toContain('username already exists!');
    expect(usernameInput.value).toBe('alice');
  });
});

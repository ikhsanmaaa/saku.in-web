import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { ApiError } from '@/core/http/api-error.model';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let loginSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    loginSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: {
            login: loginSpy,
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('should toggle password visibility and exclude mock-only controls when rendered', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const passwordInput = compiledElement.querySelector('#password') as HTMLInputElement;
    const toggleButton = compiledElement.querySelector(
      '[data-testid="toggle-password-button"]',
    ) as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    expect(compiledElement.querySelector('#btn-sim-429')).toBeNull();
    expect(compiledElement.querySelector('#prev-bal')).toBeNull();

    toggleButton.click();
    await fixture.whenStable();
    expect(passwordInput.type).toBe('text');
  });

  it('should call AuthStore.login and navigate to dashboard when credentials are valid', async () => {
    loginSpy.mockReturnValue(
      of({
        id: 'user-1',
        username: 'alice',
        email: 'alice@saku.in',
        phoneNumber: '+628110000001',
        role: 'USER',
      }),
    );

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const usernameInput = compiledElement.querySelector('#username') as HTMLInputElement;
    const passwordInput = compiledElement.querySelector('#password') as HTMLInputElement;
    const formElement = compiledElement.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'alice';
    usernameInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'Password123';
    passwordInput.dispatchEvent(new Event('input'));
    formElement.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(loginSpy).toHaveBeenCalledWith({ username: 'alice', password: 'Password123' });
    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should show inline error alert when login fails with 401 ApiError', async () => {
    loginSpy.mockReturnValue(
      throwError(() => new ApiError({ status: 401, message: 'username or password is invalid' })),
    );

    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();

    const compiledElement = fixture.nativeElement as HTMLElement;
    const usernameInput = compiledElement.querySelector('#username') as HTMLInputElement;
    const passwordInput = compiledElement.querySelector('#password') as HTMLInputElement;
    const formElement = compiledElement.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'alice';
    usernameInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'WrongPass1';
    passwordInput.dispatchEvent(new Event('input'));
    formElement.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const alertElement = compiledElement.querySelector('[data-testid="login-error-alert"]');
    expect(alertElement).not.toBeNull();
    expect(alertElement?.textContent).toContain('username or password is invalid');
  });
});

import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowUpRight,
  LucideClock,
  LucideEye,
  LucideEyeOff,
  LucideShieldCheck,
} from '@lucide/angular';
import { finalize } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ZardAlertComponent,
    ZardButtonComponent,
    ZardInputComponent,
    LucideArrowUpRight,
    LucideClock,
    LucideEye,
    LucideEyeOff,
    LucideShieldCheck,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isPasswordVisible = signal<boolean>(false);
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly retryAfterRemaining = signal<number>(0);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly noticeMessage = signal<string | null>(null);
  private retryCountdownTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly loginForm = this.formBuilder.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  constructor() {
    const queryParamMap = this.activatedRoute.snapshot.queryParamMap;
    const reasonParam = queryParamMap.get('reason');
    const registeredUsername = queryParamMap.get('registered');

    if (registeredUsername) {
      this.loginForm.controls.username.setValue(registeredUsername);
      this.noticeMessage.set(`Saku @${registeredUsername} siap dipakai. Silakan masuk.`);
    } else if (reasonParam === 'logged-out') {
      this.noticeMessage.set('Sesi Anda telah ditutup dengan aman.');
    } else if (reasonParam === 'session-expired') {
      this.noticeMessage.set('Sesi Anda telah berakhir. Silakan masuk kembali.');
    }

    this.destroyRef.onDestroy(() => this.clearRetryCountdown());
  }

  protected togglePasswordVisibility(): void {
    this.isPasswordVisible.update((currentlyVisible) => !currentlyVisible);
  }

  protected hasControlError(controlName: 'username' | 'password'): boolean {
    const control = this.loginForm.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  protected handleSubmit(): void {
    this.errorMessage.set(null);

    if (this.loginForm.invalid || this.retryAfterRemaining() > 0) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const rawValues = this.loginForm.getRawValue();
    this.isSubmitting.set(true);

    this.authStore
      .login({
        username: rawValues.username.trim(),
        password: rawValues.password,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/dashboard']);
        },
        error: (thrownError: unknown) => {
          if (isApiError(thrownError)) {
            if (thrownError.status === 429) {
              const waitSeconds = thrownError.retryAfterSeconds ?? 60;
              this.startRetryCountdown(waitSeconds);
              this.errorMessage.set(
                `Terlalu banyak percobaan masuk. Coba lagi dalam ${waitSeconds} detik.`,
              );
              return;
            }
            this.errorMessage.set(thrownError.message);
            return;
          }
          this.errorMessage.set('Username atau kata sandi tidak valid.');
        },
      });
  }

  private startRetryCountdown(seconds: number): void {
    this.clearRetryCountdown();
    this.retryAfterRemaining.set(seconds);
    this.retryCountdownTimer = setInterval(() => {
      const nextRemaining = this.retryAfterRemaining() - 1;
      if (nextRemaining <= 0) {
        this.clearRetryCountdown();
        this.retryAfterRemaining.set(0);
        return;
      }
      this.retryAfterRemaining.set(nextRemaining);
    }, 1000);
  }

  private clearRetryCountdown(): void {
    if (this.retryCountdownTimer !== null) {
      clearInterval(this.retryCountdownTimer);
      this.retryCountdownTimer = null;
    }
  }
}

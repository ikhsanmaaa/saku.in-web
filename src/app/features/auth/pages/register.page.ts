import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideCircle, LucideCircleCheck } from '@lucide/angular';
import { finalize, startWith } from 'rxjs';
import { AuthApi } from '@/core/auth/auth.api';
import { isApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { evaluatePasswordRules, passwordValidator } from '@/shared/validators/password.validator';
import { SakuCardPreviewComponent } from '../components/saku-card-preview.component';

type RegisterFieldName = 'username' | 'name' | 'email' | 'phoneNumber' | 'password';

@Component({
  selector: 'app-register-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ZardAlertComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    SakuCardPreviewComponent,
    LucideCircle,
    LucideCircleCheck,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.page.html',
})
export class RegisterPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authApi = inject(AuthApi);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly retryAfterRemaining = signal<number>(0);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly serverFieldErrors = signal<Record<string, string>>({});
  private retryCountdownTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.clearRetryCountdown());
  }

  protected readonly registerForm = this.formBuilder.group({
    username: ['', [Validators.required]],
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
    password: ['', [Validators.required, passwordValidator()]],
    confirmPassword: ['', [Validators.required]],
  });

  protected readonly previewName = toSignal(
    this.registerForm.controls.name.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly previewUsername = toSignal(
    this.registerForm.controls.username.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  private readonly passwordValue = toSignal(
    this.registerForm.controls.password.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly passwordChecklist = computed(() =>
    evaluatePasswordRules(this.passwordValue()),
  );

  protected hasPasswordMismatch(): boolean {
    const confirmControl = this.registerForm.controls.confirmPassword;
    const isInteracted = confirmControl.dirty || confirmControl.touched;
    if (!isInteracted) {
      return false;
    }
    return this.registerForm.controls.password.value !== confirmControl.value;
  }

  protected fieldErrorFor(fieldName: RegisterFieldName): string | null {
    const serverMessage = this.serverFieldErrors()[fieldName];
    if (serverMessage) {
      return serverMessage;
    }

    const control = this.registerForm.controls[fieldName];
    if (!control.invalid || (!control.dirty && !control.touched)) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Wajib diisi.';
    }
    if (control.hasError('email')) {
      return 'Format email tidak valid.';
    }
    if (control.hasError('passwordPolicy')) {
      return 'Minimal 8 karakter, 1 huruf besar, dan 1 angka.';
    }
    return 'Input tidak valid.';
  }

  protected handleSubmit(): void {
    this.errorMessage.set(null);
    this.serverFieldErrors.set({});

    const rawValues = this.registerForm.getRawValue();
    const isPasswordMatched = rawValues.password === rawValues.confirmPassword;

    if (this.registerForm.invalid || !isPasswordMatched || this.retryAfterRemaining() > 0) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const trimmedPhoneNumber = rawValues.phoneNumber.trim();
    this.isSubmitting.set(true);

    this.authApi
      .register({
        username: rawValues.username.trim(),
        name: rawValues.name.trim(),
        email: rawValues.email.trim(),
        phoneNumber: trimmedPhoneNumber.length > 0 ? trimmedPhoneNumber : undefined,
        password: rawValues.password,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (createdUser) => {
          this.toastService.success(
            'Saku berhasil dibuat',
            `Akun @${createdUser.username} siap digunakan.`,
          );
          void this.router.navigate(['/login'], {
            queryParams: { registered: createdUser.username },
          });
        },
        error: (thrownError: unknown) => {
          if (isApiError(thrownError)) {
            if (thrownError.status === 429) {
              const waitSeconds = thrownError.retryAfterSeconds ?? 60;
              this.startRetryCountdown(waitSeconds);
              this.errorMessage.set(
                `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${waitSeconds} detik.`,
              );
              return;
            }
            this.errorMessage.set(thrownError.message);
            if (thrownError.fieldErrors) {
              this.serverFieldErrors.set(thrownError.fieldErrors);
            }
            return;
          }
          this.errorMessage.set('Pendaftaran gagal. Silakan periksa kembali data Anda.');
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

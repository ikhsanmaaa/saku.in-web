import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideCircle, LucideCircleCheck, LucideLogOut } from '@lucide/angular';
import { finalize, startWith } from 'rxjs';
import { AuthApi } from '@/core/auth/auth.api';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { ConfirmDialogComponent } from '@/shared/ui/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { evaluatePasswordRules, passwordValidator } from '@/shared/validators/password.validator';
import { SessionMeterComponent } from '../components/session-meter.component';

type SecurityFieldName = 'oldPassword' | 'newPassword' | 'newConfirmPassword';

@Component({
  selector: 'app-security-page',
  imports: [
    ReactiveFormsModule,
    ZardAlertComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    ConfirmDialogComponent,
    PageHeaderComponent,
    SessionMeterComponent,
    LucideCircle,
    LucideCircleCheck,
    LucideLogOut,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './security.page.html',
})
export class SecurityPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authApi = inject(AuthApi);
  protected readonly authStore = inject(AuthStore);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isLogoutDialogOpen = signal<boolean>(false);
  protected readonly isLoggingOut = signal<boolean>(false);

  protected readonly passwordForm = this.formBuilder.group({
    oldPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, passwordValidator()]],
    newConfirmPassword: ['', [Validators.required]],
  });

  private readonly newPasswordValue = toSignal(
    this.passwordForm.controls.newPassword.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly passwordChecklist = computed(() =>
    evaluatePasswordRules(this.newPasswordValue()),
  );

  protected hasConfirmMismatch(): boolean {
    const confirmControl = this.passwordForm.controls.newConfirmPassword;
    const isInteracted = confirmControl.dirty || confirmControl.touched;
    if (!isInteracted) {
      return false;
    }
    return this.passwordForm.controls.newPassword.value !== confirmControl.value;
  }

  protected fieldErrorFor(fieldName: SecurityFieldName): string | null {
    const control = this.passwordForm.controls[fieldName];
    if (!control.invalid || (!control.dirty && !control.touched)) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Wajib diisi.';
    }
    if (control.hasError('passwordPolicy')) {
      return 'Minimal 8 karakter, 1 huruf besar, dan 1 angka.';
    }
    return 'Input tidak valid.';
  }

  protected handleSubmit(): void {
    this.errorMessage.set(null);

    const rawValues = this.passwordForm.getRawValue();
    if (this.passwordForm.invalid || rawValues.newPassword !== rawValues.newConfirmPassword) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.authApi
      .changePassword({
        oldPassword: rawValues.oldPassword,
        newPassword: rawValues.newPassword,
        newConfirmPassword: rawValues.newConfirmPassword,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.passwordForm.reset();
          this.toastService.success(
            'Kata sandi diperbarui',
            'Kata sandi berhasil diubah. Silakan masuk kembali.',
          );
          this.authStore.clearSession();
          void this.router.navigate(['/login'], {
            queryParams: { reason: 'password-changed' },
          });
        },
        error: (thrownError: unknown) => {
          if (isApiError(thrownError)) {
            this.errorMessage.set(thrownError.message);
            return;
          }
          this.errorMessage.set('Gagal memperbarui kata sandi. Silakan coba lagi.');
        },
      });
  }

  protected openLogoutDialog(): void {
    this.isLogoutDialogOpen.set(true);
  }

  protected closeLogoutDialog(): void {
    if (!this.isLoggingOut()) {
      this.isLogoutDialogOpen.set(false);
    }
  }

  protected handleLogout(): void {
    if (this.isLoggingOut()) {
      return;
    }
    this.isLoggingOut.set(true);
    this.authStore.logout().subscribe({
      next: () => {
        this.isLoggingOut.set(false);
        this.isLogoutDialogOpen.set(false);
        void this.router.navigate(['/login'], {
          queryParams: { reason: 'logged-out' },
        });
      },
      error: () => {
        this.isLoggingOut.set(false);
        this.isLogoutDialogOpen.set(false);
      },
    });
  }
}

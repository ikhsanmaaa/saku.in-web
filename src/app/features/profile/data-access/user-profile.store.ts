import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { UserApi } from './user.api';
import { UpdateProfileRequest, UserResponse } from './user.models';

@Injectable({ providedIn: 'root' })
export class UserProfileStore {
  private readonly userApi = inject(UserApi);
  private readonly authStore = inject(AuthStore);
  private readonly toastService = inject(ToastService);

  private readonly profileSignal = signal<UserResponse | null>(null);
  private readonly isLoadingSignal = signal<boolean>(false);
  private readonly isSavingSignal = signal<boolean>(false);
  private readonly loadErrorSignal = signal<string | null>(null);
  private readonly saveErrorSignal = signal<string | null>(null);
  private readonly fieldErrorsSignal = signal<Record<string, string>>({});

  readonly profile = this.profileSignal.asReadonly();
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly isSaving = this.isSavingSignal.asReadonly();
  readonly loadError = this.loadErrorSignal.asReadonly();
  readonly saveError = this.saveErrorSignal.asReadonly();
  readonly fieldErrors = this.fieldErrorsSignal.asReadonly();

  constructor() {
    effect(() => {
      if (!this.authStore.isAuthenticated()) {
        this.reset();
      }
    });
  }

  reset(): void {
    this.profileSignal.set(null);
    this.isLoadingSignal.set(false);
    this.isSavingSignal.set(false);
    this.loadErrorSignal.set(null);
    this.saveErrorSignal.set(null);
    this.fieldErrorsSignal.set({});
  }

  loadProfile(): void {
    this.isLoadingSignal.set(true);
    this.loadErrorSignal.set(null);

    this.userApi
      .getCurrentUser()
      .pipe(finalize(() => this.isLoadingSignal.set(false)))
      .subscribe({
        next: (loadedUser) => {
          this.profileSignal.set(loadedUser);
          this.authStore.setUser(loadedUser);
        },
        error: (thrownError: unknown) => {
          const errorMessage = isApiError(thrownError)
            ? thrownError.message
            : 'Gagal memuat profil pengguna.';
          this.loadErrorSignal.set(errorMessage);
        },
      });
  }

  updateProfile(payload: UpdateProfileRequest): Observable<UserResponse> {
    this.isSavingSignal.set(true);
    this.saveErrorSignal.set(null);
    this.fieldErrorsSignal.set({});

    return this.userApi.updateCurrentUser(payload).pipe(
      tap((updatedUser) => {
        this.profileSignal.set(updatedUser);
        this.authStore.setUser(updatedUser);
        this.toastService.success(
          'Profil diperbarui',
          `Identitas @${updatedUser.username} berhasil disimpan.`,
        );
      }),
      catchError((thrownError: unknown) => {
        if (isApiError(thrownError)) {
          this.saveErrorSignal.set(thrownError.message);
          if (thrownError.fieldErrors) {
            this.fieldErrorsSignal.set(thrownError.fieldErrors);
          }
        } else {
          this.saveErrorSignal.set('Gagal menyimpan perubahan profil.');
        }
        return throwError(() => thrownError);
      }),
      finalize(() => this.isSavingSignal.set(false)),
    );
  }

  clearSaveErrors(): void {
    this.saveErrorSignal.set(null);
    this.fieldErrorsSignal.set({});
  }
}

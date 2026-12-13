import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { IdPassCardComponent } from '../components/id-pass-card.component';
import { UserProfileStore } from '../data-access/user-profile.store';

type ProfileFieldName = 'username' | 'name' | 'email' | 'phoneNumber';

@Component({
  selector: 'app-profile-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ZardAlertComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
    IdPassCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly userProfileStore = inject(UserProfileStore);

  protected readonly profileForm = this.formBuilder.group({
    username: ['', [Validators.required, Validators.minLength(5)]],
    name: ['', [Validators.required, Validators.minLength(5)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
  });

  protected readonly liveUsername = toSignal(
    this.profileForm.controls.username.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly liveName = toSignal(
    this.profileForm.controls.name.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly liveEmail = toSignal(
    this.profileForm.controls.email.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly livePhoneNumber = toSignal(
    this.profileForm.controls.phoneNumber.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  constructor() {
    effect(() => {
      const loadedProfile = this.userProfileStore.profile();
      if (!loadedProfile) {
        return;
      }

      this.profileForm.patchValue({
        username: loadedProfile.username,
        email: loadedProfile.email,
        phoneNumber: loadedProfile.phoneNumber ?? '',
      });
    });

    this.userProfileStore.loadProfile();
  }

  protected fieldErrorFor(fieldName: ProfileFieldName): string | null {
    const serverMessage = this.userProfileStore.fieldErrors()[fieldName];
    if (serverMessage) {
      return serverMessage;
    }

    const control = this.profileForm.controls[fieldName];
    if (!control.invalid || (!control.dirty && !control.touched)) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Wajib diisi.';
    }
    if (control.hasError('minlength')) {
      return 'Minimal 5 karakter.';
    }
    if (control.hasError('email')) {
      return 'Format email tidak valid.';
    }
    return 'Input tidak valid.';
  }

  protected resetForm(): void {
    this.userProfileStore.clearSaveErrors();
    const loadedProfile = this.userProfileStore.profile();
    this.profileForm.reset({
      username: loadedProfile?.username ?? '',
      name: '',
      email: loadedProfile?.email ?? '',
      phoneNumber: loadedProfile?.phoneNumber ?? '',
    });
  }

  protected handleSubmit(): void {
    this.userProfileStore.clearSaveErrors();

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const rawValues = this.profileForm.getRawValue();
    const trimmedPhoneNumber = rawValues.phoneNumber.trim();

    this.userProfileStore
      .updateProfile({
        username: rawValues.username.trim(),
        name: rawValues.name.trim(),
        email: rawValues.email.trim(),
        phoneNumber: trimmedPhoneNumber.length > 0 ? trimmedPhoneNumber : undefined,
      })
      .subscribe({
        error: () => {
          // Error signals are managed by UserProfileStore without clearing form values
        },
      });
  }
}

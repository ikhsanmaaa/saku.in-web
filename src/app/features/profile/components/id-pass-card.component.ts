import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ZardAvatarComponent } from '@/shared/components/avatar/avatar.component';
import { ZardBadgeComponent } from '@/shared/components/badge/badge.component';
import { UserRole } from '../data-access/user.models';

@Component({
  selector: 'app-id-pass-card',
  imports: [ZardAvatarComponent, ZardBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wallet-hero-card space-y-6 rounded-xl p-7">
      <div class="relative z-10 flex items-center justify-between gap-2">
        <span
          class="rounded bg-white/15 px-2.5 py-0.5 font-mono text-xs font-bold"
          style="color: var(--accent);"
        >
          SAKU.IN ID PASS
        </span>
        <z-badge
          zType="secondary"
          class="font-mono text-[11px] font-bold"
          style="background-color: var(--accent-soft); color: var(--text-primary);"
        >
          {{ role() }}
        </z-badge>
      </div>

      <div class="relative z-10 flex items-center gap-4">
        <z-avatar
          [zFallback]="avatarInitials()"
          class="font-display h-16 w-16 shrink-0 rounded-xl bg-white/15 text-2xl font-extrabold text-white uppercase"
        />
        <div class="min-w-0">
          <h2
            data-testid="id-pass-name"
            class="font-display truncate text-2xl font-extrabold text-white"
          >
            {{ displayName() }}
          </h2>
          <p
            data-testid="id-pass-username"
            class="truncate font-mono text-sm"
            style="color: var(--accent);"
          >
            {{ displayUsername() }}
          </p>
        </div>
      </div>

      <div
        class="relative z-10 space-y-2 border-t border-white/15 pt-4 font-mono text-xs"
        style="color: var(--text-secondary);"
      >
        <div class="flex justify-between gap-2">
          <span>UUID</span>
          <span class="max-w-[180px] truncate text-white">{{ userId() || '-' }}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span>Email</span>
          <span data-testid="id-pass-email" class="truncate text-white">{{
            displayEmail()
          }}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span>Telepon</span>
          <span data-testid="id-pass-phone" class="text-white">{{ displayPhoneNumber() }}</span>
        </div>
      </div>
    </div>
  `,
})
export class IdPassCardComponent {
  readonly userId = input<string>('');
  readonly role = input<UserRole>('USER');
  readonly fullName = input<string>('');
  readonly username = input<string>('');
  readonly email = input<string>('');
  readonly phoneNumber = input<string>('');

  protected readonly displayName = computed(() => {
    const trimmedName = this.fullName().trim();
    if (trimmedName.length > 0) {
      return trimmedName;
    }
    const trimmedUsername = this.username().trim();
    return trimmedUsername.length > 0 ? trimmedUsername : '-';
  });

  protected readonly displayUsername = computed(() => {
    const trimmedUsername = this.username().trim();
    return trimmedUsername.length > 0 ? `@${trimmedUsername}` : '@-';
  });

  protected readonly displayEmail = computed(() => {
    const trimmedEmail = this.email().trim();
    return trimmedEmail.length > 0 ? trimmedEmail : '-';
  });

  protected readonly displayPhoneNumber = computed(() => {
    const trimmedPhone = this.phoneNumber().trim();
    return trimmedPhone.length > 0 ? trimmedPhone : '-';
  });

  protected readonly avatarInitials = computed(() => {
    const sourceText = this.displayName();
    return sourceText === '-' ? 'SK' : sourceText.slice(0, 2).toUpperCase();
  });
}

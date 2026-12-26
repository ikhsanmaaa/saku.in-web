import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideArrowUpRight,
  LucideBell,
  LucideCirclePlus,
  LucideCircleUser,
  LucideFileSpreadsheet,
  LucideLock,
  LucideLogOut,
  LucideMenu,
  LucidePanelLeftClose,
  LucidePanelLeftOpen,
  LucideRotateCcw,
  LucideScale,
  LucideScrollText,
  LucideSend,
  LucideShieldCheck,
  LucideWallet,
  LucideX,
} from '@lucide/angular';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { NotificationStore } from '@/core/notifications/notification.store';
import { ZardAvatarComponent } from '@/shared/components/avatar/avatar.component';
import { ZardSeparatorComponent } from '@/shared/components/separator/separator.component';
import { ConfirmDialogComponent } from '@/shared/ui/confirm-dialog/confirm-dialog.component';
import { ToastOutletComponent } from '@/shared/ui/toast-outlet/toast-outlet.component';
import { ToastService } from './toast.service';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'sakuin_sidebar_collapsed';

export type NavigationIconName =
  | 'wallet'
  | 'topup'
  | 'transfer'
  | 'withdraw'
  | 'history'
  | 'statement'
  | 'notifications'
  | 'profile'
  | 'security'
  | 'reversal'
  | 'reconciliation'
  | 'audit';

export interface ShellNavigationItem {
  readonly id: string;
  readonly label: string;
  readonly route: string;
  readonly icon: NavigationIconName;
}

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ZardAvatarComponent,
    ZardSeparatorComponent,
    ConfirmDialogComponent,
    ToastOutletComponent,
    LucideWallet,
    LucideCirclePlus,
    LucideSend,
    LucideArrowUpRight,
    LucideScrollText,
    LucideFileSpreadsheet,
    LucideBell,
    LucideCircleUser,
    LucideShieldCheck,
    LucideRotateCcw,
    LucideScale,
    LucideLock,
    LucideLogOut,
    LucideMenu,
    LucideX,
    LucidePanelLeftClose,
    LucidePanelLeftOpen,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  host: {
    '(document:keydown.escape)': 'closeMobileDrawer()',
  },
})
export class ShellComponent {
  protected readonly authStore = inject(AuthStore);
  protected readonly notificationStore = inject(NotificationStore);
  protected readonly toastService = inject(ToastService);
  protected readonly applicationConfig = inject(APP_CONFIG);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      if (this.authStore.isAuthenticated()) {
        this.notificationStore.startPolling();
      }
    });
  }

  protected readonly isSidebarCollapsed = signal<boolean>(this.readStoredCollapsedState());
  protected readonly isMobileDrawerOpen = signal<boolean>(false);
  protected readonly isLogoutDialogOpen = signal<boolean>(false);
  protected readonly isLoggingOut = signal<boolean>(false);

  protected readonly transactionNavigationItems: readonly ShellNavigationItem[] = [
    { id: 'dashboard', label: 'Dompet Utama', route: '/dashboard', icon: 'wallet' },
    { id: 'topup', label: 'Isi Saldo', route: '/transactions/topup', icon: 'topup' },
    { id: 'transfer', label: 'Transfer P2P', route: '/transactions/transfer', icon: 'transfer' },
    { id: 'withdraw', label: 'Tarik Saldo', route: '/transactions/withdraw', icon: 'withdraw' },
    { id: 'history', label: 'Riwayat Mutasi', route: '/transactions', icon: 'history' },
    { id: 'statement', label: 'Rekening Koran', route: '/statement', icon: 'statement' },
    { id: 'notifications', label: 'Notifikasi', route: '/notifications', icon: 'notifications' },
  ];

  protected readonly accountNavigationItems: readonly ShellNavigationItem[] = [
    { id: 'profile', label: 'Profil Saya', route: '/profile', icon: 'profile' },
    { id: 'security', label: 'Keamanan Sesi', route: '/settings/security', icon: 'security' },
  ];

  protected readonly operatorNavigationItems: readonly ShellNavigationItem[] = [
    { id: 'admin-reversal', label: 'Reversal Dana', route: '/admin/reversal', icon: 'reversal' },
    {
      id: 'admin-reconciliation',
      label: 'Rekonsiliasi',
      route: '/admin/reconciliation',
      icon: 'reconciliation',
    },
    { id: 'admin-audit', label: 'Audit Log', route: '/admin/audit', icon: 'audit' },
  ];

  protected readonly displayUsername = computed(() => {
    const currentUser = this.authStore.user();
    return currentUser ? `@${currentUser.username}` : 'Tamu';
  });

  protected readonly displayRole = computed(() => {
    const currentUser = this.authStore.user();
    return currentUser ? currentUser.role : 'GUEST';
  });

  protected readonly userInitials = computed(() => {
    const currentUser = this.authStore.user();
    if (!currentUser || currentUser.username.length === 0) {
      return 'SK';
    }
    return currentUser.username.slice(0, 2).toUpperCase();
  });

  protected toggleSidebarCollapse(): void {
    const nextCollapsedState = !this.isSidebarCollapsed();
    this.isSidebarCollapsed.set(nextCollapsedState);
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(nextCollapsedState));
    } catch {
      // Ignore storage write errors in restricted browsing contexts
    }
  }

  protected toggleMobileDrawer(): void {
    this.isMobileDrawerOpen.update((currentlyOpen) => !currentlyOpen);
  }

  protected closeMobileDrawer(): void {
    if (this.isMobileDrawerOpen()) {
      this.isMobileDrawerOpen.set(false);
    }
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
        void this.router.navigate(['/login']);
      },
      error: () => {
        this.isLoggingOut.set(false);
        this.isLogoutDialogOpen.set(false);
      },
    });
  }

  private readStoredCollapsedState(): boolean {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}

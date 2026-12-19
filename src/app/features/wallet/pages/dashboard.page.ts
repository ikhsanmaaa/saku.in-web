import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowUpRight,
  LucideCirclePlus,
  LucideEye,
  LucideEyeOff,
  LucideFileSpreadsheet,
  LucideRefreshCw,
  LucideSend,
} from '@lucide/angular';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ToastService } from '@/core/layout/toast.service';
import { WalletStore } from '@/core/wallet/wallet.store';
import { RecentActivityStore } from '../data-access/recent-activity.store';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge.component';

type QuickActionIcon = 'topup' | 'transfer' | 'withdraw' | 'statement';

interface DashboardQuickAction {
  readonly id: string;
  readonly label: string;
  readonly subtitle: string;
  readonly route: string;
  readonly icon: QuickActionIcon;
  readonly requiresActiveWallet: boolean;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    RouterLink,
    ZardAlertComponent,
    ZardCardComponent,
    IdrCurrencyPipe,
    JakartaDatePipe,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    LucideCirclePlus,
    LucideSend,
    LucideArrowUpRight,
    LucideFileSpreadsheet,
    LucideEye,
    LucideEyeOff,
    LucideRefreshCw,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  protected readonly walletStore = inject(WalletStore);
  protected readonly recentActivityStore = inject(RecentActivityStore);
  protected readonly applicationConfig = inject(APP_CONFIG);
  private readonly authStore = inject(AuthStore);
  private readonly toastService = inject(ToastService);

  protected readonly isHistoryEnabled = this.applicationConfig.featureFlags.history;

  protected readonly quickActions: readonly DashboardQuickAction[] = [
    {
      id: 'topup',
      label: 'Isi Saldo',
      subtitle: 'Top-Up',
      route: '/transactions/topup',
      icon: 'topup',
      requiresActiveWallet: true,
    },
    {
      id: 'transfer',
      label: 'Kirim P2P',
      subtitle: '@username',
      route: '/transactions/transfer',
      icon: 'transfer',
      requiresActiveWallet: true,
    },
    {
      id: 'withdraw',
      label: 'Tarik Dana',
      subtitle: 'Withdraw',
      route: '/transactions/withdraw',
      icon: 'withdraw',
      requiresActiveWallet: true,
    },
    {
      id: 'statement',
      label: 'Rekening Koran',
      subtitle: '92 Hari',
      route: '/statement',
      icon: 'statement',
      requiresActiveWallet: false,
    },
  ];

  protected readonly ownerUsername = computed(() => {
    const currentUser = this.authStore.user();
    return currentUser ? `@${currentUser.username}` : '-';
  });

  constructor() {
    this.walletStore.loadWallet();
    if (this.isHistoryEnabled) {
      this.recentActivityStore.loadRecent();
    }
  }

  protected notifyBlockedAction(): void {
    this.toastService.error(
      'Dompet BLOCKED',
      'Transaksi uang dinonaktifkan saat dompet sedang diblokir.',
    );
  }
}

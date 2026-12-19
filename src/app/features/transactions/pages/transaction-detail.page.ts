import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge.component';
import { TransactionHistoryStore } from '../data-access/transaction-history.store';

@Component({
  selector: 'app-transaction-detail-page',
  imports: [
    RouterLink,
    ZardCardComponent,
    IdrCurrencyPipe,
    JakartaDatePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transaction-detail.page.html',
})
export class TransactionDetailPage {
  private readonly activatedRoute = inject(ActivatedRoute);
  protected readonly applicationConfig = inject(APP_CONFIG);
  protected readonly historyStore = inject(TransactionHistoryStore);

  protected readonly isHistoryEnabled = this.applicationConfig.featureFlags.history;
  protected readonly transactionId = this.activatedRoute.snapshot.paramMap.get('id') ?? '';

  constructor() {
    if (this.isHistoryEnabled && this.transactionId.length > 0) {
      this.historyStore.loadDetail(this.transactionId);
    }
  }

  protected reloadDetail(): void {
    if (this.transactionId.length > 0) {
      this.historyStore.loadDetail(this.transactionId);
    }
  }
}

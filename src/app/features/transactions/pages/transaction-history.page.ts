import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge.component';
import {
  TransactionHistoryFilterStatus,
  TransactionHistoryFilterType,
} from '../data-access/transaction-history.models';
import { TransactionHistoryStore } from '../data-access/transaction-history.store';
import { TransactionResponse } from '../data-access/transaction.models';

interface FilterOption<TValue extends string> {
  readonly value: TValue;
  readonly label: string;
}

@Component({
  selector: 'app-transaction-history-page',
  imports: [
    RouterLink,
    ZardButtonComponent,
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
  templateUrl: './transaction-history.page.html',
})
export class TransactionHistoryPage {
  protected readonly applicationConfig = inject(APP_CONFIG);
  protected readonly historyStore = inject(TransactionHistoryStore);

  protected readonly isHistoryEnabled = this.applicationConfig.featureFlags.history;

  protected readonly typeOptions: readonly FilterOption<TransactionHistoryFilterType>[] = [
    { value: 'ALL', label: 'Semua Jenis' },
    { value: 'TOPUP', label: 'Top-Up' },
    { value: 'TRANSFER', label: 'Transfer' },
    { value: 'WITHDRAW', label: 'Withdraw' },
    { value: 'PAYMENT', label: 'Payment' },
  ];

  protected readonly statusOptions: readonly FilterOption<TransactionHistoryFilterStatus>[] = [
    { value: 'ALL', label: 'Semua Status' },
    { value: 'SUCCESS', label: 'Berhasil' },
    { value: 'PENDING', label: 'Tertunda' },
    { value: 'FAILED', label: 'Gagal' },
    { value: 'CANCELLED', label: 'Dibatalkan' },
    { value: 'REVERSED', label: 'Direversal' },
  ];

  constructor() {
    if (this.isHistoryEnabled) {
      this.historyStore.loadInitial();
    }
  }

  protected isCreditTransaction(transaction: TransactionResponse): boolean {
    if (transaction.direction === 'CREDIT') {
      return true;
    }
    if (transaction.direction === 'DEBIT') {
      return false;
    }
    return transaction.type === 'TOPUP';
  }

  protected hasFee(feeValue: string | number): boolean {
    return Number(feeValue) > 0;
  }
}

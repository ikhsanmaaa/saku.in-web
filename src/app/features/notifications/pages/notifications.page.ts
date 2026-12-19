import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { NotificationStore } from '../data-access/notification.store';

@Component({
  selector: 'app-notifications-page',
  imports: [
    ZardButtonComponent,
    ZardCardComponent,
    JakartaDatePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notifications.page.html',
})
export class NotificationsPage {
  protected readonly applicationConfig = inject(APP_CONFIG);
  protected readonly notificationStore = inject(NotificationStore);

  protected readonly isNotificationsEnabled = this.applicationConfig.featureFlags.notifications;

  constructor() {
    if (this.isNotificationsEnabled) {
      this.notificationStore.loadNotifications();
    }
  }
}

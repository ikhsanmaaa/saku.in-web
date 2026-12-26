import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { isApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { NotificationApi } from './notification.api';
import { NotificationItem } from './notification.models';

const BASE_POLL_INTERVAL_MS = 30_000;
const MAX_POLL_INTERVAL_MS = 120_000;
const MAX_JITTER_MS = 5_000;

@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly notificationApi = inject(NotificationApi);
  private readonly authStore = inject(AuthStore);
  private readonly applicationConfig = inject(APP_CONFIG);
  private readonly toastService = inject(ToastService);
  private readonly documentRef = inject(DOCUMENT);

  private readonly notificationsSignal = signal<readonly NotificationItem[]>([]);
  private readonly isLoadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly markingIdsSignal = signal<ReadonlySet<string>>(new Set());

  private readonly seenNotificationIds = new Set<string>();
  private hasCompletedInitialLoad = false;
  private isRequestInFlight = false;
  private pendingRefresh = false;
  private isPollingActive = false;
  private currentBackoffMs = BASE_POLL_INTERVAL_MS;
  private pollTimerId: ReturnType<typeof setTimeout> | null = null;
  private visibilityListener: (() => void) | null = null;

  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = computed(
    () =>
      this.notificationsSignal().filter((notificationItem) => notificationItem.readAt === null)
        .length,
  );
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  constructor() {
    effect(() => {
      if (!this.authStore.isAuthenticated()) {
        this.reset();
      }
    });
  }

  loadNotifications(showLoadingIndicator = true): void {
    if (this.isRequestInFlight) {
      this.pendingRefresh = true;
      return;
    }

    this.isRequestInFlight = true;
    if (showLoadingIndicator) {
      this.isLoadingSignal.set(true);
    }
    this.errorSignal.set(null);

    this.notificationApi
      .list(!showLoadingIndicator)
      .pipe(
        finalize(() => {
          this.isRequestInFlight = false;
          this.isLoadingSignal.set(false);
          if (this.pendingRefresh && this.authStore.isAuthenticated()) {
            this.pendingRefresh = false;
            this.loadNotifications(false);
          }
        }),
      )
      .subscribe({
        next: (incomingNotifications) => {
          this.currentBackoffMs = BASE_POLL_INTERVAL_MS;
          this.handleIncomingNotifications(incomingNotifications);
          if (this.isPollingActive) {
            this.scheduleNextPoll();
          }
        },
        error: (thrownError: unknown) => {
          if (isApiError(thrownError) && thrownError.status === 401) {
            this.stopPolling();
            return;
          }

          this.errorSignal.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal memuat notifikasi.',
          );
          if (this.isPollingActive) {
            this.currentBackoffMs = Math.min(this.currentBackoffMs * 2, MAX_POLL_INTERVAL_MS);
            this.scheduleNextPoll();
          }
        },
      });
  }

  markAsRead(notificationId: string): void {
    const activeMarkingIds = this.markingIdsSignal();
    if (activeMarkingIds.has(notificationId)) {
      return;
    }

    const updatedMarkingIds = new Set(activeMarkingIds);
    updatedMarkingIds.add(notificationId);
    this.markingIdsSignal.set(updatedMarkingIds);

    this.notificationApi
      .markAsRead(notificationId)
      .pipe(
        finalize(() => {
          const remainingIds = new Set(this.markingIdsSignal());
          remainingIds.delete(notificationId);
          this.markingIdsSignal.set(remainingIds);
        }),
      )
      .subscribe({
        next: () => {
          const readTimestamp = new Date().toISOString();
          this.notificationsSignal.update((currentList) =>
            currentList.map((notificationItem) =>
              notificationItem.id === notificationId
                ? { ...notificationItem, readAt: readTimestamp }
                : notificationItem,
            ),
          );
        },
        error: (thrownError: unknown) => {
          this.errorSignal.set(
            isApiError(thrownError)
              ? thrownError.message
              : 'Gagal menandai notifikasi sebagai dibaca.',
          );
        },
      });
  }

  isMarkingAsRead(notificationId: string): boolean {
    return this.markingIdsSignal().has(notificationId);
  }

  startPolling(): void {
    if (
      this.isPollingActive ||
      !this.applicationConfig.featureFlags.notifications ||
      !this.authStore.isAuthenticated()
    ) {
      return;
    }

    this.isPollingActive = true;
    this.currentBackoffMs = BASE_POLL_INTERVAL_MS;
    this.visibilityListener = () => {
      if (this.documentRef.visibilityState === 'visible' && this.isPollingActive) {
        this.clearPollTimer();
        this.loadNotifications(false);
      } else {
        this.clearPollTimer();
      }
    };
    this.documentRef.addEventListener('visibilitychange', this.visibilityListener);

    if (this.documentRef.visibilityState === 'visible') {
      this.loadNotifications(false);
    }
  }

  stopPolling(): void {
    this.isPollingActive = false;
    this.clearPollTimer();
    if (this.visibilityListener) {
      this.documentRef.removeEventListener('visibilitychange', this.visibilityListener);
      this.visibilityListener = null;
    }
  }

  reset(): void {
    this.stopPolling();
    this.pendingRefresh = false;
    this.notificationsSignal.set([]);
    this.errorSignal.set(null);
    this.seenNotificationIds.clear();
    this.hasCompletedInitialLoad = false;
  }

  private handleIncomingNotifications(incomingNotifications: readonly NotificationItem[]): void {
    if (!this.hasCompletedInitialLoad) {
      for (const notificationItem of incomingNotifications) {
        this.seenNotificationIds.add(notificationItem.id);
      }
      this.hasCompletedInitialLoad = true;
    } else {
      for (const notificationItem of incomingNotifications) {
        if (!this.seenNotificationIds.has(notificationItem.id)) {
          this.seenNotificationIds.add(notificationItem.id);
          if (notificationItem.readAt === null) {
            this.toastService.info('Notifikasi baru', notificationItem.message);
          }
        }
      }
    }

    this.notificationsSignal.set(incomingNotifications);
  }

  private scheduleNextPoll(): void {
    this.clearPollTimer();
    if (
      !this.isPollingActive ||
      !this.authStore.isAuthenticated() ||
      this.documentRef.visibilityState !== 'visible'
    ) {
      return;
    }

    const jitterMs = Math.floor(Math.random() * MAX_JITTER_MS);
    this.pollTimerId = setTimeout(() => {
      if (this.isPollingActive && this.authStore.isAuthenticated()) {
        this.loadNotifications(false);
      }
    }, this.currentBackoffMs + jitterMs);
  }

  private clearPollTimer(): void {
    if (this.pollTimerId !== null) {
      clearTimeout(this.pollTimerId);
      this.pollTimerId = null;
    }
  }
}

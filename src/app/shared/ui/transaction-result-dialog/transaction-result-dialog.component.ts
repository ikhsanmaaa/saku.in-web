import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { LucideCheckCircle2, LucideX, LucideXCircle } from '@lucide/angular';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ConfirmDialogRow } from '@/shared/ui/confirm-dialog/confirm-dialog.component';

export type TransactionResultVariant = 'success' | 'error';

@Component({
  selector: 'app-transaction-result-dialog',
  imports: [LucideCheckCircle2, LucideXCircle, LucideX, ZardButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'handleKeydown($event)',
  },
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <button
          type="button"
          tabindex="-1"
          aria-label="Tutup dialog"
          class="fixed inset-0 bg-black/75 backdrop-blur-xs"
          (click)="closed.emit()"
        ></button>
        <div
          #dialogContainer
          role="dialog"
          aria-modal="true"
          aria-labelledby="sp-result-dialog-title"
          tabindex="-1"
          data-testid="transaction-result-dialog"
          class="animate-enter relative z-10 w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl"
          style="background-color: var(--bg-surface); border-color: var(--border-strong); color: var(--text-primary);"
        >
          <div class="flex justify-end px-4 pt-4">
            <button
              type="button"
              aria-label="Tutup dialog"
              class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2"
              style="color: var(--text-secondary);"
              (click)="closed.emit()"
            >
              <svg lucideX class="h-4 w-4" aria-hidden="true"></svg>
            </button>
          </div>

          <div class="flex flex-col items-center px-6 pb-5 text-center">
            @if (variant() === 'success') {
              <div
                data-testid="result-dialog-success-icon"
                class="mb-4 flex h-16 w-16 items-center justify-center rounded-full border"
                style="
                  background-color: var(--credit-bg);
                  border-color: var(--credit);
                  color: var(--credit);
                "
              >
                <svg lucideCheckCircle2 class="h-9 w-9" aria-hidden="true"></svg>
              </div>
            } @else {
              <div
                data-testid="result-dialog-error-icon"
                class="mb-4 flex h-16 w-16 items-center justify-center rounded-full border"
                style="
                  background-color: var(--debit-bg);
                  border-color: var(--debit);
                  color: var(--debit);
                "
              >
                <svg lucideXCircle class="h-9 w-9" aria-hidden="true"></svg>
              </div>
            }

            <h3 id="sp-result-dialog-title" class="font-display text-xl font-extrabold text-white">
              {{ title() }}
            </h3>
            @if (message()) {
              <p class="mt-1.5 text-xs leading-relaxed" style="color: var(--text-secondary);">
                {{ message() }}
              </p>
            }

            @if (rows().length > 0) {
              <div
                class="mt-5 w-full divide-y rounded-2xl border text-left"
                style="background-color: var(--bg-elevated); border-color: var(--border-hairline);"
              >
                @for (row of rows(); track row.label) {
                  <div
                    class="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    style="border-color: var(--border-hairline);"
                  >
                    <span style="color: var(--text-secondary);">{{ row.label }}</span>
                    <span
                      class="text-right font-bold tabular-nums"
                      [class.font-mono]="row.mono"
                      [class.text-xs]="row.mono"
                      [class.text-base]="row.highlight"
                      [style.color]="row.highlight ? 'var(--accent)' : 'var(--text-primary)'"
                    >
                      {{ row.value }}
                    </span>
                  </div>
                }
              </div>
            }
          </div>

          <div
            class="border-t px-6 py-4"
            style="background-color: var(--bg-elevated); border-color: var(--border-hairline);"
          >
            <button
              z-button
              type="button"
              data-testid="result-dialog-close-button"
              class="min-h-[44px] w-full rounded-xl px-5 py-2.5 text-sm font-bold"
              [style.background-color]="variant() === 'success' ? 'var(--credit)' : 'var(--debit)'"
              style="color: #000000;"
              (click)="closed.emit()"
            >
              {{ primaryLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class TransactionResultDialogComponent {
  private readonly documentReference = inject(DOCUMENT);
  private readonly dialogContainer = viewChild<ElementRef<HTMLElement>>('dialogContainer');

  readonly isOpen = input<boolean>(false);
  readonly variant = input<TransactionResultVariant>('success');
  readonly title = input.required<string>();
  readonly message = input<string | undefined>(undefined);
  readonly rows = input<readonly ConfirmDialogRow[]>([]);
  readonly primaryLabel = input<string>('Selesai');

  readonly closed = output<void>();

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        queueMicrotask(() => {
          this.dialogContainer()?.nativeElement.focus();
        });
      }
    });
  }

  protected handleKeydown(keyboardEvent: KeyboardEvent): void {
    if (!this.isOpen()) {
      return;
    }

    if (keyboardEvent.key === 'Escape') {
      keyboardEvent.preventDefault();
      this.closed.emit();
      return;
    }

    if (keyboardEvent.key === 'Tab') {
      const container = this.dialogContainer()?.nativeElement;
      if (!container) {
        return;
      }
      const focusableElements = Array.from(
        container.querySelectorAll<HTMLElement>('button:not(:disabled)'),
      );
      if (focusableElements.length === 0) {
        return;
      }
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = this.documentReference.activeElement;
      if (keyboardEvent.shiftKey && (activeElement === firstElement || activeElement === container)) {
        keyboardEvent.preventDefault();
        lastElement.focus();
      } else if (!keyboardEvent.shiftKey && activeElement === lastElement) {
        keyboardEvent.preventDefault();
        firstElement.focus();
      }
    }
  }
}

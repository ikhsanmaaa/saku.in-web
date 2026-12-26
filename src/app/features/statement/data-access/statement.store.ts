import { Injectable, effect, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { StatementApi } from './statement.api';
import { StatementResponse } from './statement.models';

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(rawValue: string | number): string {
  const stringValue = String(rawValue);
  const safeValue = CSV_FORMULA_PREFIX.test(stringValue) ? `'${stringValue}` : stringValue;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

export function buildStatementCsv(statement: StatementResponse): string {
  const headerLine = 'transactionId,type,direction,amount,balanceAfter,createdAt';
  const entryLines = statement.entries.map((entry) =>
    [
      escapeCsvCell(entry.transactionId),
      escapeCsvCell(entry.type),
      escapeCsvCell(entry.direction),
      escapeCsvCell(entry.amount),
      escapeCsvCell(entry.balanceAfter),
      escapeCsvCell(entry.createdAt),
    ].join(','),
  );
  return [headerLine, ...entryLines].join('\n');
}

@Injectable({ providedIn: 'root' })
export class StatementStore {
  private readonly statementApi = inject(StatementApi);
  private readonly authStore = inject(AuthStore, { optional: true });

  private readonly statementSignal = signal<StatementResponse | null>(null);
  private readonly isLoadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly loadedFromSignal = signal<string | null>(null);
  private readonly loadedToSignal = signal<string | null>(null);

  readonly statement = this.statementSignal.asReadonly();
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly loadedFrom = this.loadedFromSignal.asReadonly();
  readonly loadedTo = this.loadedToSignal.asReadonly();

  constructor() {
    effect(() => {
      if (this.authStore && !this.authStore.isAuthenticated()) {
        this.reset();
      }
    });
  }

  loadStatement(fromDate: string, toDate: string): void {
    this.isLoadingSignal.set(true);
    this.errorSignal.set(null);

    this.statementApi
      .getStatement(fromDate, toDate)
      .pipe(finalize(() => this.isLoadingSignal.set(false)))
      .subscribe({
        next: (statementResponse) => {
          this.statementSignal.set(statementResponse);
          this.loadedFromSignal.set(fromDate);
          this.loadedToSignal.set(toDate);
        },
        error: (thrownError: unknown) => {
          this.errorSignal.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal memuat rekening koran.',
          );
        },
      });
  }

  reset(): void {
    this.statementSignal.set(null);
    this.isLoadingSignal.set(false);
    this.errorSignal.set(null);
    this.loadedFromSignal.set(null);
    this.loadedToSignal.set(null);
  }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { dateRangeValidator } from '@/shared/validators/date-range.validator';
import { StatementStore, buildStatementCsv } from '../data-access/statement.store';

function formatIsoDate(dateValue: Date): string {
  return dateValue.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-statement-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    IdrCurrencyPipe,
    JakartaDatePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './statement.page.html',
})
export class StatementPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly applicationConfig = inject(APP_CONFIG);
  protected readonly statementStore = inject(StatementStore);

  protected readonly isStatementEnabled = this.applicationConfig.featureFlags.statement;

  protected readonly periodForm = this.formBuilder.group(
    {
      from: [this.getOffsetDate(-30), [Validators.required]],
      to: [this.getOffsetDate(0), [Validators.required]],
    },
    { validators: [dateRangeValidator('from', 'to', 92)] },
  );

  constructor() {
    if (this.isStatementEnabled) {
      this.submitPeriod();
    }
  }

  protected applyPresetDays(daysBack: number): void {
    this.periodForm.patchValue({
      from: this.getOffsetDate(-daysBack),
      to: this.getOffsetDate(0),
    });
    this.submitPeriod();
  }

  protected submitPeriod(): void {
    if (this.periodForm.invalid || !this.isStatementEnabled) {
      this.periodForm.markAllAsTouched();
      return;
    }
    const { from, to } = this.periodForm.getRawValue();
    this.statementStore.loadStatement(from, to);
  }

  protected downloadCsv(): void {
    const activeStatement = this.statementStore.statement();
    if (!activeStatement) {
      return;
    }

    const csvContent = buildStatementCsv(activeStatement);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const anchorElement = document.createElement('a');
    const { from, to } = this.periodForm.getRawValue();
    anchorElement.href = objectUrl;
    anchorElement.download = `sakuin-statement-${from}-${to}.csv`;
    anchorElement.click();
    URL.revokeObjectURL(objectUrl);
  }

  protected printStatement(): void {
    window.print();
  }

  private getOffsetDate(dayOffset: number): string {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + dayOffset);
    return formatIsoDate(targetDate);
  }
}

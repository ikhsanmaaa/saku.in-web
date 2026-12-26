import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '@/core/auth/auth.store';
import { formatJakartaIsoDate } from '../pages/statement.page';
import { StatementApi } from './statement.api';
import { StatementResponse } from './statement.models';
import { StatementStore, buildStatementCsv, escapeCsvCell } from './statement.store';

describe('StatementStore', () => {
  it('should load statement and build matching CSV rows', () => {
    const sampleStatement: StatementResponse = {
      openingBalance: 100000,
      closingBalance: 150000,
      totalCredit: 50000,
      totalDebit: 0,
      entries: [
        {
          transactionId: 'tx-1',
          type: 'TOPUP',
          direction: 'CREDIT',
          amount: 50000,
          balanceAfter: 150000,
          createdAt: '2026-12-19T10:00:00Z',
        },
      ],
    };

    TestBed.configureTestingModule({
      providers: [
        StatementStore,
        {
          provide: StatementApi,
          useValue: {
            getStatement: vi.fn().mockReturnValue(of(sampleStatement)),
          },
        },
      ],
    });

    const store = TestBed.inject(StatementStore);
    store.loadStatement('2026-12-01', '2026-12-19');

    expect(store.statement()).toEqual(sampleStatement);
    const csvOutput = buildStatementCsv(sampleStatement);
    expect(csvOutput).toContain('transactionId,type,direction,amount,balanceAfter,createdAt');
    expect(csvOutput).toContain('"tx-1","TOPUP","CREDIT","50000","150000","2026-12-19T10:00:00Z"');
  });

  it('should neutralize CSV formula prefixes and escape quotes per RFC 4180', () => {
    expect(escapeCsvCell('=CMD|\'/C calc\'!A0')).toBe('"\'=CMD|\'/C calc\'!A0"');
    expect(escapeCsvCell('+1000')).toBe('"\'+1000"');
    expect(escapeCsvCell('-500')).toBe('"\'-500"');
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(escapeCsvCell('Note, "urgent"')).toBe('"Note, ""urgent"""');
  });

  it('should store loaded period and auto-reset when user logs out', () => {
    const isAuthenticatedSignal = signal<boolean>(true);
    const sampleStatement: StatementResponse = {
      openingBalance: 100000,
      closingBalance: 100000,
      totalCredit: 0,
      totalDebit: 0,
      entries: [],
    };

    TestBed.configureTestingModule({
      providers: [
        StatementStore,
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: isAuthenticatedSignal.asReadonly(),
          },
        },
        {
          provide: StatementApi,
          useValue: {
            getStatement: vi.fn().mockReturnValue(of(sampleStatement)),
          },
        },
      ],
    });

    const store = TestBed.inject(StatementStore);
    store.loadStatement('2026-12-01', '2026-12-25');
    expect(store.loadedFrom()).toBe('2026-12-01');
    expect(store.loadedTo()).toBe('2026-12-25');

    isAuthenticatedSignal.set(false);
    TestBed.flushEffects();

    expect(store.statement()).toBeNull();
    expect(store.loadedFrom()).toBeNull();
    expect(store.loadedTo()).toBeNull();
  });

  it('should format early morning WIB timestamps using Asia/Jakarta date', () => {
    const earlyMorningJakarta = new Date('2026-12-24T17:30:00Z');
    expect(formatJakartaIsoDate(earlyMorningJakarta)).toBe('2026-12-25');
  });
});

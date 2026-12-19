import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { StatementApi } from './statement.api';
import { StatementResponse } from './statement.models';
import { StatementStore, buildStatementCsv } from './statement.store';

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
    expect(csvOutput).toContain('tx-1,TOPUP,CREDIT,50000,150000,2026-12-19T10:00:00Z');
  });
});

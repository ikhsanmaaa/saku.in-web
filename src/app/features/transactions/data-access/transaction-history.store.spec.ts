import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiError } from '@/core/http/api-error.model';
import { TransactionHistoryApi } from './transaction-history.api';
import { TransactionHistoryStore } from './transaction-history.store';
import { TransactionResponse } from './transaction.models';

function buildTransaction(id: string, type: TransactionResponse['type'] = 'TRANSFER'): TransactionResponse {
  return {
    id,
    referenceNumber: `REF-${id}`,
    type,
    status: 'SUCCESS',
    amount: 25000,
    fee: 0,
    createdAt: '2026-12-19T10:00:00Z',
  };
}

describe('TransactionHistoryStore', () => {
  let store: TransactionHistoryStore;
  let listSpy: ReturnType<typeof vi.fn>;
  let getByIdSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listSpy = vi.fn();
    getByIdSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        TransactionHistoryStore,
        {
          provide: TransactionHistoryApi,
          useValue: {
            list: listSpy,
            getById: getByIdSpy,
          },
        },
      ],
    });

    store = TestBed.inject(TransactionHistoryStore);
  });

  it('should append unique items on loadMore and stop when nextCursor is null', () => {
    listSpy
      .mockReturnValueOnce(
        of({
          items: [buildTransaction('tx-1'), buildTransaction('tx-2')],
          nextCursor: 'cursor-2',
        }),
      )
      .mockReturnValueOnce(
        of({
          items: [buildTransaction('tx-2'), buildTransaction('tx-3')],
          nextCursor: null,
        }),
      );

    store.loadInitial();
    expect(store.items().map((transaction) => transaction.id)).toEqual(['tx-1', 'tx-2']);
    expect(store.hasMore()).toBe(true);

    store.loadMore();
    expect(store.items().map((transaction) => transaction.id)).toEqual(['tx-1', 'tx-2', 'tx-3']);
    expect(store.hasMore()).toBe(false);

    store.loadMore();
    expect(listSpy).toHaveBeenCalledTimes(2);
  });

  it('should reset cursor and reload when filter changes', () => {
    listSpy.mockReturnValue(of({ items: [buildTransaction('tx-1', 'TOPUP')], nextCursor: null }));

    store.setFilterType('TOPUP');

    expect(store.filterType()).toBe('TOPUP');
    expect(listSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'TOPUP', status: 'ALL' }),
    );
  });

  it('should set isDetailNotFound when getById returns 404', () => {
    getByIdSpy.mockReturnValue(
      throwError(() => new ApiError({ status: 404, message: 'Not found' })),
    );

    store.loadDetail('missing-id');

    expect(store.isDetailNotFound()).toBe(true);
    expect(store.selectedTransaction()).toBeNull();
  });
});

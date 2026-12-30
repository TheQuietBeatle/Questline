import { useMemo, useState } from 'react';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { formatShortDate } from '../lib/dates';
import type { BookEntry, BookStatus } from '../types';
import {
  btnPrimaryCls,
  EmptyState,
  Panel,
  ProgressBar,
  SegmentedTabs,
} from './StitchUi';

const STATUS_LABELS: Record<'all' | BookStatus, string> = {
  all: 'All books',
  reading: 'Reading',
  to_read: 'To read',
  finished: 'Finished',
};

export function BooksView({
  books,
  onCreate,
  onEdit,
  onDelete,
  onBumpPages,
}: {
  books: BookEntry[];
  onCreate: () => void;
  onEdit: (book: BookEntry) => void;
  onDelete: (book: BookEntry) => void;
  onBumpPages: (book: BookEntry, delta: number) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | BookStatus>('all');
  const filtered = useMemo(
    () => (statusFilter === 'all' ? books : books.filter((b) => b.status === statusFilter)),
    [books, statusFilter],
  );

  const pagesTotal = useMemo(
    () => books.reduce((s, b) => s + b.pagesRead, 0),
    [books],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            Reading List
          </h1>
          <p className="text-sm text-[#525B6B] mt-1">
            {books.length} books tracked · {pagesTotal.toLocaleString()} pages read across your shelf.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            value={statusFilter}
            onChange={setStatusFilter}
            options={(Object.keys(STATUS_LABELS) as Array<'all' | BookStatus>).map((k) => ({
              value: k,
              label: STATUS_LABELS[k],
            }))}
          />
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add book</span>
          </button>
        </div>
      </div>

      {books.length === 0 ? (
        <EmptyState
          title="Your reading list is empty"
          description="Log fantasy novels, historical references, or textbooks you want to finish and track pages read."
          actionLabel="Add first book"
          onAction={onCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length === 0 ? (
            <Panel className="md:col-span-2 p-8 text-center text-xs text-[#6B7280]">
              No books in this category.
            </Panel>
          ) : (
            filtered.map((book) => {
              const pct = Math.round((book.pagesRead / Math.max(1, book.totalPages)) * 100);
              return (
                <Panel key={book.id} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-[#6B7280]">
                          {book.genre || 'General'} · {STATUS_LABELS[book.status]}
                          {book.targetDate ? ` · Goal ${formatShortDate(book.targetDate)}` : ''}
                        </div>
                        <h3 className="text-base font-semibold text-[#111827] mt-1">
                          {book.title}
                        </h3>
                        <p className="text-xs text-[#525B6B]">{book.author}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEdit(book)}
                          aria-label={`Edit ${book.title}`}
                          className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-md"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(book)}
                          aria-label={`Delete ${book.title}`}
                          className="p-1.5 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-md"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {book.notes && (
                      <p className="mt-3 text-xs text-[#525B6B] leading-relaxed">{book.notes}</p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-dashed border-[#D6DCE5]">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-mono tabular-nums text-[#374151]">
                        {book.pagesRead} / {book.totalPages} pages ({pct}%)
                      </span>
                      {book.rating > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-600 font-mono tabular-nums">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {book.rating}/5
                        </span>
                      )}
                    </div>
                    <ProgressBar
                      value={pct}
                      tone={book.status === 'finished' ? 'emerald' : 'accent'}
                    />
                    {book.status !== 'finished' && (
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onBumpPages(book, 15)}
                          className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded-md hover:bg-[#F5F6F8] text-[#1F2937]"
                        >
                          +15 pages
                        </button>
                        <button
                          type="button"
                          onClick={() => onBumpPages(book, 40)}
                          className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded-md hover:bg-[#F5F6F8] text-[#1F2937]"
                        >
                          +40 pages
                        </button>
                      </div>
                    )}
                  </div>
                </Panel>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

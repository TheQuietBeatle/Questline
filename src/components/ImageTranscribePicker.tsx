import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { Check, FileText, FileUp, Loader2, Trash2, Upload, X } from 'lucide-react';
import { transcribeFile } from '../lib/aiClient';
import {
  formatBytes,
  isPdfFile,
  prepareTranscribePayload,
  validateTranscribeFile,
} from '../lib/imageUtils';
import { btnPrimaryCls, btnSecondaryCls } from './StitchUi';

interface QueuedFile {
  id: string;
  file: File;
  kind: 'image' | 'pdf';
  previewUrl: string | null;
  status: 'ready' | 'processing' | 'done' | 'error';
  error?: string;
}

export function ImageTranscribePicker({
  mode = 'verbatim',
  maxFiles = 5,
  compact = false,
  autoClearOnSuccess = false,
  onTranscribed,
}: {
  mode?: 'verbatim' | 'list';
  maxFiles?: number;
  compact?: boolean;
  autoClearOnSuccess?: boolean;
  onTranscribed: (text: string, fileCount: number) => void;
}) {
  const [items, setItems] = useState<QueuedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef<QueuedFile[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      setError('');
      setNotice('');
      const files = Array.from(incoming);
      if (files.length === 0) return;

      const rejected: string[] = [];
      const nextEntries: QueuedFile[] = [];

      for (const file of files) {
        const err = validateTranscribeFile(file);
        if (err) {
          rejected.push(`${file.name}: ${err}`);
          continue;
        }
        const pdf = isPdfFile(file);
        nextEntries.push({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          file,
          kind: pdf ? 'pdf' : 'image',
          previewUrl: pdf ? null : URL.createObjectURL(file),
          status: 'ready',
        });
      }

      if (rejected.length > 0) {
        setError(rejected[0]);
      }

      if (nextEntries.length > 0) {
        setItems((prev) => {
          const room = Math.max(0, maxFiles - prev.length);
          if (room === 0) {
            for (const entry of nextEntries) {
              if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
            }
            setError(`You can queue up to ${maxFiles} files at a time.`);
            return prev;
          }
          const accepted = nextEntries.slice(0, room);
          const dropped = nextEntries.slice(room);
          for (const entry of dropped) {
            if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
          }
          if (dropped.length > 0) {
            setError(`Only the first ${room} file${room === 1 ? '' : 's'} were added (max ${maxFiles}).`);
          }
          return [...prev, ...accepted];
        });
      }
    },
    [maxFiles],
  );

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    setItems((prev) => {
      for (const item of prev) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
    setError('');
    setNotice('');
    setProgressLabel('');
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (busy) return;
    const files: File[] = [];
    const clipItems = Array.from(e.clipboardData.items ?? []);
    for (const item of clipItems) {
      if (item.kind === 'file' && (item.type.startsWith('image/') || item.type === 'application/pdf')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      addFiles(files);
    }
  };

  const handleTranscribe = async () => {
    const pending = items.filter((i) => i.status !== 'done');
    if (pending.length === 0) return;

    setBusy(true);
    setError('');
    setNotice('');
    const chunks: string[] = [];
    let succeeded = 0;

    for (let idx = 0; idx < pending.length; idx += 1) {
      const entry = pending[idx];
      setProgressLabel(
        pending.length > 1
          ? `Transcribing ${idx + 1} of ${pending.length}...`
          : entry.kind === 'pdf'
            ? 'Transcribing PDF...'
            : 'Transcribing image...',
      );
      setItems((prev) =>
        prev.map((i) => (i.id === entry.id ? { ...i, status: 'processing', error: undefined } : i)),
      );

      try {
        const { base64, mimeType } = await prepareTranscribePayload(entry.file);
        const result = await transcribeFile(base64, mimeType, mode);
        const text = result.transcript?.trim();
        if (!text) {
          throw new Error(`No readable text found in this ${entry.kind === 'pdf' ? 'PDF' : 'image'}.`);
        }
        chunks.push(pending.length > 1 ? `--- ${entry.file.name} ---\n${text}` : text);
        succeeded += 1;
        setItems((prev) => {
          if (autoClearOnSuccess) {
            const target = prev.find((i) => i.id === entry.id);
            if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((i) => i.id !== entry.id);
          }
          return prev.map((i) => (i.id === entry.id ? { ...i, status: 'done' } : i));
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to transcribe this file.';
        setItems((prev) =>
          prev.map((i) => (i.id === entry.id ? { ...i, status: 'error', error: msg } : i)),
        );
        setError(msg);
      }
    }

    setBusy(false);
    setProgressLabel('');

    if (chunks.length > 0) {
      onTranscribed(chunks.join('\n\n'), succeeded);
      setNotice(
        autoClearOnSuccess
          ? `Transcribed and cleared ${succeeded} file${succeeded === 1 ? '' : 's'}.`
          : `Transcribed ${succeeded} file${succeeded === 1 ? '' : 's'}.`,
      );
    }
  };

  const pendingItems = items.filter((i) => i.status !== 'done');
  const pendingCount = pendingItems.length;
  const actionLabel =
    pendingCount === 1
      ? pendingItems[0].kind === 'pdf'
        ? 'Transcribe PDF'
        : 'Transcribe image'
      : `Transcribe ${pendingCount} files`;

  return (
    <div className="space-y-3" onPaste={handlePaste}>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf"
        multiple={maxFiles > 1}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            addFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!busy && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`border border-dashed rounded-xl text-center transition-colors cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 ${
          compact ? 'px-4 py-5' : 'px-5 py-7'
        } ${
          dragging
            ? 'border-[#1D4ED8] bg-[#EFF6FF]'
            : 'border-[#CBD2DC] bg-[#FAFBFC] hover:bg-[#F3F6FA] hover:border-[#93B4F5]'
        } ${busy ? 'opacity-70 pointer-events-none' : ''}`}
      >
        <div className="flex flex-col items-center gap-2">
          <div
            className={`${
              compact ? 'w-9 h-9' : 'w-10 h-10'
            } rounded-lg bg-white border border-[#E2E6EC] flex items-center justify-center text-[#1D4ED8]`}
          >
            <FileUp className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#111827]">
              Drop images or PDFs here, click to browse, or paste screenshot
            </div>
            <div className="text-[11px] text-[#6B7280] mt-0.5">
              PNG, JPG, WebP, GIF, or PDF · up to {maxFiles} files · 6 MB images / 10 MB PDFs
            </div>
            <div className="text-[11px] text-[#9CA3AF] mt-0.5">
              Files are discarded after transcription and never saved
            </div>
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-2.5 bg-white border border-[#E2E6EC] rounded-lg"
              >
                {item.kind === 'pdf' || !item.previewUrl ? (
                  <div className="w-11 h-11 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                ) : (
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-11 h-11 rounded-md object-cover border border-[#E2E6EC] shrink-0 bg-[#F5F6F8]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-[#111827] truncate">
                    {item.file.name}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[#6B7280] mt-0.5">
                    <span className="uppercase font-mono text-[10px] text-[#374151]">
                      {item.kind === 'pdf' ? 'PDF' : 'IMG'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatBytes(item.file.size)}</span>
                    {item.status === 'processing' && (
                      <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Transcribing
                      </span>
                    )}
                    {item.status === 'done' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Check className="w-3 h-3" />
                        Done
                      </span>
                    )}
                    {item.status === 'error' && (
                      <span className="text-rose-700 truncate">{item.error || 'Failed'}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  disabled={busy}
                  aria-label={`Remove ${item.file.name}`}
                  className="p-1.5 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-md disabled:opacity-40 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={clearAll}
              disabled={busy}
              className={btnSecondaryCls}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={() => void handleTranscribe()}
              disabled={busy || pendingCount === 0}
              className={btnPrimaryCls}
            >
              {busy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{progressLabel || 'Transcribing...'}</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>{actionLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {notice && !error && (
        <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          {notice}
        </p>
      )}

      {error && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}

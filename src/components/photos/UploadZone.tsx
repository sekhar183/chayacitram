'use client';

import { useRef, useState, DragEvent } from 'react';
import Spinner from '@/components/ui/Spinner';

interface UploadZoneProps {
  onUploadComplete: () => void;
}

interface FileProgress {
  name: string;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

export default function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<FileProgress[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(fileList: FileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    setUploading(true);
    setProgress(files.map((f) => ({ name: f.name, status: 'uploading' })));

    const BATCH = 5;
    for (let i = 0; i < files.length; i += BATCH) {
      const batch = files.slice(i, i + BATCH);
      const formData = new FormData();
      batch.forEach((f) => formData.append('files', f));

      try {
        const res = await fetch('/api/photos', { method: 'POST', body: formData });
        const data = await res.json() as { results: Array<{ error?: string; id?: string }> };

        setProgress((prev) => {
          const updated = [...prev];
          batch.forEach((f, j) => {
            const idx = i + j;
            const result = data.results?.[j];
            updated[idx] = {
              name: f.name,
              status: result?.error ? 'error' : 'done',
              error: result?.error,
            };
          });
          return updated;
        });
      } catch {
        setProgress((prev) => {
          const updated = [...prev];
          batch.forEach((_, j) => {
            updated[i + j] = { ...updated[i + j], status: 'error', error: 'Upload failed' };
          });
          return updated;
        });
      }
    }

    setUploading(false);
    onUploadComplete();

    // Clear progress after 3 seconds
    setTimeout(() => setProgress([]), 3000);
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="px-6 py-4">
      {/* Drop zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
          dragging
            ? 'border-indigo-500 bg-indigo-500/10'
            : 'border-gray-700 hover:border-gray-600 hover:bg-gray-800/50'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Spinner size="lg" />
            <p className="text-sm text-gray-400">Uploading photos...</p>
          </div>
        ) : (
          <>
            <svg className="w-10 h-10 text-gray-600 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <p className="text-sm text-gray-300 font-medium">Drop photos here or click to browse</p>
            <p className="text-xs text-gray-600 mt-1">Supports JPEG, PNG, WEBP, HEIC</p>
          </>
        )}
      </div>

      {/* Progress list */}
      {progress.length > 0 && (
        <div className="mt-3 space-y-1 max-h-32 overflow-y-auto">
          {progress.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              {f.status === 'uploading' && <Spinner size="sm" />}
              {f.status === 'done' && (
                <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
              {f.status === 'error' && (
                <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
              <span className={`truncate ${f.status === 'error' ? 'text-red-400' : 'text-gray-400'}`}>
                {f.name}
                {f.error && ` — ${f.error}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

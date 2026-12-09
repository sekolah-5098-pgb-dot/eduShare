import React from 'react';

interface LoadingStateProps {
  message?: string;
  cards?: number;
}

export default function LoadingState({
  message = 'Memuatkan data...',
  cards = 6,
}: LoadingStateProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-slate-500">{message}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 animate-pulse"
          >
            <div className="h-3.5 w-1/2 bg-slate-200 rounded" />
            <div className="h-5 w-4/5 bg-slate-200 rounded" />
            <div className="h-3.5 w-full bg-slate-100 rounded" />
            <div className="h-3.5 w-3/4 bg-slate-100 rounded" />
            <div className="pt-3 border-t border-slate-100 flex gap-2">
              <div className="h-9 flex-1 bg-slate-100 rounded-lg" />
              <div className="h-9 flex-1 bg-slate-100 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

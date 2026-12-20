import React from 'react';

export default function TripRequestCard({ row }) {
  const status = row.status;
  return (
    <div className="glass-panel p-4 rounded-xl border border-slate-200 mb-3">
      <div className="flex justify-between items-start gap-2">
        <div>
          <p className="font-mono text-brand-600 font-bold text-sm">{row.request_code || row.id}</p>
          <p className="font-semibold text-slate-900">{row.staff?.full_name || 'Staff'}</p>
        </div>
        <span className="text-xs font-bold text-slate-600">{status}</span>
      </div>
      <p className="text-xs text-slate-500 mt-2 truncate">
        {row.pickup_address} → {row.destination_address}
      </p>
    </div>
  );
}
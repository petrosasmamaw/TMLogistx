import React, { useEffect, useState } from 'react';
import { Car } from 'lucide-react';
import LoadingButton from '../ui/LoadingButton.jsx';

const DEFAULT_FORM = {
  plate_number: '',
  make: 'Toyota',
  model: 'Hilux Double Cabin',
  year: 2024,
  capacity: 5,
  fuel_type: 'Diesel',
  odometer_km: 12000,
  shift_type: 'NORMAL_DAY',
  shift_start_time: '08:00',
  shift_end_time: '18:00',
  is_weekend_eligible: false
};

export default function RegisterVehicleModal({ open, onClose, onSubmit, loading, projectId }) {
  const [form, setForm] = useState(DEFAULT_FORM);

  useEffect(() => {
    if (!open) return;
    setForm(DEFAULT_FORM);
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.plate_number || !form.make || loading) return;
    onSubmit({
      ...form,
      ...(projectId ? { project_id: projectId } : {})
    });
  };

  return (
    <div className="portal-modal-backdrop fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-panel p-6 rounded-2xl w-full max-w-md border border-slate-300 space-y-4 bg-white">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Car className="w-5 h-5 text-brand-600" /> Register vehicle
        </h3>
        <p className="text-[11px] text-slate-500">
          Add a new fleet vehicle to your project. Logistics Coordinator can update shifts and status after registration.
        </p>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-slate-700 block mb-1 font-medium">Plate number</label>
            <input
              type="text"
              required
              placeholder="e.g. ET-3-A99887"
              value={form.plate_number}
              onChange={(e) => setForm({ ...form, plate_number: e.target.value })}
              className="portal-field font-mono uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-slate-700 block mb-1 font-medium">Make</label>
              <input
                type="text"
                required
                value={form.make}
                onChange={(e) => setForm({ ...form, make: e.target.value })}
                className="portal-field"
              />
            </div>
            <div>
              <label className="text-slate-700 block mb-1 font-medium">Model</label>
              <input
                type="text"
                required
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="portal-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-slate-700 block mb-1 font-medium">Year</label>
              <input
                type="number"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="portal-field"
              />
            </div>
            <div>
              <label className="text-slate-700 block mb-1 font-medium">Capacity</label>
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="portal-field"
              />
            </div>
            <div>
              <label className="text-slate-700 block mb-1 font-medium">Fuel</label>
              <select
                value={form.fuel_type}
                onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}
                className="portal-field"
              >
                <option value="Diesel">Diesel</option>
                <option value="Petrol">Petrol</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-slate-700 block mb-1 font-medium">Operational shift</label>
            <select
              value={form.shift_type}
              onChange={(e) => {
                const val = e.target.value;
                let start = '08:00';
                let end = '18:00';
                let weekend = false;
                if (val === 'NIGHT_SHIFT') {
                  start = '18:00';
                  end = '06:00';
                  weekend = true;
                } else if (val === 'WEEKEND') {
                  start = '08:00';
                  end = '20:00';
                  weekend = true;
                } else if (val === 'ALL_HOURS') {
                  start = '00:00';
                  end = '23:59';
                  weekend = true;
                }
                setForm({
                  ...form,
                  shift_type: val,
                  shift_start_time: start,
                  shift_end_time: end,
                  is_weekend_eligible: weekend
                });
              }}
              className="portal-field font-medium"
            >
              <option value="NORMAL_DAY">Normal day (Mon–Fri)</option>
              <option value="NIGHT_SHIFT">Night shift</option>
              <option value="WEEKEND">Weekend duty</option>
              <option value="ALL_HOURS">24/7 on-call</option>
            </select>
          </div>
          <div>
            <label className="text-slate-700 block mb-1 font-medium">Odometer (km)</label>
            <input
              type="number"
              value={form.odometer_km}
              onChange={(e) => setForm({ ...form, odometer_km: e.target.value })}
              className="portal-field font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <LoadingButton
              type="submit"
              loading={loading}
              loadingLabel="Registering…"
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold"
            >
              Register
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
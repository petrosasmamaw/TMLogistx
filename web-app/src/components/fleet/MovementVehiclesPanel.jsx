import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Truck, Car } from 'lucide-react';
import { createVehicle, fetchVehicles } from '../../store/slices/fleetSlice.js';
import AdminSectionHeader from '../admin/AdminSectionHeader.jsx';
import AdminStatCard from '../admin/AdminStatCard.jsx';
import { TableSkeleton } from '../ui/Skeleton.jsx';
import RegisterVehicleModal from './RegisterVehicleModal.jsx';

export default function MovementVehiclesPanel({ projectId, projectName }) {
  const dispatch = useDispatch();
  const { vehicles, loading, saving } = useSelector((state) => state.fleet);
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    dispatch(fetchVehicles());
  }, [dispatch]);

  const projectVehicles = projectId
    ? vehicles.filter((v) => v.project_id === projectId)
    : vehicles;

  const handleRegister = async (payload) => {
    try {
      await dispatch(createVehicle(payload)).unwrap();
      setShowRegister(false);
      dispatch(fetchVehicles());
    } catch (err) {
      alert(err?.message || 'Could not register vehicle');
    }
  };

  const available = projectVehicles.filter((v) => v.operational_status === 'AVAILABLE').length;

  return (
    <div className="portal-page space-y-4">
      <AdminSectionHeader
        icon={Truck}
        title="Fleet registration"
        subtitle={`Register company vehicles for ${projectName || 'your project'}. Logistics Coordinator maintains shifts and availability after cars are on the roster.`}
        actions={
          <button
            type="button"
            onClick={() => setShowRegister(true)}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Register vehicle
          </button>
        }
      />

      <div className="portal-stat-strip max-w-xl">
        <AdminStatCard icon={Truck} label="Project vehicles" value={projectVehicles.length} tone="brand" />
        <AdminStatCard icon={Car} label="Available now" value={available} tone="emerald" />
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Registered fleet</h2>
          <button type="button" onClick={() => dispatch(fetchVehicles())} className="portal-link text-xs">
            Refresh
          </button>
        </div>
        {loading && projectVehicles.length === 0 ? (
          <TableSkeleton rows={6} cols={5} />
        ) : (
          <div className="portal-table-scroll overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="bg-slate-50 text-slate-400 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Plate</th>
                  <th className="p-3.5">Vehicle</th>
                  <th className="p-3.5">Shift</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Odometer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {projectVehicles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      No vehicles yet. Use Register vehicle to add your first car.
                    </td>
                  </tr>
                )}
                {projectVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-bold font-mono text-slate-900">{v.plate_number}</td>
                    <td className="p-3.5">
                      {v.make} {v.model}
                      <span className="text-slate-400 block text-[10px]">
                        {v.year} · {v.capacity} seats · {v.fuel_type}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600">{String(v.shift_type || 'NORMAL_DAY').replace(/_/g, ' ')}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 border border-slate-200">
                        {v.operational_status}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-500">{v.odometer_km ?? '—'} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RegisterVehicleModal
        open={showRegister}
        onClose={() => setShowRegister(false)}
        onSubmit={handleRegister}
        loading={saving}
        projectId={projectId}
      />
    </div>
  );
}
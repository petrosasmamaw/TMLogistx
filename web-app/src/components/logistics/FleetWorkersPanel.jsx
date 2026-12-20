import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { useSelector } from 'react-redux';
import { apiRequest } from '../../api/client.js';
import LoadingButton from '../ui/LoadingButton.jsx';
import PasswordField from '../ui/PasswordField.jsx';
import { TableSkeleton } from '../ui/Skeleton.jsx';
import AdminStatCard from '../admin/AdminStatCard.jsx';
import {
  DRIVER_SHIFT_DAY,
  DRIVER_SHIFT_OPTIONS,
  driverShiftLabel,
  normalizeDriverShiftType
} from '../../constants/driverShifts.js';

function resolveCoordinatorProjectId(user) {
  if (!user) return null;
  return user.project_id || user.projectId || user.project?.id || null;
}

export default function FleetWorkersPanel({
  onCountsChange,
  onDriversChanged,
  /** When true, form is driver-only (legacy; Movement Center uses full staff + driver panel). */
  driversOnly = false
}) {
  const { user } = useSelector((state) => state.auth);
  const projectId = resolveCoordinatorProjectId(user);

  const [workers, setWorkers] = useState([]);
  const [driverByUserId, setDriverByUserId] = useState({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingShiftId, setSavingShiftId] = useState(null);
  const [createdCreds, setCreatedCreds] = useState(null);
  const [mode, setMode] = useState(driversOnly ? 'DRIVER' : 'STAFF');
  const [shiftModal, setShiftModal] = useState(null);
  const [shiftForm, setShiftForm] = useState({ shift_type: DRIVER_SHIFT_DAY });
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone_number: '',
    license_number: '',
    shift_type: DRIVER_SHIFT_DAY
  });
  const [avatarPreview, setAvatarPreview] = useState(null);

  const counts = useMemo(() => {
    const staff = workers.filter((w) => w.role === 'STAFF').length;
    const drivers = workers.filter((w) => w.role === 'DRIVER').length;
    return { staff, drivers, total: staff + drivers };
  }, [workers]);

  useEffect(() => {
    onCountsChange?.(counts);
  }, [counts, onCountsChange]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!projectId) return;
      if (isRefresh) setRefreshing(true);
      else setInitialLoading(true);
      try {
        const [uRes, dRes] = await Promise.all([
          apiRequest('/users'),
          apiRequest('/drivers')
        ]);
        const rows = (uRes.data || []).filter((u) =>
          driversOnly ? u.role === 'DRIVER' : ['STAFF', 'DRIVER'].includes(u.role)
        );
        setWorkers(rows);
        const map = {};
        (dRes.data || []).forEach((d) => {
          map[d.user_id] = d;
        });
        setDriverByUserId(map);
      } catch (err) {
        setWorkers([]);
        setDriverByUserId({});
        if (!isRefresh) {
          console.error('Failed to load staff/drivers:', err);
        }
      } finally {
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [projectId, driversOnly]
  );

  useEffect(() => {
    if (driversOnly) setMode('DRIVER');
  }, [driversOnly]);

  useEffect(() => {
    load(false);
  }, [load]);

  const handleAvatarFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.phone_number?.trim()) {
      alert('Phone number is required for staff and drivers.');
      return;
    }
    if (mode === 'DRIVER' && !form.license_number?.trim()) {
      alert('License number is required for drivers.');
      return;
    }
    setSaving(true);
    setCreatedCreds(null);
    try {
      const body = {
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        phone_number: form.phone_number,
        role: mode,
        project_id: projectId,
        country_id: user?.country_id
      };
      if (mode === 'DRIVER') {
        body.license_number = form.license_number;
        body.shift_type = form.shift_type;
      }
      if (avatarPreview) body.avatar_image = avatarPreview;
      await apiRequest('/users', { method: 'POST', body });
      setCreatedCreds({ email: form.email, password: form.password, role: mode });
      setForm({
        full_name: '',
        email: '',
        password: '',
        phone_number: '',
        license_number: '',
        shift_type: DRIVER_SHIFT_DAY
      });
      setAvatarPreview(null);
      await load(true);
      onDriversChanged?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openShiftEdit = (worker) => {
    const drv = driverByUserId[worker.id];
    if (!drv) {
      alert('Driver profile not found. Try refreshing the page.');
      return;
    }
    setShiftModal({ worker, driverId: drv.id });
    setShiftForm({
      shift_type: normalizeDriverShiftType(drv.shift_type)
    });
  };

  const handleSaveDriverShift = async (e) => {
    e.preventDefault();
    if (!shiftModal?.driverId) return;
    setSavingShiftId(shiftModal.driverId);
    try {
      await apiRequest(`/drivers/${shiftModal.driverId}`, {
        method: 'PATCH',
        body: { shift_type: shiftForm.shift_type }
      });
      setShiftModal(null);
      await load(true);
      onDriversChanged?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingShiftId(null);
    }
  };

  if (!projectId) {
    return (
      <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-4">
        Your account is not linked to a project. Ask your Country Director or admin to assign a project.
      </p>
    );
  }

  if (initialLoading) return <TableSkeleton rows={5} cols={5} />;

  const formDisabled = saving || refreshing;

  return (
    <div className="space-y-6">
      {!driversOnly && (
        <div className="portal-stat-strip max-w-md">
          <AdminStatCard icon={Users} label="Staff" value={counts.staff} tone="brand" />
          <AdminStatCard icon={UserPlus} label="Drivers" value={counts.drivers} tone="emerald" />
        </div>
      )}

      {!driversOnly && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Choose account type</p>
          <div className="portal-mode-switch" role="tablist" aria-label="Staff or driver registration">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'STAFF'}
              disabled={formDisabled}
              onClick={() => setMode('STAFF')}
              className={`portal-mode-switch__btn ${mode === 'STAFF' ? 'portal-mode-switch__btn--staff-active' : ''}`}
            >
              Staff ({counts.staff})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'DRIVER'}
              disabled={formDisabled}
              onClick={() => setMode('DRIVER')}
              className={`portal-mode-switch__btn ${mode === 'DRIVER' ? 'portal-mode-switch__btn--driver-active' : ''}`}
            >
              Driver ({counts.drivers})
            </button>
          </div>
        </div>
      )}

      <div>
        <div className="portal-table-title">
          <span className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-brand-600" />
            {driversOnly ? 'Register driver' : 'New mobile login'}
          </span>
        </div>

        <div className={`portal-surface-table p-4 md:p-5 ${refreshing ? 'opacity-90' : ''}`}>
          <p className="text-xs text-slate-600 mb-4">
            {driversOnly
              ? 'Create a driver account for the mobile app. Phone must be unique.'
              : 'Credentials are used on the TMLogistx mobile app. Phone numbers must be unique per person.'}
            {refreshing && <span className="ml-2 font-semibold text-brand-700">Refreshing roster…</span>}
          </p>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full name</label>
              <input
                required
                disabled={formDisabled}
                placeholder="e.g. Sara Bekele"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="portal-field disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email (login)</label>
              <input
                required
                disabled={formDisabled}
                type="email"
                placeholder="name@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="portal-field disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <PasswordField
                required
                disabled={formDisabled}
                minLength={8}
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                inputClassName="portal-field disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (unique)</label>
              <input
                required
                disabled={formDisabled}
                placeholder="+251 9XX XXX XXX"
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                className="portal-field disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Profile photo (optional)</label>
              <input
                type="file"
                accept="image/*"
                disabled={formDisabled}
                onChange={handleAvatarFile}
                className="portal-field py-2 file:mr-3 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 file:text-xs file:font-semibold"
              />
            </div>
            {avatarPreview ? (
              <div className="flex items-end">
                <img
                  src={avatarPreview}
                  alt="Preview"
                  className="w-14 h-14 rounded-full object-cover border-2 border-slate-200"
                />
              </div>
            ) : (
              <div className="hidden md:block" />
            )}
            {mode === 'DRIVER' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">License number</label>
                  <input
                    required
                    disabled={formDisabled}
                    placeholder="Driver license ID"
                    value={form.license_number}
                    onChange={(e) => setForm({ ...form, license_number: e.target.value })}
                    className="portal-field disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Default shift</label>
                  <select
                    disabled={formDisabled}
                    value={form.shift_type}
                    onChange={(e) => setForm({ ...form, shift_type: e.target.value })}
                    className="portal-field font-medium disabled:bg-slate-50"
                  >
                    {DRIVER_SHIFT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div className="md:col-span-2 flex justify-end pt-1">
              <LoadingButton
                type="submit"
                loading={saving}
                loadingLabel="Creating…"
                disabled={refreshing}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold disabled:opacity-50"
              >
                Create {mode === 'STAFF' ? 'staff account' : 'driver account'}
              </LoadingButton>
            </div>
          </form>
          {createdCreds && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
              <strong className="block mb-1">Share with the worker</strong>
              <span className="font-mono">
                {createdCreds.email} · {createdCreds.password} · {createdCreds.role}
              </span>
            </div>
          )}
        </div>
      </div>

      <div>
        <div className="portal-table-title">
          <span className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-600" />
            Project roster ({counts.total})
          </span>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="portal-link text-xs font-semibold disabled:opacity-50"
          >
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
        <div className={`portal-surface-table portal-table-scroll overflow-x-auto ${refreshing ? 'opacity-90' : ''}`}>
          <table className="min-w-[720px]">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Shift</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {workers.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500 py-10">
                    No staff or drivers yet. Create the first account above.
                  </td>
                </tr>
              )}
              {workers.map((w) => {
                const drv = driverByUserId[w.id];
                return (
                  <tr key={w.id}>
                    <td className="font-semibold text-slate-900">{w.full_name}</td>
                    <td className="font-mono text-slate-600">{w.email}</td>
                    <td>
                      <span
                        className={`portal-chip ${
                          w.role === 'DRIVER'
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                            : 'bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        {w.role}
                      </span>
                    </td>
                    <td className="text-slate-800">
                      {w.role === 'DRIVER' && drv ? driverShiftLabel(drv.shift_type) : '—'}
                    </td>
                    <td>
                      {w.role === 'DRIVER' && (
                        <button
                          type="button"
                          disabled={refreshing || savingShiftId === drv?.id}
                          onClick={() => openShiftEdit(w)}
                          className="portal-action-sm portal-action-sm--emerald disabled:opacity-50"
                        >
                          {savingShiftId === drv?.id ? 'Saving…' : 'Change shift'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {shiftModal && (
        <div className="portal-modal-backdrop fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveDriverShift}
            className="glass-panel p-6 rounded-2xl w-full max-w-md border border-slate-300 space-y-4 text-xs bg-white"
          >
            <h3 className="text-base font-bold text-slate-900">Driver shift — {shiftModal.worker.full_name}</h3>
            <div>
              <label className="text-slate-700 block mb-1 font-medium">Shift</label>
              <select
                required
                disabled={!!savingShiftId}
                value={shiftForm.shift_type}
                onChange={(e) => setShiftForm({ shift_type: e.target.value })}
                className="portal-field font-medium"
              >
                {DRIVER_SHIFT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={!!savingShiftId}
                onClick={() => setShiftModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
              <LoadingButton
                type="submit"
                loading={!!savingShiftId}
                loadingLabel="Saving…"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white font-semibold"
              >
                Save shift
              </LoadingButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

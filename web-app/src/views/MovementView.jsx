import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchRequests,
  fetchRecommendations,
  assignVehicle,
  reassignTrip,
  cancelTripAssignment,
  selectRequest,
  cancelRequest
} from '../store/slices/dispatchSlice.js';
import { fetchLiveFleet, fetchVehicles, fetchDrivers, fetchAccidents } from '../store/slices/fleetSlice.js';
import { fetchCountries, fetchProjects } from '../store/slices/projectSlice.js';
import FleetMap from '../components/FleetMap.jsx';
import useProjectMapFocus from '../hooks/useProjectMapFocus.js';
import { pickProjectForUser } from '../utils/projectMapFocus.js';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import AdminSectionHeader from '../components/admin/AdminSectionHeader.jsx';
import AdminStatCard from '../components/admin/AdminStatCard.jsx';
import { usePortalNav } from '../context/PortalNavContext.jsx';
import {
  Compass,
  Clock,
  MapPin,
  Navigation,
  Car,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  X,
  Phone,
  User,
  DollarSign,
  Send,
  RotateCcw,
  Sliders,
  XCircle,
  ShieldAlert
} from 'lucide-react';
import { PROJECT_REQUEST_UPSERT } from '../utils/mergeRequests.js';
import {
  getMovementCenterCoordinationNote,
  isPickupManual,
} from '../utils/tripLocationRules.js';
import FleetWorkersPanel from '../components/logistics/FleetWorkersPanel.jsx';
import MovementVehiclesPanel from '../components/fleet/MovementVehiclesPanel.jsx';

export default function MovementView() {
  const { section: activeTab } = usePortalNav();
  const dispatch = useDispatch();
  const { requests, selectedRequest, recommendations, loadingRecs, loading } = useSelector(state => state.dispatch);
  const { liveFleet, liveDrivers, vehicles, drivers, loading: fleetLoading } = useSelector(
    (state) => state.fleet
  );
  const { user } = useSelector((state) => state.auth);
  const { projects = [], countries = [] } = useSelector((state) => state.project);
  const movementProjectId = user?.project_id || user?.projectId || user?.project?.id || null;
  const activeProject = pickProjectForUser(projects, movementProjectId, countries);
  const { mapView: projectMapView } = useProjectMapFocus(activeProject);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignSaving, setAssignSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const [reassignForm, setReassignForm] = useState({
    vehicle_id: '',
    driver_id: '',
    reason: 'Operational schedule adjustment by Movement Manager'
  });

  const [assignForm, setAssignForm] = useState({
    vehicle_id: '',
    driver_id: '',
    notes: ''
  });

  useEffect(() => {
    dispatch(fetchProjects());
    dispatch(fetchCountries());
  }, [dispatch]);

  useEffect(() => {
    const onUpsert = (e) => {
      const req = e.detail?.request;
      if (!req?.id) return;
      const code = req.request_code || req.request_number || req.id;
      showToast(`New request ${code} added to the queue`);
    };
    window.addEventListener(PROJECT_REQUEST_UPSERT, onUpsert);
    return () => window.removeEventListener(PROJECT_REQUEST_UPSERT, onUpsert);
  }, []);

  useEffect(() => {
    if (activeTab === 'map') {
      dispatch(fetchLiveFleet());
      const mapInterval = setInterval(() => dispatch(fetchLiveFleet()), 15000);
      return () => clearInterval(mapInterval);
    }
    if (activeTab !== 'dispatch') return undefined;

    if (!requests?.length) {
      dispatch(fetchRequests());
    }
    dispatch(fetchLiveFleet());
    dispatch(fetchVehicles());
    dispatch(fetchDrivers());
    dispatch(fetchAccidents());

    const interval = setInterval(() => {
      dispatch(fetchLiveFleet());
      dispatch(fetchVehicles());
      dispatch(fetchDrivers());
      dispatch(fetchAccidents());
    }, 60000);
    return () => clearInterval(interval);
  }, [dispatch, activeTab, requests.length]);

  const handleSelectRequest = (req) => {
    dispatch(selectRequest(req));
    if (req.status === 'PENDING') {
      dispatch(fetchRecommendations(req.id));
    }
  };

  const openAssignModal = (prefill) => {
    dispatch(fetchVehicles());
    dispatch(fetchDrivers());
    setAssignForm({
      vehicle_id: prefill?.vehicle?.id || '',
      driver_id: prefill?.driver?.id || '',
      notes: prefill?.driver?.full_name
        ? `Assigned to ${prefill.driver.full_name} / ${prefill.vehicle?.plate_number}`
        : ''
    });
    setShowAssignModal(true);
  };

  const handleConfirmAssign = async (e) => {
    e?.preventDefault?.();
    if (!selectedRequest) return;
    if (!assignForm.vehicle_id || !assignForm.driver_id) {
      alert('Select both a vehicle and a driver.');
      return;
    }
    setAssignSaving(true);
    try {
      await dispatch(assignVehicle({
        request_id: selectedRequest.id,
        vehicle_id: assignForm.vehicle_id,
        driver_id: assignForm.driver_id,
        notes: assignForm.notes || 'Manual assignment by coordinator'
      })).unwrap();

      setShowAssignModal(false);
      showToast('Car and driver assigned to this request.');
      dispatch(fetchRequests({ silent: true }));
      dispatch(fetchLiveFleet());
      dispatch(fetchVehicles());
      dispatch(fetchDrivers());
    } catch (err) {
      alert(`Assignment failed: ${err.message || err}`);
    } finally {
      setAssignSaving(false);
    }
  };

  const availableVehicles = (vehicles || []).filter((v) => v.operational_status === 'AVAILABLE');
  const availableDrivers = (drivers || []).filter((d) => d.availability_status === 'AVAILABLE');

  const openReassignModal = () => {
    if (!selectedRequest || !selectedRequest.assignment) return;
    setReassignForm({
      vehicle_id: selectedRequest.assignment.vehicle?.id || '',
      driver_id: selectedRequest.assignment.driver?.id || '',
      reason: 'Operational re-routing'
    });
    setShowReassignModal(true);
  };

  const handleConfirmReassign = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      await dispatch(reassignTrip({
        request_id: selectedRequest.id,
        vehicle_id: reassignForm.vehicle_id || undefined,
        driver_id: reassignForm.driver_id || undefined,
        reason: reassignForm.reason
      })).unwrap();

      setShowReassignModal(false);
      showToast(`Trip reassigned successfully!`);
      dispatch(fetchRequests({ silent: true }));
      dispatch(fetchLiveFleet());
      dispatch(fetchVehicles());
    } catch (err) {
      alert(`Reassignment failed: ${err.message || err}`);
    }
  };

  const handleCancelAssignment = async () => {
    if (!selectedRequest) return;
    if (!window.confirm('Are you sure you want to cancel this trip assignment? The vehicle and driver will be restored to AVAILABLE.')) return;
    try {
      await dispatch(cancelTripAssignment({
        request_id: selectedRequest.id,
        reason: 'Coordinator cancelled assignment'
      })).unwrap();

      showToast('Assignment cancelled. Vehicle & driver restored to available.');
      dispatch(fetchRequests({ silent: true }));
      dispatch(fetchLiveFleet());
      dispatch(fetchVehicles());
    } catch (err) {
      alert(`Cancel assignment failed: ${err.message || err}`);
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  if (activeTab === 'vehicles') {
    return (
      <MovementVehiclesPanel
        projectId={movementProjectId}
        projectName={activeProject?.name}
      />
    );
  }

  if (activeTab === 'workers') {
    return (
      <div className="portal-page">
        <AdminSectionHeader
          icon={User}
          title="Staff & drivers"
          subtitle="Create mobile app logins for staff and drivers on your project. Register fleet under Vehicles."
        />
        <FleetWorkersPanel onDriversChanged={() => dispatch(fetchDrivers())} />
      </div>
    );
  }

  if (activeTab === 'map') {
    return (
      <div className="portal-page">
        <AdminSectionHeader
          icon={Car}
          title="Live map"
          subtitle="Vehicle and driver positions for your project. Refreshes every 15 seconds."
        />
        <div className="portal-stat-strip max-w-3xl">
          <AdminStatCard icon={Car} label="Vehicles on map" value={liveFleet.length} tone="blue" />
          <AdminStatCard icon={User} label="Drivers on map" value={liveDrivers.length} tone="purple" />
          <AdminStatCard
            icon={Navigation}
            label="GPS status"
            value={fleetLoading ? '…' : 'Live'}
            tone="emerald"
            hint="Stale if no update &gt; 5 min"
          />
        </div>
        <div className="map-legend-line">
          <span className="w-2 h-2 rounded-full bg-live live-pulse inline-block" />
          <span className="font-semibold text-ink">Live fleet &amp; driver GPS</span>
          <span className="text-mute hidden sm:inline">| Purple = driver, green/blue = vehicle</span>
          <button
            type="button"
            onClick={() => dispatch(fetchLiveFleet())}
            className="portal-link ml-auto"
          >
            Refresh now
          </button>
        </div>
        {fleetLoading && liveFleet.length === 0 && liveDrivers.length === 0 ? (
          <div className="rounded-2xl p-8 text-center text-sm text-mute min-h-[200px] flex items-center justify-center">
            Loading map positions…
          </div>
        ) : (
          <FleetMap
            vehicles={liveFleet}
            drivers={liveDrivers}
            defaultMapView={projectMapView}
            mapShellClassName="fleet-map-root--live"
            fitMode="fleet"
            showCitySearch
          />
        )}
        {!fleetLoading && liveFleet.length === 0 && liveDrivers.length === 0 && (
          <p className="text-xs text-slate-500 text-center">
            No GPS positions yet. Drivers appear after they report location from the mobile app, or when vehicles have
            coordinates on file.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="portal-page">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="portal-toast flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" /> {toastMessage}
        </div>
      )}

      <AdminSectionHeader
        icon={Compass}
        title="Dispatch console"
        subtitle="Assign fleet to trips. Register staff and drivers under Staff & drivers; register new vehicles under Vehicles."
      />

      <div className="portal-stat-strip">
        <AdminStatCard icon={Clock} label="All requests" value={requests.length} tone="brand" active={statusFilter === 'ALL'} onClick={() => setStatusFilter('ALL')} />
        <AdminStatCard icon={Clock} label="Pending" value={requests.filter((r) => r.status === 'PENDING').length} tone="amber" active={statusFilter === 'PENDING'} onClick={() => setStatusFilter('PENDING')} />
        <AdminStatCard icon={Car} label="Assigned" value={requests.filter((r) => r.status === 'ASSIGNED').length} tone="blue" active={statusFilter === 'ASSIGNED'} onClick={() => setStatusFilter('ASSIGNED')} />
        <AdminStatCard icon={Navigation} label="In transit" value={requests.filter((r) => r.status === 'IN_TRANSIT').length} tone="purple" active={statusFilter === 'IN_TRANSIT'} onClick={() => setStatusFilter('IN_TRANSIT')} />
        <AdminStatCard icon={CheckCircle} label="Completed" value={requests.filter((r) => r.status === 'COMPLETED').length} tone="emerald" active={statusFilter === 'COMPLETED'} onClick={() => setStatusFilter('COMPLETED')} />
      </div>

      <div className="portal-dispatch-split">
        <div className="portal-dispatch-inbox-col space-y-3 max-lg:border-r-0 max-lg:pr-0 max-lg:mb-6">
          <div className="flex items-center justify-between px-1">
            <span className="text-base font-bold text-ink flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand-600" /> Requests Inbox
            </span>
            <span className="text-[13px] text-mute">{filteredRequests.length} requests</span>
          </div>

          <div className="space-y-2.5 portal-dispatch-inbox overflow-y-auto pr-1">
            {loading && requests.length === 0 ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="glass-panel p-4 rounded-2xl border border-slate-200 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              ))
            ) : filteredRequests.length === 0 ? (
              <div className="glass-panel p-8 rounded-2xl text-center text-sm text-mute">
                No requests matching filter "{statusFilter}".
              </div>
            ) : (
              filteredRequests.map(req => {
                const isSelected = selectedRequest?.id === req.id;
                const isPersonal = req.trip_category === 'PERSONAL';

                return (
                  <button
                    type="button"
                    key={req.id}
                    onClick={() => handleSelectRequest(req)}
                    className={`dispatch-inbox-row block ${
                      isSelected ? 'dispatch-inbox-row-selected' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-ink text-left">
                        {req.staff?.full_name || 'Staff Member'}
                      </span>
                      <span className={`status-dot shrink-0 ${
                        req.status === 'PENDING'
                          ? 'status-live-text'
                          : req.status === 'ASSIGNED' || req.status === 'IN_TRANSIT'
                          ? 'text-brand-600'
                          : 'text-mute'
                      }`}>
                        {req.status}
                      </span>
                    </div>
                    <p className="text-[13px] text-mute truncate text-left mb-2">
                      {req.pickup_address} → {req.destination_address}
                    </p>
                    <div className="flex items-center justify-between text-xs text-mute gap-2">
                      <span className="flex items-center gap-2 min-w-0 truncate">
                        {isPersonal ? (
                          <span className="font-bold text-ext shrink-0">👤 Personal (Fuel Billed)</span>
                        ) : (
                          <span className="font-semibold shrink-0">🏢 Official</span>
                        )}
                        <span className="flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3" />
                          {new Date(req.scheduled_pickup_time || req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="shrink-0">{req.passengers_count} passenger(s)</span>
                      </span>
                      <span className="text-brand-600 font-bold flex items-center gap-0.5 shrink-0">
                        Inspect <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="portal-dispatch-inspector-col space-y-6 max-lg:pl-0 max-lg:pt-5">
          {selectedRequest ? (
            <div className="space-y-4">
              {/* Request Summary Card */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-300 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {selectedRequest.staff?.full_name || 'Staff Member'}
                      </h3>
                      {selectedRequest.trip_category === 'PERSONAL' ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          👤 Personal Trip (Fuel Cost Recoverable)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          🏢 Official Mission
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {selectedRequest.purpose || 'Logistics transportation request'}
                    </p>
                  </div>

                </div>

                {/* Personal Trip Warning */}
                {selectedRequest.trip_category === 'PERSONAL' && (
                  <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/30 text-xs text-purple-300 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>
                      <strong>Personal Use Notice:</strong> Fuel consumed will be automatically calculated upon trip completion and billed to this staff member's company liability ledger.
                    </span>
                  </div>
                )}

                {/* Route Pill */}
                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-400 block mb-0.5 font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-600" /> Pickup Location
                    </span>
                    <strong className="text-slate-800 font-mono">{selectedRequest.pickup_address}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5 font-medium flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-blue-400" /> Destination
                    </span>
                    <strong className="text-slate-800 font-mono">{selectedRequest.destination_address}</strong>
                  </div>
                </div>

                {getMovementCenterCoordinationNote(selectedRequest) ? (
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                    {getMovementCenterCoordinationNote(selectedRequest)}
                  </div>
                ) : null}

                {isPickupManual(selectedRequest) && selectedRequest.staff ? (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
                        <User className="w-3 h-3" /> Staff — confirm start location
                      </span>
                      <strong className="text-slate-900 text-sm block">{selectedRequest.staff.full_name}</strong>
                      <span className="text-slate-500 text-xs">{selectedRequest.pickup_address}</span>
                    </div>
                    {selectedRequest.staff.phone_number ? (
                      <a
                        href={`tel:${selectedRequest.staff.phone_number}`}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                      >
                        <Phone className="w-4 h-4" /> Call staff
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* Already Assigned Details with Reassign & Cancel Buttons */}
              {selectedRequest.status === 'ASSIGNED' && selectedRequest.assignment && (
                <div className="glass-panel p-4 rounded-2xl border border-blue-500/40 bg-blue-950/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-300 flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-blue-400" /> Active Trip Assignment
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={openReassignModal}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-all"
                      >
                        <RotateCcw className="w-3 h-3" /> Change Car / Driver
                      </button>
                      <button
                        onClick={handleCancelAssignment}
                        className="px-2.5 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1 border border-rose-500/30 transition-all"
                      >
                        <XCircle className="w-3 h-3" /> Cancel Assignment
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Assigned Vehicle</span>
                      <strong className="text-slate-800 font-mono text-sm block">{selectedRequest.assignment.vehicle?.plate_number}</strong>
                      <span className="text-slate-400 text-[11px]">{selectedRequest.assignment.vehicle?.make} {selectedRequest.assignment.vehicle?.model}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Assigned Driver</span>
                      <strong className="text-slate-900 text-sm block">{selectedRequest.assignment.driver?.full_name}</strong>
                      <span className="text-slate-400 text-[11px] font-mono">{selectedRequest.assignment.driver?.phone_number || 'Mobile driver'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Interactive Map with Route Pins */}
              <FleetMap
                vehicles={liveFleet}
                drivers={liveDrivers}
                selectedRequest={selectedRequest}
                highlightDriverId={selectedRequest?.assignment?.driver?.id}
                highlightVehicleId={selectedRequest?.assignment?.vehicle?.id}
                defaultMapView={projectMapView}
                fitMode="trip"
                height="320px"
                showCitySearch={false}
              />

              {selectedRequest.status === 'PENDING' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openAssignModal()}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md"
                  >
                    <Car className="w-4 h-4" /> Assign car &amp; driver
                  </button>
                  <p className="text-[11px] text-slate-500 w-full">
                    Staff ride stays <strong>pending</strong> until you assign a fleet car and driver.
                  </p>
                </div>
              )}

              {/* Intelligent Vehicle Recommendations */}
              {selectedRequest.status === 'PENDING' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-emerald-600" /> Suggested matches (pick car &amp; driver in Assign)
                    </span>
                    <span className="text-slate-400">
                      {recommendations?.eligibleCount || 0} Eligible Vehicle(s)
                    </span>
                  </div>

                  {loadingRecs ? (
                    <div className="glass-panel p-6 rounded-2xl text-center text-xs text-slate-400">
                      Evaluating fleet positions, operating shifts, and calculating route driving times...
                    </div>
                  ) : recommendations?.eligibleCount === 0 ? (
                    <div className="glass-panel p-6 rounded-2xl text-center space-y-3 border border-amber-200 bg-amber-50">
                      <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-700 flex items-center justify-center mx-auto">
                        <AlertCircle className="w-5 h-5" />
                      </div>
                      <div className="text-sm font-bold text-amber-800">
                        No Internal Fleet Vehicles Available for Requested Shift
                      </div>
                      <p className="text-xs text-slate-700 max-w-md mx-auto">
                        Vehicles may be busy, in repair, or on another shift. Free a car, register more fleet under Vehicles, or ask Logistics to update availability.
                      </p>
                    </div>
                  ) : recommendations?.recommendations?.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {recommendations.recommendations.map((rec, i) => {
                        const isTop = i === 0 && rec.eligibility.is_eligible;
                        return (
                          <div
                            key={rec.vehicle.id}
                            className={`glass-panel p-4 rounded-2xl border transition-all ${
                              isTop
                                ? 'border-emerald-500/60 bg-emerald-950/20 shadow-lg shadow-emerald-950/30 ring-1 ring-emerald-500/40'
                                : rec.eligibility.is_eligible
                                ? 'border-slate-200 hover:border-slate-300'
                                : 'border-slate-200/40 opacity-50'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="flex items-center gap-1.5 mb-1">
                                  {isTop && (
                                    <span className="bg-emerald-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider inline-block">
                                      ★ Best Match
                                    </span>
                                  )}
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {rec.vehicle.shift_type === 'NIGHT_SHIFT' ? '🌙 Night Shift' :
                                     rec.vehicle.shift_type === 'WEEKEND' ? '📅 Weekend Duty' :
                                     rec.vehicle.shift_type === 'ALL_HOURS' ? '⚡ 24/7 All Hours' : '☀️ Normal Day'}
                                  </span>
                                </div>
                                <h5 className="font-bold text-slate-900 text-sm">{rec.vehicle.plate_number}</h5>
                                <p className="text-xs text-slate-400">{rec.vehicle.make} {rec.vehicle.model}</p>
                              </div>
                              <div className="text-right">
                                <div className="text-xs font-extrabold text-emerald-600 font-mono">
                                  ~{rec.routing.estimated_driving_duration_mins} mins
                                </div>
                                <div className="text-[10px] text-slate-500">{rec.routing.distance_to_pickup_km} km away</div>
                              </div>
                            </div>

                            <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                              <span className="text-slate-700">
                                Driver: <strong className="text-slate-900">{rec.driver?.full_name || 'Assigned Driver'}</strong>
                              </span>

                              {rec.eligibility.is_eligible ? (
                                <button
                                  type="button"
                                  onClick={() => openAssignModal(rec)}
                                  className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                                >
                                  Use in Assign <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span className="text-[10px] text-rose-400 font-medium truncate max-w-[150px]" title={rec.eligibility.checks?.shiftMismatchReason}>
                                  {rec.eligibility.checks?.shiftMismatchReason || 'Conflict / Busy'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="glass-panel p-6 rounded-2xl text-center text-xs text-amber-800 border border-amber-200">
                      No internal vehicles are registered.
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel p-12 rounded-2xl text-center space-y-3 py-[70px]">
              <h3 className="text-[17px] font-bold text-ink">Select a Movement Request</h3>
              <p className="text-sm text-mute max-w-[380px] mx-auto font-medium">
                Select any incoming request from the inbox to inspect pickup and destination on the map and view auto-ranked vehicle recommendations.
              </p>
            </div>
          )}
        </div>
      </div>

      {showAssignModal && selectedRequest && (
        <div className="portal-modal-backdrop fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-2xl w-full max-w-md border border-emerald-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Car className="w-5 h-5 text-emerald-600" /> Assign fleet to request
            </h3>
            <p className="text-xs text-slate-500">
              Choose <strong>one vehicle</strong> and <strong>one driver</strong> for {selectedRequest.request_code || selectedRequest.id}.
            </p>
            <form onSubmit={handleConfirmAssign} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-700 block mb-1 font-medium">Vehicle *</label>
                <select
                  required
                  value={assignForm.vehicle_id}
                  onChange={(e) => setAssignForm({ ...assignForm, vehicle_id: e.target.value })}
                  className="portal-field"
                >
                  <option value="">Select car…</option>
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plate_number} — {v.make} {v.model}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-700 block mb-1 font-medium">Driver *</label>
                <select
                  required
                  value={assignForm.driver_id}
                  onChange={(e) => setAssignForm({ ...assignForm, driver_id: e.target.value })}
                  className="portal-field"
                >
                  <option value="">Select driver…</option>
                  {availableDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name || d.user?.full_name || d.id}
                      {d.assigned_vehicle?.plate_number ? ` (${d.assigned_vehicle.plate_number})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-700 block mb-1 font-medium">Notes</label>
                <input
                  type="text"
                  value={assignForm.notes}
                  onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
                  className="portal-field"
                  placeholder="Optional dispatch note"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignSaving}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-60"
                >
                  {assignSaving ? 'Assigning…' : 'Confirm assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reassign Vehicle / Driver */}
      {showReassignModal && (
        <div className="portal-modal-backdrop fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-2xl w-full max-w-md border border-blue-500/40 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-blue-400" /> Reassign Vehicle or Driver
            </h3>
            <p className="text-xs text-slate-400">
              Change the assigned vehicle, driver, or both without cancelling the trip request.
            </p>
            <form onSubmit={handleConfirmReassign} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-700 block mb-1 font-medium">Select Vehicle</label>
                <select
                  value={reassignForm.vehicle_id}
                  onChange={e => setReassignForm({ ...reassignForm, vehicle_id: e.target.value })}
                  className="portal-field font-mono"
                >
                  <option value="">Keep currently assigned vehicle</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.plate_number} — {v.make} {v.model} ({v.operational_status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-700 block mb-1 font-medium">Select Driver</label>
                <select
                  value={reassignForm.driver_id}
                  onChange={e => setReassignForm({ ...reassignForm, driver_id: e.target.value })}
                  className="portal-field font-medium"
                >
                  <option value="">Keep currently assigned driver</option>
                  {drivers.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.availability_status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-700 block mb-1 font-medium">Reassignment Reason</label>
                <input
                  type="text"
                  required
                  value={reassignForm.reason}
                  onChange={e => setReassignForm({ ...reassignForm, reason: e.target.value })}
                  className="portal-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReassignModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                >
                  Confirm Reassignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

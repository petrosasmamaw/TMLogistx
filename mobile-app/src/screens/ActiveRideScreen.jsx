import React, { useState, useEffect } from 'react';
import useStaffActiveTrip from '../hooks/useStaffActiveTrip';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import {
  cancelTrip,
  clearActiveTrip,
  updateTripStatus,
  refreshStaffTrips
} from '../store/tripSlice';
import { colors } from '../theme/colors';
import { useTranslation } from '../i18n';
import StatusBadge from '../components/StatusBadge';
import TripLiveMap from '../components/TripLiveMap';
import apiClient from '../api/client';
import AnimatedTripCard from '../components/AnimatedTripCard';
import { Ionicons } from '@expo/vector-icons';
import { ActiveRideSkeleton } from '../components/Skeleton';
import { formatDistanceDisplay } from '../utils/geo';
import { getCoordinationMessage } from '../utils/tripLocationRules';
import InfoRow from '../components/ui/InfoRow';
import TripContactCard from '../components/TripContactCard';
import RideMapScreen from '../components/RideMapScreen';
import { MapStaffStatusOverlay } from '../components/MapTripStatusOverlay';
import PageShell from '../components/PageShell';
import StaffActiveEmptyState from '../components/StaffActiveEmptyState';
import { useSheetBanner } from '../context/SheetBannerContext';

export const ActiveRideScreen = ({ onNavigateToRequest }) => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const activeTrip = useStaffActiveTrip();
  const staffLoading = useSelector((state) => state.trips.loading);
  const hasLoadedStaffTrips = useSelector((state) => state.trips.hasLoadedStaffTrips);
  const terminalStatuses = new Set(['COMPLETED', 'CANCELLED', 'REJECTED']);
  const gps = useSelector((state) => state.gps.currentLocation);
  const sheetBanner = useSheetBanner();

  const liveTrip = activeTrip;

  const displayTrip =
    liveTrip && !terminalStatuses.has(String(liveTrip.status || '').toUpperCase())
      ? liveTrip
      : null;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCancelTrip = () => {
    Alert.alert(
      'Cancel Movement Request',
      'Are you sure you want to cancel this trip? The vehicle and driver will be released back to the fleet pool.',
      [
        { text: 'Keep Trip', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSubmitting(true);
              if (liveTrip?.id) {
                await apiClient.cancelMyRequest(liveTrip.id, 'Cancelled by passenger on mobile');
              }
              dispatch(cancelTrip(liveTrip.id));
              dispatch(clearActiveTrip());
              Alert.alert('Trip Cancelled', 'Your request has been cancelled.');
            } catch (err) {
              Alert.alert('Error', err.message || 'Could not cancel trip');
            } finally {
              setIsSubmitting(false);
            }
          }
        }
      ]
    );
  };

  const refreshActiveTrip = async (silent = true) => {
    try {
      await dispatch(refreshStaffTrips({ silent })).unwrap();
    } catch {
      /* keep current trip in store */
    }
  };

  const handleStartFleetMeter = async () => {
    try {
      setIsSubmitting(true);
      const lat = gps.latitude || liveTrip.pickup_latitude;
      const lng = gps.longitude || liveTrip.pickup_longitude;
      await apiClient.startFleetMeter(liveTrip.id, lat, lng);
      dispatch(updateTripStatus({ tripId: liveTrip.id, status: 'IN_TRANSIT' }));
      await refreshActiveTrip();
      Alert.alert('Trip started', 'Distance counter is running from your pickup point.');
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not start counter');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndFleetMeter = async () => {
    try {
      setIsSubmitting(true);
      const lat = gps.latitude || liveTrip.destination_latitude;
      const lng = gps.longitude || liveTrip.destination_longitude;
      const res = await apiClient.completeFleetMeter(liveTrip.id, lat, lng);
      const km = res.data?.assignment?.actual_distance_km;
      dispatch(updateTripStatus({ tripId: liveTrip.id, status: 'COMPLETED' }));
      await refreshActiveTrip();
      Alert.alert('Trip completed', km ? `Recorded distance: ${km} km` : 'Distance recorded.');
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not end trip');
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToRequestPage = () => {
    if (typeof onNavigateToRequest === 'function') {
      onNavigateToRequest();
    }
  };

  if (!displayTrip && (!hasLoadedStaffTrips || staffLoading)) {
    return <ActiveRideSkeleton />;
  }

  if (!displayTrip) {
    const endedTrip =
      liveTrip && terminalStatuses.has(String(liveTrip.status || '').toUpperCase()) ? liveTrip : null;
    return (
      <PageShell contentKey="active-empty" banner={sheetBanner}>
        <StaffActiveEmptyState
          variant={endedTrip ? 'completed' : 'idle'}
          title={endedTrip ? 'Trip completed' : t('noActiveRide')}
          description={
            endedTrip
              ? `${endedTrip.request_number || endedTrip.request_code || 'Your ride'} is finished. Open the Request tab to book another movement.`
              : t('noActiveRideDesc')
          }
          ctaLabel={`${t('tabRequest')} — ${t('requestRide')}`}
          onPress={goToRequestPage}
        />
      </PageShell>
    );
  }

  const trip = displayTrip;

  const mapPickupLat = trip.pickup_latitude;
  const mapPickupLng = trip.pickup_longitude;
  const awaitingFleet =
    trip.status === 'EXTERNAL_AUTHORIZED' ||
    (['ASSIGNED', 'ACCEPTED'].includes(trip.status) && !trip.assigned_driver_name);

  return (
    <RideMapScreen
      contentKey={`active-${trip.id}`}
      mapFlex={0.54}
      banner={sheetBanner}
      map={
        <>
          <TripLiveMap
            mode="staff"
            fillContainer
            showChrome={false}
            alwaysShow
            tripStatus={trip.status}
            trip={trip}
            pickupLat={mapPickupLat}
            pickupLng={mapPickupLng}
            destLat={trip.destination_latitude}
            destLng={trip.destination_longitude}
            driverLat={trip.assigned_driver_latitude}
            driverLng={trip.assigned_driver_longitude}
            staffLat={gps.latitude}
            staffLng={gps.longitude}
            speedKmh={gps.speedKmh}
            heading={gps.heading}
            etaMinutes={trip.eta_minutes || 8}
            distanceKm={formatDistanceDisplay(trip)}
          />
          <MapStaffStatusOverlay
            status={trip.status}
            requestLabel={trip.request_number || trip.request_code}
          />
        </>
      }
    >
      <View style={styles.content}>
      {/* Title & Request Number Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.requestNum}>{trip.request_number || trip.request_code}</Text>
          <Text style={styles.projectText}>{trip.project_name || 'Addis Ababa Urban Mobility'}</Text>
        </View>
      </View>

      {trip.status === 'PENDING' && (
        <View style={styles.pendingCard}>
          <Text style={styles.pendingTitle}>Waiting for coordinator</Text>
          <Text style={styles.pendingDesc}>
            Your request was sent to the Logistics Coordinator and Movement Officer. You will get an alert when a fleet vehicle and driver are assigned.
          </Text>
        </View>
      )}

      {awaitingFleet && trip.status !== 'PENDING' && (
        <View style={styles.pendingCard}>
          <Text style={styles.pendingTitle}>Fleet assignment in progress</Text>
          <Text style={styles.pendingDesc}>
            Coordinators are matching your trip to an available driver and vehicle. You will be notified when they are on the way.
          </Text>
        </View>
      )}

      {/* Internal Fleet Driver Card */}
      {trip.assigned_driver_name && (
        <View style={styles.comingCard}>
          <View style={styles.comingBanner}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="car-sport-outline" size={18} color={colors.amber} />
              <Text style={styles.comingHeading}>YOUR CAR IS COMING</Text>
            </View>
            <View style={styles.etaPill}>
              <Text style={styles.etaPillText}>ETA ~ {trip.eta_minutes || 8} mins</Text>
            </View>
          </View>

          {/* Vehicle Information */}
          <View style={styles.vehRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.vehTitle}>{trip.assigned_vehicle_model || 'Fleet vehicle'}</Text>
              <Text style={styles.vehSub}>Assigned fleet</Text>
            </View>
            <View style={styles.plateBadge}>
              <Text style={styles.plateBadgeText}>{trip.assigned_vehicle_plate || '—'}</Text>
            </View>
          </View>

          <TripContactCard
            title="Your driver"
            name={trip.assigned_driver_name}
            phone={trip.assigned_driver_phone}
            avatarUrl={trip.assigned_driver_avatar_url}
            vehiclePlate={trip.assigned_vehicle_plate}
            vehicleModel={trip.assigned_vehicle_model}
          />

          {/* Cancel Request Button for Staff */}
          {trip.status === 'ASSIGNED' && (
            <TouchableOpacity style={styles.cancelRequestBtn} onPress={handleCancelTrip}>
              <View style={styles.btnIconRow}>
                <Ionicons name="close-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.cancelRequestBtnText}>Cancel Movement Request</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      )}

      {getCoordinationMessage(trip, 'staff') ? (
        <View style={styles.coordBanner}>
          <Text style={styles.coordBannerText}>{getCoordinationMessage(trip, 'staff')}</Text>
        </View>
      ) : null}

      <InfoRow dot="pickup" caption="Pickup" value={trip.pickup_location} />
      <InfoRow dot="destination" caption="Destination" value={trip.destination_location} />
      </View>
    </RideMapScreen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  content: {
    paddingBottom: 8,
  },
  coordBanner: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.borderSecondary,
  },
  coordBannerText: {
    color: colors.mute,
    fontSize: 12,
    lineHeight: 17,
  },
  fleetMeterCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderPrimary,
    padding: 16,
    marginBottom: 12,
  },
  fleetMeterTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  fleetMeterHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  requestNum: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  projectText: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  // UBER / RIDE AUTHORIZED CARD
  uberCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.amber,
    marginBottom: 14,
  },
  uberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  uberIcon: {
    marginRight: 0,
  },
  btnIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dispatchedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  uberTitle: {
    color: colors.amber,
    fontSize: 16,
    fontWeight: '900',
  },
  uberProvider: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  uberNotice: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  quickHailRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  hailBtn: {
    flex: 1,
    backgroundColor: colors.bgTertiary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSecondary,
  },
  hailBtnText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  hailAppBtn: {
    flex: 1,
    backgroundColor: colors.bgTertiary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSecondary,
  },
  hailAppBtnText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  startRideSection: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.borderPrimary,
  },
  stepInstruction: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  startRideBtn: {
    backgroundColor: colors.amber,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  startRideBtnText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  // IN TRANSIT CARD
  inTransitCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.amber,
    marginBottom: 14,
  },
  inTransitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  livePulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.amber,
    marginRight: 6,
  },
  inTransitTitle: {
    color: colors.amber,
    fontSize: 14,
    fontWeight: '900',
    flex: 1,
  },
  timerText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  inTransitSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 14,
  },
  endRideBtn: {
    backgroundColor: colors.danger,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  endRideBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  // FARE INPUT BOX
  fareInputBox: {
    backgroundColor: colors.bgTertiary,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderSecondary,
  },
  farePromptHeading: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: colors.success,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  distanceBadgeLabel: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '700',
  },
  distanceBadgeValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '900',
    fontFamily: 'monospace',
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: colors.bgInput,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.borderPrimary,
  },
  submitExpenseBtn: {
    backgroundColor: colors.success,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  submitExpenseBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
  // COMPLETED SUMMARY CARD
  completedCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.success,
    marginBottom: 12,
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  completedIcon: {
    fontSize: 20,
    color: colors.success,
    fontWeight: '900',
  },
  completedTitle: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '800',
  },
  completedSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  completedGrid: {
    flexDirection: 'row',
    backgroundColor: colors.bgSecondary,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  completedCol: {
    flex: 1,
  },
  colLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  colValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'monospace',
    marginTop: 2,
  },
  colValueFare: {
    color: colors.amber,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  receiptNoteText: {
    color: colors.textMuted,
    fontSize: 11,
    fontStyle: 'italic',
  },
  stepperCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderSecondary,
    marginBottom: 6,
  },
  sectionHeading: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  driverCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderSecondary,
    marginBottom: 10,
  },
  driverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverAvatarText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '900',
  },
  driverName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  vehicleModel: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  plateTag: {
    backgroundColor: colors.bgTertiary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.borderPrimary,
  },
  plateTagText: {
    color: colors.amber,
    fontSize: 10,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successMuted,
    borderWidth: 1,
    borderColor: colors.success,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  callBtnText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '800',
  },
  routeCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderSecondary,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pointGreenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
  },
  pointRedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
  },
  routeLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  routeValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  routeDivider: {
    height: 1,
    backgroundColor: colors.borderPrimary,
    marginVertical: 10,
    marginLeft: 22,
  },
  pendingCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    marginBottom: 16,
  },
  pendingTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  pendingDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  comingCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 16,
  },
  comingBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPrimary,
    marginBottom: 12,
  },
  comingHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brandPrimary,
    letterSpacing: 0.5,
  },
  etaPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  etaPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.emerald,
  },
  vehRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPrimary,
  },
  vehTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  vehSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  plateBadge: {
    backgroundColor: colors.bgPrimary,
    borderWidth: 1.5,
    borderColor: colors.borderPrimary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  plateBadgeText: {
    fontFamily: 'monospace',
    fontWeight: '800',
    fontSize: 12,
    color: colors.textPrimary,
  },
  ratingText: {
    fontSize: 12,
    color: colors.amber,
    fontWeight: '700',
  },
  driverSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  cancelRequestBtn: {
    marginTop: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  cancelRequestBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.rose,
  },
  dispatchedTaxiCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    marginTop: 8,
    marginBottom: 12,
  },
  dispatchedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dispatchedTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.amber,
    letterSpacing: 0.3,
  },
  providerBadge: {
    backgroundColor: colors.amberMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  providerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.amber,
  },
  dispatchedDetailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dispatchedCol: {
    flex: 1,
  },
  dispatchedLabel: {
    fontSize: 9,
    color: colors.textMuted,
    fontWeight: '700',
  },
  dispatchedVal: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  directCallTaxiBtn: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  directCallTaxiBtnText: {
    color: colors.emerald,
    fontSize: 12,
    fontWeight: '700',
  },
  bookingRefText: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 6,
    fontStyle: 'italic',
  },
});

export default ActiveRideScreen;

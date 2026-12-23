// Gate-In form (full screen) – used by Vehicle Entry and Arrived at Factory.
// mode 'arrived' → gateIn on the driver's trip · mode 'direct' → gateEntry creates the trip.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import { FormScreen, SelectField } from '../../../../components/FormScreen';
import {
  SectionCard,
  PrimaryButton,
} from '../../../../components/Workflow/WorkflowUI';
import { gateIn, gateEntry, editTripStep } from '../../../../api/trips';
import {
  getCompanies,
  getCustomers,
  getVendors,
  getGateDrivers,
} from '../../../../api/masters';
import {
  MOVEMENT_OPTIONS,
  formatGateTime,
  movementLabel,
  fmtDistance,
  fmtTravelTime,
} from '../../../../utils/gateTrip';
import usePhotoUpload from '../../../../hooks/usePhotoUpload';
import PhotoField, {
  photoBlocksSubmit,
  photoButtonLabel,
} from '../../../../components/PhotoField/PhotoField';
import {
  GATE_WAIT_LIMIT,
  fmtDur,
  minsSince,
  toast,
} from '../../../../utils/workflow';

const MOVEMENT_SELECT = MOVEMENT_OPTIONS.map(m => ({
  id: m.value,
  label: m.label,
  sublabel: 'Movement Category',
}));

const GateInFormScreen = ({ navigation, route }) => {
  const p = route?.params || {};
  const isDirect = p.mode === 'direct';
  // 'edit' = correct a Gate-In already done (until the Transport Manager assigns)
  const isEdit = p.mode === 'edit';

  const [companies, setCompanies] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [mastersLoading, setMastersLoading] = useState(true);

  const [driverId, setDriverId] = useState(p.driverId || '');
  const [driverName, setDriverName] = useState(p.driverName || '');
  const [companyId, setCompanyId] = useState(p.companyId || '');
  const [customerId, setCustomerId] = useState(p.customerId || '');
  const [vendorId, setVendorId] = useState(p.vendorId || '');
  const [movement, setMovement] = useState(p.movement || '');
  // Optional gate photo – uploads as soon as it is picked
  const photo = usePhotoUpload();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const [companyRes, customerRes, vendorRes, driverRes] = await Promise.all([
        getCompanies(),
        getCustomers(),
        getVendors(),
        isDirect ? getGateDrivers() : Promise.resolve(null),
      ]);
      if (companyRes?.success) {
        setCompanies(Array.isArray(companyRes.data) ? companyRes.data : []);
      }
      if (customerRes?.success) {
        setCustomers(Array.isArray(customerRes.data) ? customerRes.data : []);
      }
      if (vendorRes?.success) {
        setVendors(Array.isArray(vendorRes.data) ? vendorRes.data : []);
      }
      if (driverRes?.success) {
        setDrivers(Array.isArray(driverRes.data) ? driverRes.data : []);
      }
      setMastersLoading(false);
    })();
  }, [isDirect]);

  const companyOptions = useMemo(
    () =>
      companies.map(c => ({
        id: c.id,
        label: c.companyName || c.companyCode || 'Company',
        sublabel: c.companyCode || 'Company',
      })),
    [companies],
  );
  const customerOptions = useMemo(
    () =>
      customers.map(c => ({
        id: c.id,
        label: c.partyName || c.partyCode || 'Customer',
        sublabel:
          [
            c.mobileNumber ? `Mobile ${c.mobileNumber}` : '',
            c.distance ? `Distance ${fmtDistance(c.distance)}` : '',
            c.travelTime ? `Time ${fmtTravelTime(c.travelTime)}` : '',
          ]
            .filter(Boolean)
            .join(' • ') || 'Customer',
        distance: c.distance || '',
        travelTime: c.travelTime || '',
      })),
    [customers],
  );
  
  const vendorOptions = useMemo(
    () =>
      vendors.map(v => ({
        id: v.id,
        label: v.vendorName || v.vendorCode || 'Supplier',
        sublabel: v.mobile ? `Mobile ${v.mobile}` : 'Supplier',
      })),
    [vendors],
  );
  const driverOptions = useMemo(
    () =>
      drivers
        .filter(d => !d.busyTrip)
        .map(d => ({
          id: d.id,
          label: d.name,
          sublabel: d.phone ? `Mobile ${d.phone}` : 'Driver',
        })),
    [drivers],
  );

  const companyName = companyOptions.find(c => c.id === companyId)?.label || '';
  const customerName =
    customerOptions.find(c => c.id === customerId)?.label || '';
  // Customer master distance – saved on the trip by the server at gate-in
  const selCustomer =
    movement === 'OUTLOADING'
      ? customerOptions.find(c => c.id === customerId)
      : null;
  const customerDistance = selCustomer?.distance || '';
  const customerTravelTime = selCustomer?.travelTime || '';

  const waitMins = p.arrivedAt
    ? minsSince(new Date(p.arrivedAt).getTime())
    : null;

  const goBack = useCallback(() => {
    if (submitting) return;
    navigation.goBack();
  }, [navigation, submitting]);

  const handleConfirm = async () => {
    if (submitting) return;
    if (isDirect && !driverId) {
      return Alert.alert('Driver Required', 'Please select the driver first.');
    }
    if (!companyId) {
      return Alert.alert('Company Required', 'Please select a company first.');
    }
    if (!movement) {
      return Alert.alert(
        'Movement Required',
        'Please select a movement category.',
      );
    }
    // Validate movement-specific party field
    if (movement === 'INLOADING' && !vendorId) {
      return Alert.alert(
        'Supplier Required',
        'Please select a supplier for inward trips.',
      );
    }
    if (movement === 'OUTLOADING' && !customerId) {
      return Alert.alert(
        'Customer Required',
        'Please select a customer for outward trips.',
      );
    }
    if (photoBlocksSubmit(photo, false)) {
      return toast('Wait for the photo upload, or remove it');
    }

    setSubmitting(true);
    try {
      // Photo is optional: already uploaded when it was picked
      const gateInPhoto = photo.ready ? photo.url : null;

      // Build request object based on movement type
      const common = {
        companyId,
        movementCategory: movement,
        ...(gateInPhoto ? { gateInPhoto } : {}),
      };

      // Add party ID based on movement type
      if (movement === 'INLOADING') {
        common.vendorId = vendorId;
      } else {
        common.customerId = customerId;
      }

      if (isEdit) {
        // Send only what changed; the server logs before → after
        const original = {
          companyId: p.companyId,
          customerId: p.customerId,
          vendorId: p.vendorId,
          movementCategory: p.movement,
        };
        const current = { companyId, customerId, vendorId, movementCategory: movement };
        const changes = Object.fromEntries(
          Object.entries(current).filter(([k, v]) => v !== original[k]),
        );
        if (gateInPhoto) changes.gateInPhoto = gateInPhoto;
        if (!Object.keys(changes).length) {
          toast('No changes · कोई बदलाव नहीं');
          return;
        }
        const res = await editTripStep({
          tripId: p.tripId,
          step: 'GATE_IN',
          ...changes,
        });
        if (!res.success) {
          Alert.alert('Update Failed', res.message || 'Please try again.');
          return;
        }
        toast('Gate-In updated · गेट-इन बदला गया');
        navigation.goBack();
        return;
      }

      const result = isDirect
        ? await gateEntry({ ...common, vehicleId: p.vehicleId, driverId })
        : await gateIn({ ...common, tripId: p.tripId });

      if (!result.success) {
        Alert.alert('Gate-In Failed', result.message || 'Please try again.');
        return;
      }

      const vehicle = {
        id: p.tripId || p.vehicleId,
        number: p.number,
        type: p.type || 'Truck',
        driver: driverName || '-',
        tripNumber: result.data?.tripNumber || p.tripNumber || '',
        company: companyName || '-',
        customer: movement === 'INLOADING' ? (vendorOptions.find(v => v.id === vendorId)?.label || '-') : customerName || '-',
        location: movement === 'INLOADING' ? (vendorOptions.find(v => v.id === vendorId)?.label || '-') : customerName,
        movementCategory: movement,
        movementLabel: movementLabel(movement),
      };

      toast(`${vehicle.number} gate-in complete`);
      const now = new Date();
      // Replace the form so Back from confirmation returns to the list
      navigation.replace('EntryConfirmation', {
        vehicle,
        vehicles: [vehicle],
        count: 1,
        entryTime: now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        entryDate: now.toLocaleDateString([], {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || photoBlocksSubmit(photo, false);

  const details = [
    ['account', 'Driver', driverName || '-'],
    ['identifier', 'Trip No', p.tripNumber || 'New trip on confirm'],
    ['truck', 'Vehicle Type', p.type || '-'],
    ...(movement === 'OUTLOADING' && customerId
      ? [
          [
            'map-marker-distance',
            'Distance',
            customerDistance ? fmtDistance(customerDistance) : 'Not set in Customer master',
          ],
          [
            'timer-outline',
            'Travel Time',
            customerTravelTime ? fmtTravelTime(customerTravelTime) : 'Not set in Customer master',
          ],
        ]
      : []),
    ...(p.arrivedAt
      ? [
          [
            'clock-outline',
            'Arrived',
            `${formatGateTime(p.arrivedAt)} (${fmtDur(waitMins)} ago)`,
            waitMins > GATE_WAIT_LIMIT,
          ],
        ]
      : []),
  ];

  return (
    <FormScreen
      navigation={navigation}
      title={isEdit ? 'Edit Gate-In' : 'Gate-In Entry'}
      onBack={goBack}
      footer={
        <PrimaryButton
          label={
            submitting
              ? 'Saving...'
              : photoButtonLabel(
                  photo,
                  false,
                  isEdit ? 'Save changes · सेव करें' : 'Confirm Entry',
                )
          }
          icon="check-circle-outline"
          onPress={handleConfirm}
          disabled={busy}
        />
      }
    >
      {/* Vehicle summary */}
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons
            name="truck-outline"
            size={26}
            color={colors.primary}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.heroNo}>{p.number || '-'}</Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            {p.tripNumber ? `${p.tripNumber} • ` : ''}
            {p.type || 'Vehicle'}
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isEdit
                ? colors.accent
                : isDirect
                ? colors.success
                : colors.warning,
            },
          ]}
        >
          <Text style={styles.badgeText}>
            {isEdit ? 'Editing' : isDirect ? 'Direct Entry' : 'Arrived'}
          </Text>
        </View>
      </View>

      <SectionCard title="Entry Details" icon="clipboard-text-outline">
        {mastersLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}

        {isDirect ? (
          <SelectField
            label="Driver"
            required
            icon="account"
            value={driverId}
            displayValue={driverName}
            placeholder="Select Driver"
            options={driverOptions}
            emptyText="No free driver. All active drivers are on a trip."
            onSelect={o => {
              setDriverId(o.id);
              setDriverName(o.label);
            }}
          />
        ) : null}

        <SelectField
          label="Company"
          required
          icon="factory"
          value={companyId}
          placeholder="Select Company"
          options={companyOptions}
          onSelect={o => setCompanyId(o.id)}
        />
        <SelectField
          label="Movement Category"
          required
          icon="swap-horizontal"
          value={movement}
          placeholder="Select Movement Category"
          options={MOVEMENT_SELECT}
          onSelect={o => setMovement(o.id)}
        />
        <SelectField
          label={movement === 'INLOADING' ? 'Supplier' : 'Customer'}
          required
          icon={movement === 'INLOADING' ? 'truck-delivery-outline' : 'account-tie-outline'}
          value={movement === 'INLOADING' ? vendorId : customerId}
          placeholder={movement === 'INLOADING' ? 'Select Supplier' : 'Select Customer'}
          options={movement === 'INLOADING' ? vendorOptions : customerOptions}
          emptyText={movement === 'INLOADING' ? 'No suppliers available' : 'No customers available'}
          onSelect={(o) => {
            if (movement === 'INLOADING') {
              setVendorId(o.id);
              setCustomerId('');
            } else {
              setCustomerId(o.id);
              setVendorId('');
            }
          }}
        />

        <PhotoField
          photo={photo}
          label={isEdit ? 'New Gate-In photo (only to replace)' : 'Gate-In Photo'}
          title="Gate Photo"
          placeholder="Capture / upload gate photo"
          disabled={submitting}
        />
      </SectionCard>

      <SectionCard title="Trip Info" icon="information-outline" tone="blue">
        {details.map(([icon, label, value, danger]) => (
          <View key={label} style={styles.dRow}>
            <MaterialCommunityIcons
              name={icon}
              size={16}
              color={colors.textSecondary}
            />
            <Text style={styles.dLbl}>{label}</Text>
            <Text
              style={[styles.dVal, danger && { color: colors.danger }]}
              numberOfLines={1}
            >
              {value}
            </Text>
          </View>
        ))}
      </SectionCard>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.cardColor,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNo: { fontSize: 18, fontWeight: '800', color: colors.TitleColor },
  heroMeta: { fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.textInverse },
  loader: { paddingVertical: 6 },
  dRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  dLbl: { width: 92, fontSize: 12.5, color: colors.textSecondary },
  dVal: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.TitleColor,
  },
});

export default GateInFormScreen;

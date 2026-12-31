// Gate – Vehicle / Driver Registration (3 steps, one screen).
// 1 Vehicle     : registration no., vehicle type (+ model, optional).
//                 Availability / operational status are not asked: the server
//                 saves a new vehicle as Available + Active.
// 2 Transporter : type (Own / Rental / Private) → its transporters; not in the
//                 list → add it here. Vehicle ownership = transporter type.
//                 Private → tabs Customer (outward) / Supplier (inward): pick or
//                 add one (or both). Both are saved on the vehicle and come
//                 pre-selected at gate entry.
// 3 Driver      : new driver (admin Driver master required fields) or an existing one.
// Saved in one call: POST /gate-registration → vehicle + driver assigned to each other,
// visible in admin with nothing left to fill. Then back to Vehicle Entry.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../../../themes/colors';
import {
  INPUT_HEIGHT,
  INPUT_RADIUS,
  INPUT_FONT_SIZE,
  INPUT_PADDING_H,
} from '../../../../themes/metrics';
import { FormScreen, SelectField } from '../../../../components/FormScreen';
import { PrimaryButton, GhostButton, InfoNote } from '../../../../components/Workflow/WorkflowUI';
import { DateField } from '../../../../components/Formparts';
import { getGateDrivers, getCustomers, getVendors } from '../../../../api/masters';
import QuickAddCustomer from '../../../../components/QuickAdd/QuickAddCustomer';
import QuickAddSupplier from '../../../../components/QuickAdd/QuickAddSupplier';
import {
  getRegistrationOptions,
  getGateTransporters,
  addGateTransporter,
  registerVehicleAndDriver,
} from '../../../../api/gateRegistration';
import { toast } from '../../../../utils/workflow';

const GREEN = colors.success;
const STEPS = [
  { label: 'Vehicle', title: 'Vehicle Details', sub: 'Add your vehicle information', icon: 'truck-outline' },
  { label: 'Transporter', title: 'Transporter', sub: 'Who owns or runs this vehicle', icon: 'domain' },
  { label: 'Driver', title: 'Driver Details', sub: 'Add or pick the driver for this vehicle', icon: 'account-tie-outline' },
];
const TRANSPORTER_TYPES = [
  { id: 'Own', icon: 'home-city-outline', sub: 'Company vehicle' },
  { id: 'Rental', icon: 'key-outline', sub: 'On rent' },
  { id: 'Private', icon: 'account-outline', sub: 'Private owner' },
];
const DEFAULT_OPTIONS = {
  vehicleTypes: ['Truck', 'Trailer', 'Tempo', 'Pickup', 'Container', 'Tanker', 'Bus', 'Van', 'Other'],
};
const GENDERS = [
  { id: 'MALE', label: 'Male' },
  { id: 'FEMALE', label: 'Female' },
  { id: 'OTHER', label: 'Other' },
];
const MOBILE_RE = /^\+?\d{10,15}$/;
const REG_RE = /^[A-Z0-9][A-Z0-9 -]{3,19}$/;

const ymd = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ── Step header: numbered circles joined by lines, labels below ── */
const StepHeader = ({ step, onPick }) => (
  <View style={styles.stepper}>
    {STEPS.map((s, i) => {
      const n = i + 1;
      const active = step === n;
      const done = step > n;
      return (
        <React.Fragment key={s.label}>
          {i > 0 ? <View style={[styles.stepLine, step >= n && styles.stepLineOn]} /> : null}
          <TouchableOpacity
            style={styles.stepCol}
            activeOpacity={0.7}
            disabled={!done}
            onPress={() => onPick(n)}
            accessibilityLabel={`Step ${n}: ${s.label}`}
          >
            <View
              style={[
                styles.stepCircle,
                active && styles.stepCircleActive,
                done && styles.stepCircleDone,
              ]}
            >
              {done ? (
                <MaterialCommunityIcons name="check" size={16} color={colors.textInverse} />
              ) : (
                <Text style={[styles.stepNum, active && styles.stepNumActive]}>{n}</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, (active || done) && styles.stepLabelOn]} numberOfLines={1}>
              {s.label}
            </Text>
          </TouchableOpacity>
        </React.Fragment>
      );
    })}
  </View>
);

/* ── Card with big icon tile + title + subtitle ── */
const StepCard = ({ icon, title, sub, children }) => (
  <View style={styles.card}>
    <View style={styles.cardHead}>
      <View style={styles.cardIcon}>
        <MaterialCommunityIcons name={icon} size={22} color={GREEN} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>{sub}</Text>
      </View>
    </View>
    {children}
  </View>
);

/* ── Text input with a left icon ── */
const IconField = ({ label, required, optional, icon, style, ...props }) => {
  const [focus, setFocus] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.req}> *</Text> : null}
        {optional ? <Text style={styles.optional}> (Optional)</Text> : null}
      </Text>
      <View style={[styles.inputRow, focus && styles.inputRowFocus, style]}>
        <MaterialCommunityIcons name={icon} size={18} color={focus ? GREEN : colors.textSecondary} />
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.placeHolderColor}
          cursorColor={colors.cursorColor}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          {...props}
        />
      </View>
    </View>
  );
};

const Label = ({ text, required }) => (
  <Text style={[styles.label, styles.labelGap]}>
    {text}
    {required ? <Text style={styles.req}> *</Text> : null}
  </Text>
);

const VehicleRegistrationScreen = ({ navigation }) => {
  const [step, setStep] = useState(1);
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [saving, setSaving] = useState(false);

  // Step 1 – vehicle
  const [regNo, setRegNo] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [model, setModel] = useState('');

  // Step 2 – transporter
  const [transporterType, setTransporterType] = useState('');
  const [transporters, setTransporters] = useState([]);
  const [loadingTransporters, setLoadingTransporters] = useState(false);
  const [transporterId, setTransporterId] = useState('');
  const [adding, setAdding] = useState(false);
  const [newT, setNewT] = useState({ name: '', mobile: '', contact: '' });
  const [addingBusy, setAddingBusy] = useState(false);
  // Private vehicle → customer
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [addingCustomer, setAddingCustomer] = useState(false);
  // Private vehicle → supplier (inward); tab decides the gate-in movement
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState('');
  const [addingSupplier, setAddingSupplier] = useState(false);
  const [partyTab, setPartyTab] = useState('customer');
  const isPrivate = transporterType === 'Private';

  // Step 3 – driver
  const [driverMode, setDriverMode] = useState('new');
  const [drivers, setDrivers] = useState([]);
  const [driverId, setDriverId] = useState('');
  const [drv, setDrv] = useState({ name: '', phone: '', gender: '', licence: '', expiry: null });
  const setD = (k, v) => setDrv(p => ({ ...p, [k]: v }));

  // Smooth step change: slide + fade in from the direction of travel
  const anim = useRef(new Animated.Value(1)).current;
  const dir = useRef(1);
  const goTo = useCallback(
    next => {
      dir.current = next > step ? 1 : -1;
      anim.setValue(0);
      setStep(next);
      Animated.timing(anim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [anim, step],
  );
  const slide = {
    opacity: anim,
    transform: [
      {
        translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [28 * dir.current, 0] }),
      },
    ],
  };

  useEffect(() => {
    (async () => {
      const [o, d] = await Promise.all([getRegistrationOptions(), getGateDrivers()]);
      if (o.success && o.data) setOptions(prev => ({ ...prev, ...o.data }));
      if (d.success) setDrivers(Array.isArray(d.data) ? d.data : []);
    })();
  }, []);

  const loadTransporters = useCallback(async type => {
    if (!type) return;
    setLoadingTransporters(true);
    const res = await getGateTransporters(type);
    setTransporters(res.success && Array.isArray(res.data) ? res.data : []);
    setLoadingTransporters(false);
  }, []);

  const pickType = t => {
    if (t === transporterType) return;
    setTransporterType(t);
    setTransporterId('');
    setAdding(false);
    loadTransporters(t);
    if (t === 'Private' && !customers.length) {
      getCustomers().then(res => {
        if (res.success && Array.isArray(res.data)) setCustomers(res.data);
      });
    }
    if (t === 'Private' && !vendors.length) {
      getVendors().then(res => {
        if (res.success && Array.isArray(res.data)) setVendors(res.data);
      });
    }
  };

  const vendorOptions = useMemo(
    () =>
      vendors.map(v => ({
        id: v.id,
        label: v.vendorName,
        sublabel: [v.vendorCode, v.vendorType].filter(Boolean).join(' • '),
      })),
    [vendors],
  );
  const selectedVendor = vendors.find(v => v.id === vendorId);

  const customerOptions = useMemo(
    () =>
      customers.map(c => ({
        id: c.id,
        label: c.partyName,
        sublabel: [c.partyCode, c.city].filter(Boolean).join(' • '),
      })),
    [customers],
  );
  const selectedCustomer = customers.find(c => c.id === customerId);

  const transporterOptions = useMemo(
    () =>
      transporters.map(t => ({
        id: t.id,
        label: t.transporterName,
        sublabel: [t.transporterCode, t.mobileNumber].filter(Boolean).join(' • '),
      })),
    [transporters],
  );
  const selectedTransporter = transporters.find(t => t.id === transporterId);

  // A driver on a trip cannot be assigned to another vehicle → not listed
  const busyCount = drivers.filter(d => d.busyTrip).length;
  const driverOptions = useMemo(
    () =>
      drivers
        .filter(d => !d.busyTrip)
        .map(d => ({
          id: d.id,
          label: d.name,
          sublabel: d.phone ? `Mobile ${d.phone}` : '',
        })),
    [drivers],
  );

  const saveTransporter = async () => {
    const name = newT.name.trim();
    const mobile = newT.mobile.trim();
    if (name.length < 2) return toast('Enter transporter name');
    if (!MOBILE_RE.test(mobile)) return toast('Enter a valid mobile number');
    setAddingBusy(true);
    const res = await addGateTransporter({
      transporterName: name,
      transporterType,
      mobileNumber: mobile,
      contactPerson: newT.contact.trim() || null,
    });
    setAddingBusy(false);
    if (!res.success) return Alert.alert('Could not add', res.message || 'Please try again.');
    setTransporters(list => [...list, res.data].sort((a, b) => a.transporterName.localeCompare(b.transporterName)));
    setTransporterId(res.data.id);
    setAdding(false);
    setNewT({ name: '', mobile: '', contact: '' });
    toast(`${res.data.transporterName} added`);
  };

  const stepError = n => {
    if (n === 1) {
      if (!REG_RE.test(regNo.trim().toUpperCase())) return 'Enter a valid registration number (e.g. UP32 AB 1234).';
      if (!vehicleType) return 'Select the vehicle type.';
    }
    if (n === 2) {
      if (!transporterType) return 'Select the transporter type.';
      if (!transporterId) return 'Select the transporter (or add it).';
      if (isPrivate && !customerId && !vendorId) {
        return 'Private vehicle: select the customer or the supplier (or add it).';
      }
    }
    return '';
  };

  const next = () => {
    const err = stepError(step);
    if (err) return Alert.alert(STEPS[step - 1].title, err);
    goTo(step + 1);
  };

  const back = () => {
    if (saving) return;
    if (step > 1) goTo(step - 1);
    else navigation.goBack();
  };

  const submit = async () => {
    if (saving) return;
    let driver;
    if (driverMode === 'existing') {
      if (!driverId) return Alert.alert('Driver', 'Select the driver.');
      driver = { mode: 'existing', driverId };
    } else {
      if (drv.name.trim().length < 2) return Alert.alert('Driver', 'Enter the driver name.');
      if (!MOBILE_RE.test(drv.phone.trim())) return Alert.alert('Driver', 'Enter a valid mobile number.');
      if (!drv.gender) return Alert.alert('Driver', 'Select gender.');
      if (!drv.licence.trim()) return Alert.alert('Driver', 'Enter the driving licence number.');
      if (!drv.expiry) return Alert.alert('Driver', 'Select the licence expiry date.');
      driver = {
        mode: 'new',
        name: drv.name.trim(),
        phone: drv.phone.trim(),
        gender: drv.gender,
        drivingLicenceNumber: drv.licence.trim().toUpperCase(),
        licenceExpiryDate: ymd(drv.expiry),
      };
    }
    setSaving(true);
    const res = await registerVehicleAndDriver({
      vehicle: {
        registrationNumber: regNo.trim().toUpperCase(),
        vehicleType,
        ...(model.trim() ? { model: model.trim() } : {}),
      },
      transporterId,
      // Private vehicle: saved on the vehicle, pre-selected at every gate entry
      ...(isPrivate && customerId ? { customerId } : {}),
      ...(isPrivate && vendorId ? { vendorId } : {}),
      driver,
    });
    setSaving(false);
    if (!res.success) {
      return Alert.alert('Registration failed', res.message || 'Please try again.');
    }
    toast(res.message || 'Vehicle registered');
    // Back to Vehicle Entry → it opens the Gate-In form of the new vehicle with this driver
    navigation.navigate('VehicleEntry', {
      openVehicleId: res.data?.vehicle?.id,
      driverId: res.data?.driver?.id,
      driverName: res.data?.driver?.name,
      // Private vehicle: customer / supplier come pre-selected in the Gate-In form;
      // the open tab decides Outward / Inward
      ...(isPrivate && selectedCustomer ? { customerId: selectedCustomer.id } : {}),
      ...(isPrivate && selectedVendor ? { vendorId: selectedVendor.id } : {}),
      ...(isPrivate && (selectedCustomer || selectedVendor)
        ? {
            movement:
              (partyTab === 'supplier' && selectedVendor) || !selectedCustomer
                ? 'INLOADING'
                : 'OUTLOADING',
          }
        : {}),
      search: res.data?.vehicle?.registrationNumber,
      at: Date.now(),
    });
  };

  const licenceExpired = drv.expiry && drv.expiry < new Date(new Date().toDateString());
  const S = STEPS[step - 1];
  const isLast = step === STEPS.length;

  const footer = (
    <View style={styles.footerRow}>
      {step > 1 ? (
        <GhostButton label="Back" icon="arrow-left" onPress={back} style={styles.backBtn} />
      ) : null}
      <PrimaryButton
        label={
          isLast
            ? saving
              ? 'Saving…'
              : 'Register Vehicle & Driver'
            : `Next · ${STEPS[step].label}`
        }
        icon={isLast ? 'check-circle-outline' : 'arrow-right'}
        onPress={isLast ? submit : next}
        disabled={saving}
        style={styles.flexBig}
      />
    </View>
  );

  return (
    <FormScreen
      navigation={navigation}
      title="Vehicle / Driver Registration"
      onBack={back}
      footer={footer}
      scrollTopKey={step}
    >
      <StepHeader step={step} onPick={goTo} />

      <Animated.View style={slide}>
        {step > 1 ? (
          <TouchableOpacity style={styles.summary} activeOpacity={0.8} onPress={() => goTo(1)}>
            <MaterialCommunityIcons name="truck-check-outline" size={20} color={GREEN} />
            <View style={styles.flex}>
              <Text style={styles.summaryNo}>{regNo.trim().toUpperCase()}</Text>
              <Text style={styles.summaryMeta} numberOfLines={1}>
                {[
                  vehicleType,
                  model.trim(),
                  step > 2 ? selectedTransporter?.transporterName : null,
                  step > 2 && isPrivate ? selectedCustomer?.partyName : null,
                  step > 2 && isPrivate ? selectedVendor?.vendorName : null,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
            <Text style={styles.editLink}>Edit</Text>
          </TouchableOpacity>
        ) : null}

        <StepCard icon={S.icon} title={S.title} sub={S.sub}>
          {step === 1 ? (
            <>
              <IconField
                label="Registration Number"
                required
                icon="card-text-outline"
                value={regNo}
                onChangeText={v => setRegNo(v.toUpperCase())}
                placeholder="e.g. UP32 AB 1234"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={20}
              />
              <SelectField
                label="Vehicle Type"
                required
                icon="truck"
                value={vehicleType}
                placeholder="Select vehicle type"
                options={options.vehicleTypes.map(t => ({ id: t, label: t }))}
                onSelect={o => setVehicleType(o.id)}
              />
              <IconField
                label="Vehicle Model"
                optional
                icon="car-info"
                value={model}
                onChangeText={setModel}
                placeholder="e.g. Tata 1613"
                maxLength={60}
              />
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Label text="Transporter Type" required />
              <View style={styles.typeRow}>
                {TRANSPORTER_TYPES.map(t => {
                  const on = transporterType === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[styles.typeCard, on && styles.typeCardOn]}
                      activeOpacity={0.85}
                      onPress={() => pickType(t.id)}
                      accessibilityLabel={`${t.id} transporter`}
                    >
                      <MaterialCommunityIcons name={t.icon} size={20} color={on ? GREEN : colors.textSecondary} />
                      <Text style={[styles.typeTitle, on && styles.typeTitleOn]}>{t.id}</Text>
                      <Text style={styles.typeSub} numberOfLines={1}>
                        {t.sub}
                      </Text>
                      {on ? (
                        <View style={styles.typeCheck}>
                          <MaterialCommunityIcons name="check" size={12} color={colors.textInverse} />
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {transporterType ? (
                <>
                  {loadingTransporters ? (
                    <ActivityIndicator color={GREEN} style={styles.loader} />
                  ) : (
                    <SelectField
                      label="Transporter Name"
                      required
                      icon="office-building-outline"
                      value={transporterId}
                      placeholder={`Select ${transporterType} transporter`}
                      options={transporterOptions}
                      emptyText={`No ${transporterType} transporter yet. Use "Add transporter".`}
                      onSelect={o => setTransporterId(o.id)}
                    />
                  )}
                  {!adding ? (
                    <TouchableOpacity style={styles.addBtn} activeOpacity={0.8} onPress={() => setAdding(true)}>
                      <MaterialCommunityIcons name="plus-circle-outline" size={18} color={GREEN} />
                      <Text style={styles.addText}>Not in the list? Add {transporterType} transporter</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.addBox}>
                      <Text style={styles.addTitle}>New {transporterType} transporter</Text>
                      <IconField
                        label="Transporter Name"
                        required
                        icon="office-building-outline"
                        value={newT.name}
                        onChangeText={v => setNewT(p => ({ ...p, name: v }))}
                        placeholder="e.g. Sharma Roadways"
                      />
                      <IconField
                        label="Mobile Number"
                        required
                        icon="phone-outline"
                        value={newT.mobile}
                        onChangeText={v => setNewT(p => ({ ...p, mobile: v.replace(/[^0-9+]/g, '') }))}
                        keyboardType="phone-pad"
                        maxLength={15}
                        placeholder="10 digit mobile"
                      />
                      <IconField
                        label="Contact Person"
                        optional
                        icon="account-outline"
                        value={newT.contact}
                        onChangeText={v => setNewT(p => ({ ...p, contact: v }))}
                        placeholder="Name"
                      />
                      <View style={styles.addRow}>
                        <GhostButton
                          label="Cancel"
                          icon="close"
                          onPress={() => setAdding(false)}
                          style={styles.flex}
                        />
                        <PrimaryButton
                          small
                          label={addingBusy ? 'Adding…' : 'Add'}
                          icon="check"
                          onPress={saveTransporter}
                          disabled={addingBusy}
                          style={styles.flex}
                        />
                      </View>
                    </View>
                  )}
                  {isPrivate ? (
                    <View style={styles.custBox}>
                      <Text style={styles.partyHint}>Customer or supplier of this vehicle (one is required)</Text>
                      <View style={styles.segment}>
                        {[
                          ['customer', 'Customer', 'account-tie-outline', !!customerId],
                          ['supplier', 'Supplier', 'truck-delivery-outline', !!vendorId],
                        ].map(([id, label, icon, done]) => {
                          const on = partyTab === id;
                          return (
                            <TouchableOpacity
                              key={id}
                              style={[styles.segBtn, on && styles.segBtnOn]}
                              activeOpacity={0.85}
                              onPress={() => setPartyTab(id)}
                            >
                              <MaterialCommunityIcons
                                name={done ? 'check-circle' : icon}
                                size={16}
                                color={on ? colors.textInverse : done ? GREEN : colors.textSecondary}
                              />
                              <Text style={[styles.segText, on && styles.segTextOn]}>{label}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      {partyTab === 'customer' ? (
                        <>
                          <SelectField
                            label="Customer (Outward)"
                            icon="account-tie-outline"
                            value={customerId}
                            placeholder="Select customer"
                            options={customerOptions}
                            emptyText='No customer found. Use "Add customer".'
                            onSelect={o => setCustomerId(o.id)}
                          />
                          {!addingCustomer ? (
                            <TouchableOpacity style={styles.addBtn} activeOpacity={0.8} onPress={() => setAddingCustomer(true)}>
                              <MaterialCommunityIcons name="plus-circle-outline" size={18} color={GREEN} />
                              <Text style={styles.addText}>Customer not in the list? Add customer</Text>
                            </TouchableOpacity>
                          ) : (
                            <QuickAddCustomer
                              onAdded={c => {
                                setCustomers(list =>
                                  [...list, c].sort((a, b) => String(a.partyName).localeCompare(String(b.partyName))),
                                );
                                setCustomerId(c.id);
                                setAddingCustomer(false);
                              }}
                              onCancel={() => setAddingCustomer(false)}
                            />
                          )}
                        </>
                      ) : (
                        <>
                          <SelectField
                            label="Supplier (Inward)"
                            icon="truck-delivery-outline"
                            value={vendorId}
                            placeholder="Select supplier"
                            options={vendorOptions}
                            emptyText='No supplier found. Use "Add supplier".'
                            onSelect={o => setVendorId(o.id)}
                          />
                          {!addingSupplier ? (
                            <TouchableOpacity style={styles.addBtn} activeOpacity={0.8} onPress={() => setAddingSupplier(true)}>
                              <MaterialCommunityIcons name="plus-circle-outline" size={18} color={GREEN} />
                              <Text style={styles.addText}>Supplier not in the list? Add supplier</Text>
                            </TouchableOpacity>
                          ) : (
                            <QuickAddSupplier
                              onAdded={v => {
                                setVendors(list =>
                                  [...list, v].sort((a, b) => String(a.vendorName).localeCompare(String(b.vendorName))),
                                );
                                setVendorId(v.id);
                                setAddingSupplier(false);
                              }}
                              onCancel={() => setAddingSupplier(false)}
                            />
                          )}
                        </>
                      )}
                    </View>
                  ) : null}
                  <View style={styles.gap} />
                  <InfoNote icon="information-outline" tone="blue">
                    Vehicle ownership will be saved as "{transporterType}".
                    {isPrivate ? ' The customer / supplier comes pre-selected at gate entry.' : ''}
                  </InfoNote>
                </>
              ) : (
                <Text style={styles.hint}>Pick a type to see its transporters.</Text>
              )}
            </>
          ) : null}

          {step === 3 ? (
            <>
              <View style={styles.segment}>
                {[
                  ['new', 'New driver', 'account-plus-outline'],
                  ['existing', 'Existing driver', 'account-search-outline'],
                ].map(([id, label, icon]) => {
                  const on = driverMode === id;
                  return (
                    <TouchableOpacity
                      key={id}
                      style={[styles.segBtn, on && styles.segBtnOn]}
                      activeOpacity={0.85}
                      onPress={() => setDriverMode(id)}
                    >
                      <MaterialCommunityIcons name={icon} size={16} color={on ? colors.textInverse : colors.textSecondary} />
                      <Text style={[styles.segText, on && styles.segTextOn]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {driverMode === 'existing' ? (
                <>
                  <SelectField
                    label="Driver"
                    required
                    icon="account"
                    value={driverId}
                    placeholder="Select driver"
                    options={driverOptions}
                    emptyText="No free driver. Drivers on a trip cannot be assigned – add a new driver."
                    onSelect={o => setDriverId(o.id)}
                  />
                  {busyCount ? (
                    <Text style={styles.hint}>
                      {busyCount} driver{busyCount > 1 ? 's are' : ' is'} on a trip and not shown (cannot be
                      assigned until the trip is complete).
                    </Text>
                  ) : null}
                </>
              ) : (
                <>
                  <IconField
                    label="Driver Name"
                    required
                    icon="account-outline"
                    value={drv.name}
                    onChangeText={v => setD('name', v)}
                    placeholder="Full name"
                  />
                  <IconField
                    label="Mobile Number"
                    required
                    icon="phone-outline"
                    value={drv.phone}
                    onChangeText={v => setD('phone', v.replace(/[^0-9+]/g, ''))}
                    keyboardType="phone-pad"
                    maxLength={15}
                    placeholder="10 digit mobile"
                  />
                  <SelectField
                    label="Gender"
                    required
                    icon="gender-male-female"
                    value={drv.gender}
                    placeholder="Select gender"
                    options={GENDERS}
                    onSelect={o => setD('gender', o.id)}
                  />
                  <IconField
                    label="Driving Licence Number"
                    required
                    icon="card-account-details-outline"
                    value={drv.licence}
                    onChangeText={v => setD('licence', v.toUpperCase())}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={50}
                    placeholder="e.g. UP3220190012345"
                  />
                  <Label text="Licence Expiry Date" required />
                  <DateField value={drv.expiry} onChange={d => setD('expiry', d)} style={styles.dateField} />
                  {licenceExpired ? <Text style={styles.warn}>Licence has already expired.</Text> : null}
                </>
              )}
              <View style={styles.gap} />
              <InfoNote icon="link-variant" tone="green">
                The driver will be assigned to {regNo.trim().toUpperCase() || 'this vehicle'}. Both show in admin.
              </InfoNote>
            </>
          ) : null}
        </StepCard>
      </Animated.View>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexBig: { flex: 1.6 },
  gap: { height: 12 },
  loader: { paddingVertical: 14 },

  /* stepper */
  stepper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    paddingTop: 4,
    marginBottom: 14,
  },
  stepCol: { alignItems: 'center', width: 76 },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 2,
    borderColor: colors.neutral.border,
  },
  stepCircleActive: {
    backgroundColor: GREEN,
    borderColor: colors.successBg,
    borderWidth: 3,
  },
  stepCircleDone: { backgroundColor: GREEN, borderColor: GREEN },
  stepNum: { fontSize: 14, fontWeight: '800', color: colors.textSecondary },
  stepNumActive: { color: colors.textInverse },
  stepLabel: { marginTop: 5, fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  stepLabelOn: { color: GREEN, fontWeight: '800' },
  stepLine: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    marginTop: 16,
    marginHorizontal: -19,
    backgroundColor: colors.neutral.border,
    zIndex: -1,
  },
  stepLineOn: { backgroundColor: GREEN },

  /* card */
  card: {
    backgroundColor: colors.cardColor,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    marginBottom: 12,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successBg,
  },
  cardTitle: { fontSize: 14.5, fontWeight: '800', color: colors.TitleColor },
  cardSub: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },

  /* fields */
  fieldWrap: { marginTop: 10 },
  label: { fontSize: 12, fontWeight: '700', color: colors.labelColor, marginBottom: 5 },
  labelGap: { marginTop: 10 },
  req: { color: colors.requiredColor },
  optional: { color: colors.textSecondary, fontWeight: '500' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: INPUT_HEIGHT,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: INPUT_PADDING_H,
    backgroundColor: colors.inputBg,
  },
  inputRowFocus: { borderColor: GREEN },
  input: { flex: 1, fontSize: INPUT_FONT_SIZE, color: colors.TitleColor, paddingVertical: 0 },
  dateField: { height: INPUT_HEIGHT, borderRadius: INPUT_RADIUS, borderColor: colors.inputBorder },
  hint: { marginTop: 10, fontSize: 12, color: colors.textSecondary },
  warn: { marginTop: 6, fontSize: 12, color: colors.danger, fontWeight: '600' },

  /* transporter type cards */
  typeRow: { flexDirection: 'row', gap: 8 },
  typeCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    backgroundColor: colors.inputBg,
  },
  typeCardOn: { borderColor: GREEN, backgroundColor: colors.successBg },
  typeTitle: { marginTop: 3, fontSize: 13, fontWeight: '800', color: colors.TitleColor },
  typeTitleOn: { color: GREEN },
  typeSub: { fontSize: 10.5, color: colors.textSecondary, marginTop: 1 },
  typeCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },

  custBox: { marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.neutral.border },
  partyHint: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 },

  /* add transporter */
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12 },
  addText: { fontSize: 12.5, fontWeight: '700', color: GREEN },
  addBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    backgroundColor: colors.cardColorLight,
  },
  addTitle: { fontSize: 13, fontWeight: '800', color: colors.TitleColor },
  addRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },

  /* driver mode */
  segment: {
    flexDirection: 'row',
    marginTop: 12,
    padding: 4,
    borderRadius: 14,
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  segBtnOn: { backgroundColor: GREEN },
  segText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  segTextOn: { color: colors.textInverse },

  /* summary of step 1 */
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.cardColor,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  summaryNo: { fontSize: 14, fontWeight: '800', color: colors.TitleColor },
  summaryMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  editLink: { fontSize: 12.5, fontWeight: '700', color: GREEN },

  /* footer */
  footerRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  backBtn: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
});

export default VehicleRegistrationScreen;

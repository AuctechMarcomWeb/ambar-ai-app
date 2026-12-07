// Accounts – Billing & Invoice
// Dispatch "loading complete" → shows here → Accounts generates bill → vehicle goes to Gateman "Vehicle Exit"
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useDispatch } from 'react-redux';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';
import useWorkflow, { useNow } from '../../../../hooks/useWorkflow';
import {
  advanceVehicle,
  acknowledgeDelay,
} from '../../../../redux/slice/workflowSlice';
import { FLOWS, ROLE, minsSince, fmtDur, fmtTime, toast } from '../../../../utils/workflow';

const BILL_SLA = FLOWS.Outward.sla[2]; // 30 min
const TABS = [
  { key: 'pending', label: 'Bill Pending', icon: 'file-clock-outline' },
  { key: 'done', label: 'Bill Generated', icon: 'file-check-outline' },
];
const money = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const BillingInvoiceScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { vehicles, userName } = useWorkflow();
  const now = useNow();
  const [tab, setTab] = useState('pending');
  const [searchText, setSearchText] = useState('');
  const [selId, setSelId] = useState(null);
  const [ackFor, setAckFor] = useState(null);
  const [ackReason, setAckReason] = useState('');
  const [form, setForm] = useState({ rate: '', tax: '18', docNo: '' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const { pending, done } = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const out = vehicles.filter(
      v =>
        v.cat === 'Outward' &&
        v.st >= 2 &&
        (!q || [v.no, v.cu, v.material, v.invoice].some(x => String(x || '').toLowerCase().includes(q))),
    );
    return {
      pending: out.filter(v => v.st === 2).sort((a, b) => a.ts - b.ts),
      done: out.filter(v => v.st >= 3).sort((a, b) => (b.invoiceAt || 0) - (a.invoiceAt || 0)),
    };
  }, [vehicles, searchText]);

  const list = tab === 'pending' ? pending : done;
  const sel = selId ? vehicles.find(v => v.id === selId) : null;
  const qty = parseFloat(sel?.loadedQty || sel?.qty || 0) || 0;
  const subtotal = (parseFloat(form.rate) || 0) * qty;
  const taxAmt = (subtotal * (parseFloat(form.tax) || 0)) / 100;
  const total = subtotal + taxAmt;

  const openModal = v => {
    setForm({ rate: v.rate || '', tax: v.tax || '18', docNo: v.docNo || '' });
    setSelId(v.id);
  };

  const generateBill = () => {
    if (!form.rate.trim() || !(parseFloat(form.rate) > 0)) {
      toast('Enter billing rate');
      return;
    }
    const invoice = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    dispatch(
      advanceVehicle({
        id: sel.id,
        invoice,
        user: userName,
        extra: {
          rate: form.rate,
          tax: form.tax,
          amount: total.toFixed(2),
          docNo: form.docNo.trim(),
          invoiceAt: Date.now(),
        },
      }),
    );
    toast(`${invoice} generated – ${sel.no} sent to Gate for exit`);
    setSelId(null);
    setTab('done');
  };

  const openAck = v => {
    setAckReason('');
    setAckFor(v);
  };

  const saveAck = () => {
    if (!ackReason.trim()) return toast('Enter a reason for the delay');
    dispatch(
      acknowledgeDelay({
        id: ackFor.id,
        user: userName,
        role: ROLE.AC,
        reason: ackReason.trim(),
      }),
    );
    toast(`Delay acknowledged – ${ackFor.no}`);
    setAckFor(null);
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />
        <BackHeader navigation={navigation} title="Billing & Invoice" />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Search */}
          <View style={styles.searchSection}>
            <View style={styles.searchCard}>
              <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle, customer or invoice..."
                placeholderTextColor={colors.placeHolderColor}
                selectionColor={colors.cursorColor}
                value={searchText}
                onChangeText={setSearchText}
                autoCapitalize="characters"
              />
              {searchText.length > 0 && (
                <TouchableOpacity onPress={() => setSearchText('')} style={styles.clearBtn}>
                  <MaterialCommunityIcons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Tabs (same style as Vehicle Entry) */}
          <View style={styles.tabsSection}>
            {TABS.map(t => {
              const active = tab === t.key;
              const count = t.key === 'pending' ? pending.length : done.length;
              return (
                <TouchableOpacity key={t.key} activeOpacity={0.85} onPress={() => setTab(t.key)} style={styles.tabBtn}>
                  {active ? (
                    <LinearGradient colors={colors.gradients.purple} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.tabInner}>
                      <MaterialCommunityIcons name={t.icon} size={18} color={colors.textInverse} />
                      <Text style={styles.tabTextActive}>
                        {t.label} ({count})
                      </Text>
                    </LinearGradient>
                  ) : (
                    <View style={styles.tabInner}>
                      <MaterialCommunityIcons name={t.icon} size={18} color={colors.textSecondary} />
                      <Text style={styles.tabText}>
                        {t.label} ({count})
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>{tab === 'pending' ? 'Loaded – Bill Pending' : 'Sent to Gate'}</Text>
              <Text style={styles.listSubtitle}>{list.length} vehicle(s)</Text>
            </View>

            {list.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name={tab === 'pending' ? 'file-document-outline' : 'file-check-outline'} size={48} color={colors.textMuted} style={styles.emptyIcon} />
                <Text style={styles.emptyTitle}>{tab === 'pending' ? 'No pending bills' : 'No bills yet'}</Text>
                <Text style={styles.emptySubtitle}>
                  {tab === 'pending' ? 'Vehicles appear here after Dispatch completes loading.' : 'Generated bills show here.'}
                </Text>
              </View>
            ) : (
              list.map(v => {
                const m = minsSince(v.ts, now);
                const late = tab === 'pending' && m > BILL_SLA;
                return (
                  <TouchableOpacity key={v.id} activeOpacity={0.85} onPress={() => openModal(v)} style={styles.vehicleItem}>
                    <View style={styles.vehicleLeft}>
                      <Text style={styles.vehicleNumber}>{v.no}</Text>
                      <Text style={styles.vehicleType}>
                        {v.material || 'Material'} • {v.co}
                      </Text>
                      <Text style={styles.vehicleDriver}>Customer: {v.cu || '-'}</Text>
                      {tab === 'pending' ? (
                        <Text style={[styles.vehicleMeta, late && { color: colors.danger }]}>
                          Loaded {v.loadedQty || v.qty || '-'} {v.unit || ''} • Waiting {fmtDur(m)}
                        </Text>
                      ) : (
                        <Text style={styles.vehicleMeta}>
                          {v.invoice} • {money(v.amount)}
                        </Text>
                      )}
                      {v.ack && tab === 'pending' ? (
                        <Text style={styles.ackDone} numberOfLines={1}>
                          Delay acknowledged by {v.ack.by}
                        </Text>
                      ) : null}
                      {late && !v.ack ? (
                        <TouchableOpacity
                          style={styles.ackBtn}
                          activeOpacity={0.8}
                          onPress={e => {
                            e?.stopPropagation?.();
                            openAck(v);
                          }}
                        >
                          <MaterialCommunityIcons name="hand-check-outline" size={14} color={colors.white} />
                          <Text style={styles.ackBtnText}>Acknowledge Delay</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    <View style={styles.vehicleRight}>
                      <View style={[styles.statusBadge, { backgroundColor: tab === 'done' ? (v.st >= 4 ? colors.success : colors.info) : v.ack ? colors.success : late ? colors.danger : colors.warning }]}>
                        <Text style={styles.statusText}>{tab === 'done' ? (v.st >= 4 ? 'Exited' : 'At Gate') : v.ack ? 'Acked' : late ? 'Late' : 'Pending'}</Text>
                      </View>
                      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} style={styles.rightIcon} />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      {/* Bill Modal */}
      <Modal visible={!!sel} animationType="slide" transparent onRequestClose={() => setSelId(null)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContainer}>
            <TouchableOpacity onPress={() => setSelId(null)} style={styles.modalClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>

            {sel ? (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalContent}>
                <MaterialCommunityIcons name={sel.st >= 3 ? 'file-check-outline' : 'file-document-edit-outline'} size={44} color={colors.primary} style={styles.modalIcon} />
                <Text style={styles.modalTitle}>{sel.st >= 3 ? 'Invoice Details' : 'Generate Bill'}</Text>
                <Text style={styles.modalSubtitle}>{sel.no}</Text>

                <View style={styles.detailBox}>
                  {[
                    ['Customer', sel.cu],
                    ['Location', sel.location || sel.dest],
                    ['Material', sel.loadedMaterial || sel.material],
                    ['Loaded Qty', `${sel.loadedQty || sel.qty || '-'} ${sel.unit || ''}`],
                    ['Dispatch Mgr', sel.as],
                    ['Loaded at', sel.loadedAt ? fmtTime(sel.loadedAt) : '-'],
                  ].map(([l, val]) => (
                    <View key={l} style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{l}</Text>
                      <Text style={styles.detailValue} numberOfLines={1}>
                        {val || '-'}
                      </Text>
                    </View>
                  ))}
                </View>

                {sel.st === 2 ? (
                  <View style={styles.modalForm}>
                    <Text style={styles.fieldLabel}>Billing rate (₹ per {sel.unit || 'unit'}) *</Text>
                    <View style={styles.inputRow}>
                      <MaterialCommunityIcons name="currency-inr" size={18} color={colors.textSecondary} />
                      <TextInput style={styles.modalInput} placeholder="0.00" placeholderTextColor={colors.placeHolderColor} value={form.rate} onChangeText={v => set('rate', v.replace(/[^0-9.]/g, ''))} keyboardType="numeric" />
                    </View>
                    <Text style={styles.fieldLabel}>GST / Tax (%)</Text>
                    <View style={styles.inputRow}>
                      <MaterialCommunityIcons name="percent" size={18} color={colors.textSecondary} />
                      <TextInput style={styles.modalInput} value={form.tax} onChangeText={v => set('tax', v.replace(/[^0-9.]/g, ''))} keyboardType="numeric" />
                    </View>
                    <Text style={styles.fieldLabel}>E-way bill / document no.</Text>
                    <View style={styles.inputRow}>
                      <MaterialCommunityIcons name="file-document-outline" size={18} color={colors.textSecondary} />
                      <TextInput style={styles.modalInput} placeholder="Optional" placeholderTextColor={colors.placeHolderColor} value={form.docNo} onChangeText={v => set('docNo', v)} autoCapitalize="characters" />
                    </View>

                    <View style={styles.totalBox}>
                      <View style={styles.totalRow}>
                        <Text style={styles.totalLbl}>Subtotal ({qty} × ₹{form.rate || 0})</Text>
                        <Text style={styles.totalVal}>{money(subtotal)}</Text>
                      </View>
                      <View style={styles.totalRow}>
                        <Text style={styles.totalLbl}>Tax {form.tax || 0}%</Text>
                        <Text style={styles.totalVal}>{money(taxAmt)}</Text>
                      </View>
                      <View style={[styles.totalRow, styles.grandRow]}>
                        <Text style={styles.grandLbl}>Total</Text>
                        <Text style={styles.grandVal}>{money(total)}</Text>
                      </View>
                    </View>

                    <TouchableOpacity activeOpacity={0.85} onPress={generateBill} style={styles.confirmBtn}>
                      <LinearGradient colors={colors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.confirmGradient}>
                        <MaterialCommunityIcons name="file-send-outline" size={20} color={colors.textInverse} />
                        <Text style={styles.confirmText}>Generate Bill & Send to Gate</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.invoiceBox}>
                    <Text style={styles.invoiceNo}>{sel.invoice}</Text>
                    <Text style={styles.invoiceAmt}>{money(sel.amount)}</Text>
                    <Text style={styles.invoiceMeta}>
                      Rate ₹{sel.rate || '-'} • Tax {sel.tax || '-'}%{sel.docNo ? ` • Doc ${sel.docNo}` : ''}
                    </Text>
                    <Text style={styles.invoiceMeta}>
                      Generated {sel.invoiceAt ? fmtTime(sel.invoiceAt) : '-'} • {sel.st >= 4 ? 'Vehicle exited' : 'Waiting at Gate for exit'}
                    </Text>
                  </View>
                )}
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Shared delay acknowledgement – same action as TM & DM */}
      <Modal visible={!!ackFor} animationType="slide" transparent onRequestClose={() => setAckFor(null)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContainer}>
            <TouchableOpacity onPress={() => setAckFor(null)} style={styles.modalClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalContent}>
              <MaterialCommunityIcons name="timer-alert-outline" size={42} color={colors.warning} style={styles.modalIcon} />
              <Text style={styles.modalTitle}>Acknowledge Delay</Text>
              <Text style={styles.modalSubtitle}>{ackFor?.no}</Text>
              <Text style={styles.ackNote}>
                Bill clearance SLA ({BILL_SLA} min) cross ho gaya. Reason record karein taaki Transport Manager ko bhi update mile.
              </Text>
              <View style={styles.modalForm}>
                <Text style={styles.fieldLabel}>Reason / billing update *</Text>
                <View style={styles.inputRow}>
                  <MaterialCommunityIcons name="note-text-outline" size={18} color={colors.textSecondary} />
                  <TextInput
                    style={styles.modalInput}
                    value={ackReason}
                    onChangeText={setAckReason}
                    placeholder="e.g. Pending document from customer"
                    placeholderTextColor={colors.placeHolderColor}
                    multiline
                  />
                </View>
                <TouchableOpacity activeOpacity={0.85} onPress={saveAck} style={styles.confirmBtn}>
                  <LinearGradient colors={colors.gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.confirmGradient}>
                    <MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.textInverse} />
                    <Text style={styles.confirmText}>Acknowledge Delay</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 28 },
  searchSection: { marginBottom: 12, marginTop: 12 },
  searchCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 12, paddingHorizontal: 14, height: 54 },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: FontSize?.md || 15, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textPrimary, paddingVertical: 0 },
  clearBtn: { padding: 4, marginLeft: 6 },
  tabsSection: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  tabBtn: { flex: 1, height: 44, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.neutral.border },
  tabInner: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8 },
  tabText: { fontSize: 12.5, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { fontSize: 12.5, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.textInverse },
  listSection: { marginBottom: 16 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  listTitle: { fontSize: FontSize?.lg || 19, fontFamily: FontFamily?.bold, fontWeight: '800', color: colors.TitleColor },
  listSubtitle: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.primary },
  vehicleItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.cardColor, borderWidth: 1, borderColor: colors.neutral.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 8 },
  vehicleLeft: { flex: 1, marginRight: 12 },
  vehicleNumber: { fontSize: FontSize?.md || 16, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.TitleColor },
  vehicleType: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.regular, color: colors.textSecondary, marginTop: 2 },
  vehicleDriver: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.regular, color: colors.textSecondary, marginTop: 2 },
  vehicleMeta: { fontSize: 11.5, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.SecondTitleColor, marginTop: 3 },
  vehicleRight: { alignItems: 'flex-end' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignItems: 'center' },
  statusText: { fontSize: FontSize?.xs || 11, fontFamily: FontFamily?.semiBold, fontWeight: '600', color: colors.textInverse },
  rightIcon: { marginTop: 6 },
  ackDone: { fontSize: 11.5, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.success, marginTop: 4 },
  ackBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, backgroundColor: colors.warning, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, marginTop: 7 },
  ackBtnText: { fontSize: 11.5, fontFamily: FontFamily?.bold, fontWeight: '800', color: colors.white },
  ackNote: { fontSize: 12.5, fontFamily: FontFamily?.regular, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 8, marginBottom: 12 },
  emptyState: { alignItems: 'center', paddingVertical: 56 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: { fontSize: FontSize?.lg || 19, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.TitleColor, marginBottom: 6 },
  emptySubtitle: { fontSize: FontSize?.sm || 13, fontFamily: FontFamily?.regular, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  modalContainer: { width: '100%', maxWidth: 380, maxHeight: '88%', backgroundColor: colors.white, borderRadius: 16, overflow: 'hidden', elevation: 10, shadowColor: colors.black, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  modalClose: { position: 'absolute', top: 12, right: 12, zIndex: 10 },
  modalContent: { padding: 20, alignItems: 'center' },
  modalIcon: { marginBottom: 8 },
  modalTitle: { fontSize: FontSize?.lg || 19, fontFamily: FontFamily?.bold, fontWeight: '800', color: colors.TitleColor, marginBottom: 2 },
  modalSubtitle: { fontSize: FontSize?.md || 15, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.primary, marginBottom: 14 },
  detailBox: { width: '100%', backgroundColor: colors.cardColorLight, borderRadius: 12, padding: 12, marginBottom: 12 },
  detailRow: { flexDirection: 'row', paddingVertical: 3 },
  detailLabel: { width: 100, fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  detailValue: { flex: 1, fontSize: 13.5, color: colors.textPrimary, fontWeight: '700' },
  modalForm: { width: '100%' },
  fieldLabel: { fontSize: 12, fontFamily: FontFamily?.semiBold, fontWeight: '700', color: colors.SecondTitleColor, marginBottom: 6, marginTop: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardColorLight, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 10, paddingHorizontal: 12, height: 46, gap: 8, marginBottom: 8 },
  modalInput: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary, paddingVertical: 0 },
  totalBox: { backgroundColor: colors.primaryLight, borderRadius: 12, padding: 12, marginTop: 4 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totalLbl: { fontSize: 12.5, color: colors.textSecondary, fontWeight: '600' },
  totalVal: { fontSize: 13, color: colors.textPrimary, fontWeight: '700' },
  grandRow: { borderTopWidth: 1, borderTopColor: 'rgba(30,158,58,0.25)', marginTop: 6, paddingTop: 6 },
  grandLbl: { fontSize: 15, fontWeight: '800', color: colors.TitleColor },
  grandVal: { fontSize: 17, fontWeight: '800', color: colors.primary },
  confirmBtn: { width: '100%', borderRadius: 12, overflow: 'hidden', marginTop: 14 },
  confirmGradient: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  confirmText: { fontSize: 15, fontFamily: FontFamily?.bold, fontWeight: '700', color: colors.textInverse },
  invoiceBox: { width: '100%', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: 12, padding: 14 },
  invoiceNo: { fontSize: 14, fontWeight: '800', color: colors.TitleColor },
  invoiceAmt: { fontSize: 24, fontWeight: '800', color: colors.primary, marginVertical: 4 },
  invoiceMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
});

export default BillingInvoiceScreen;

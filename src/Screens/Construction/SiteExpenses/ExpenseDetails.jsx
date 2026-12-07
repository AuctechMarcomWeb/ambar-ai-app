import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const ExpenseDetails = ({ navigation, route }) => {
  const { expense } = route.params;

  const getStatusColor = (status) => {
    return status === 'Approved' ? Colors.success : status === 'Pending' ? Colors.warning : Colors.danger;
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Expense Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{expense.id}</Text>
              <Text style={styles.label}>{expense.category}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(expense.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(expense.status) }]}>{expense.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Expense Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Expense ID</Text>
            <Text style={styles.value}>{expense.id}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Category</Text>
            <Text style={styles.value}>{expense.category}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Site ID</Text>
            <Text style={styles.value}>{expense.siteId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Date</Text>
            <Text style={styles.value}>{expense.date}</Text>
          </View>
        </View>

        <View style={styles.amountSection}>
          <Text style={styles.title}>Amount</Text>
          <View style={styles.amountBox}>
            <Text style={styles.amountLabel}>Total Expense</Text>
            <Text style={styles.amount}>₹{expense.amount.toLocaleString()}</Text>
          </View>
        </View>

        {expense.status === 'Approved' && (
          <View style={styles.section}>
            <Text style={styles.title}>Approval Details</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Approved By</Text>
              <Text style={styles.value}>{expense.approvedBy}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Approval Date</Text>
              <Text style={styles.value}>{expense.date}</Text>
            </View>
          </View>
        )}

        {expense.status === 'Pending' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.approveBtn}>
              <MaterialCommunityIcons name="check" size={18} color={Colors.white} />
              <Text style={styles.btnText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectBtn}>
              <MaterialCommunityIcons name="close" size={18} color={Colors.danger} />
              <Text style={[styles.btnText, { color: Colors.danger }]}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ExpenseDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 16 },
  section: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  id: { fontSize: FontSize.xl, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  label: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold },
  title: { fontSize: FontSize.md, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  value: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, textAlign: 'right' },
  amountSection: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  amountBox: { backgroundColor: Colors.warningBg, borderRadius: 8, padding: 16, alignItems: 'center' },
  amountLabel: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 8 },
  amount: { fontSize: FontSize.xxxl, fontFamily: FontFamily.bold, color: Colors.warning },
  buttonContainer: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 30 },
  approveBtn: {
    flex: 1,
    backgroundColor: Colors.success,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: Colors.dangerBg,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  btnText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.white },
});

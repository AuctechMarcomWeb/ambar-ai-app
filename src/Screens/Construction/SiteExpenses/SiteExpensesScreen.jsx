import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const SiteExpensesScreen = ({ navigation }) => {
  const [expenses, setExpenses] = useState([
    { id: 'EXP001', siteId: 'SITE001', category: 'Labour Wages', amount: 50000, date: '2024-01-20', status: 'Approved', approvedBy: 'Site Manager' },
    { id: 'EXP002', siteId: 'SITE001', category: 'Equipment Rental', amount: 25000, date: '2024-01-21', status: 'Pending', approvedBy: null },
    { id: 'EXP003', siteId: 'SITE002', category: 'Material Purchase', amount: 150000, date: '2024-01-19', status: 'Approved', approvedBy: 'Project Manager' },
    { id: 'EXP004', siteId: 'SITE001', category: 'Transport', amount: 10000, date: '2024-01-20', status: 'Rejected', approvedBy: null },
  ]);

  const getStatusColor = (status) => {
    return status === 'Approved' ? Colors.success : status === 'Pending' ? Colors.warning : Colors.danger;
  };

  const totalApproved = expenses
    .filter((e) => e.status === 'Approved')
    .reduce((sum, e) => sum + e.amount, 0);

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('ExpenseDetails', { expense: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.category}>{item.category}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.amount}>
        <Text style={styles.amountLabel}>Amount</Text>
        <Text style={styles.amountValue}>₹{item.amount.toLocaleString()}</Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.date}>{item.date}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Site Expenses" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Approved</Text>
            <Text style={[styles.summaryValue, { color: Colors.success }]}>
              ₹{totalApproved.toLocaleString()}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Pending</Text>
            <Text style={[styles.summaryValue, { color: Colors.warning }]}>
              ₹{expenses.filter((e) => e.status === 'Pending').reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
            </Text>
          </View>
        </View>

        <FlatList
          data={expenses}
          renderItem={renderCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default SiteExpensesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 12 },
  summaryCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    elevation: 3,
  },
  summaryItem: { alignItems: 'center' },
  summaryLabel: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 4 },
  summaryValue: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor },
  summaryDivider: { width: 1, backgroundColor: Colors.neutral.border },
  card: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    elevation: 3,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  id: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  category: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  amount: { marginVertical: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  amountLabel: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 4 },
  amountValue: { fontSize: FontSize.lg, fontFamily: FontFamily.bold, color: Colors.primary },
  footer: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  date: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
});

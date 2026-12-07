import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const FinishingScreen = ({ navigation }) => {
  const [finishingJobs, setFinishingJobs] = useState([
    { id: 'FIN001', orderId: 'PRN001', type: 'Binding & Trimming', status: 'In Progress', quantity: 5000, assignedTo: 'Team A', startDate: '2024-01-20' },
    { id: 'FIN002', orderId: 'PRN003', type: 'Lamination & Folding', status: 'Completed', quantity: 2000, assignedTo: 'Team B', startDate: '2024-01-19' },
    { id: 'FIN003', orderId: 'PRN002', type: 'Cutting & Packaging', status: 'Pending', quantity: 10000, assignedTo: 'Team A', startDate: '2024-01-21' },
  ]);

  const getStatusColor = (status) => {
    return status === 'Completed' ? Colors.success : status === 'In Progress' ? Colors.info : Colors.warning;
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('FinishingDetails', { job: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.name}>{item.type}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.order}>Order: {item.orderId}</Text>
      <View style={styles.footer}>
        <Text style={styles.qty}>{item.quantity} units</Text>
        <Text style={styles.team}>{item.assignedTo}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Finishing Operations" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={finishingJobs} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default FinishingScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 12 },
  card: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
    elevation: 3,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  id: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  name: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  order: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 10 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  qty: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  team: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
});

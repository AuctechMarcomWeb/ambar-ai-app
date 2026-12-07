import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const PrintingScreen = ({ navigation }) => {
  const [printJobs, setPrintJobs] = useState([
    {
      id: 'PRJ001',
      orderId: 'PRN001',
      machine: 'Heidelberg Press-1',
      status: 'In Progress',
      progress: 65,
      startTime: '2024-01-20 09:00',
      estimatedEnd: '2024-01-20 18:00',
      quantity: 5000,
      operator: 'John Smith',
    },
    {
      id: 'PRJ002',
      orderId: 'PRN003',
      machine: 'Komori Press-2',
      status: 'Completed',
      progress: 100,
      startTime: '2024-01-19 08:00',
      estimatedEnd: '2024-01-19 20:00',
      quantity: 2000,
      operator: 'David Wilson',
    },
    {
      id: 'PRJ003',
      orderId: 'PRN002',
      machine: 'Heidelberg Press-1',
      status: 'Pending',
      progress: 0,
      startTime: '2024-01-21 06:00',
      estimatedEnd: '2024-01-21 14:00',
      quantity: 10000,
      operator: 'John Smith',
    },
  ]);

  const getStatusColor = (status) => {
    return status === 'Completed' ? Colors.success : status === 'In Progress' ? Colors.info : Colors.warning;
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('PrintingDetails', { job: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.name}>{item.machine}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      {item.status === 'In Progress' && (
        <View style={styles.progress}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
          </View>
          <Text style={styles.progressText}>{item.progress}%</Text>
        </View>
      )}
      <View style={styles.footer}>
        <Text style={styles.qty}>{item.quantity} units</Text>
        <Text style={styles.operator}>{item.operator}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Printing Jobs" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={printJobs} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default PrintingScreen;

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
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  id: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  name: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  progress: { marginVertical: 10 },
  progressBar: { height: 8, backgroundColor: Colors.neutral.border, borderRadius: 4, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  progressText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  qty: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  operator: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
});

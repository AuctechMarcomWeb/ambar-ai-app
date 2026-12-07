import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const LabourScreen = ({ navigation }) => {
  const [labourData, setLabourData] = useState([
    { id: 'LAB001', siteId: 'SITE001', workerName: 'Raj Kumar', role: 'Mason', status: 'Present', checkIn: '06:00 AM', contractor: 'ABC Contractors' },
    { id: 'LAB002', siteId: 'SITE001', workerName: 'Priya Singh', role: 'Helper', status: 'Present', checkIn: '06:30 AM', contractor: 'ABC Contractors' },
    { id: 'LAB003', siteId: 'SITE001', workerName: 'Amit Patel', role: 'Excavator Operator', status: 'Absent', checkIn: null, contractor: 'XYZ Builders' },
    { id: 'LAB004', siteId: 'SITE002', workerName: 'David Wilson', role: 'Supervisor', status: 'Present', checkIn: '05:45 AM', contractor: 'ABC Contractors' },
  ]);

  const getStatusColor = (status) => {
    return status === 'Present' ? Colors.success : Colors.danger;
  };

  const getStatusIcon = (status) => {
    return status === 'Present' ? 'check-circle' : 'close-circle';
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('LabourDetails', { labour: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.workerIcon}>
          <MaterialCommunityIcons name="account" size={24} color={Colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.workerName}</Text>
          <Text style={styles.role}>{item.role}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <MaterialCommunityIcons name={getStatusIcon(item.status)} size={16} color={getStatusColor(item.status)} />
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.contractor}>{item.contractor}</Text>
        {item.checkIn && <Text style={styles.checkIn}>{item.checkIn}</Text>}
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Labour Management" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={labourData} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default LabourScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 12 },
  card: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    elevation: 3,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  workerIcon: { width: 44, height: 44, borderRadius: 8, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  name: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 2 },
  role: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
  statusBadge: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  contractor: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
  checkIn: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
});

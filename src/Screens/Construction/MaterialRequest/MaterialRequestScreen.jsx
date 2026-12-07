import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const MaterialRequestScreen = ({ navigation }) => {
  const [materials, setMaterials] = useState([
    { id: 'MAT001', siteId: 'SITE001', material: 'Cement Bags', quantity: 500, unit: 'bags', status: 'Approved', requestDate: '2024-01-20', requiredDate: '2024-01-22', supervisor: 'Raj Singh' },
    { id: 'MAT002', siteId: 'SITE001', material: 'Steel Rods', quantity: 2000, unit: 'kg', status: 'Pending', requestDate: '2024-01-21', requiredDate: '2024-01-23', supervisor: 'Raj Singh' },
    { id: 'MAT003', siteId: 'SITE002', material: 'Bricks', quantity: 10000, unit: 'pieces', status: 'Received', requestDate: '2024-01-15', requiredDate: '2024-01-20', supervisor: 'Priya Verma' },
    { id: 'MAT004', siteId: 'SITE002', material: 'Sand', quantity: 15, unit: 'cubic meter', status: 'Rejected', requestDate: '2024-01-10', requiredDate: '2024-01-15', supervisor: 'Priya Verma' },
  ]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved':
        return Colors.success;
      case 'Pending':
        return Colors.warning;
      case 'Received':
        return Colors.info;
      case 'Rejected':
        return Colors.danger;
      default:
        return Colors.secondary;
    }
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MaterialRequestDetails', { material: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.material}>{item.material}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.details}>
        <Text style={styles.qty}>{item.quantity} {item.unit}</Text>
        <Text style={styles.supervisor}>{item.supervisor}</Text>
        <Text style={styles.date}>{item.requiredDate}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Material Requests" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={materials} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default MaterialRequestScreen;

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
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  id: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  material: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  details: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  qty: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, marginBottom: 4 },
  supervisor: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 4 },
  date: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
});

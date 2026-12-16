import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AppLayout from '../../../components/AppLayout/AppLayout';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';

const SitesScreen = ({ navigation }) => {
  const [sites, setSites] = useState([
    { id: 'SITE001', projectId: 'PRJ001', name: 'Main Excavation Zone', location: 'Delhi', status: 'Active', workers: 45, supervisor: 'Raj Singh', hazardLevel: 'Medium' },
    { id: 'SITE002', projectId: 'PRJ001', name: 'Foundation Work Area', location: 'Delhi', status: 'Active', workers: 60, supervisor: 'Priya Verma', hazardLevel: 'High' },
    { id: 'SITE003', projectId: 'PRJ002', name: 'Structural Assembly', location: 'Mumbai', status: 'Planned', workers: 0, supervisor: 'Amit Kumar', hazardLevel: 'High' },
  ]);

  const getStatusColor = (status) => {
    return status === 'Active' ? Colors.success : status === 'Planned' ? Colors.warning : Colors.secondary;
  };

  const getHazardColor = (level) => {
    return level === 'High' ? Colors.danger : level === 'Medium' ? Colors.warning : Colors.success;
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('SiteDetails', { site: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.name}>{item.name}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.supervisor}>Supervisor: {item.supervisor}</Text>
      <View style={styles.footer}>
        <Text style={styles.workers}>{item.workers} workers</Text>
        <View style={[styles.hazard, { backgroundColor: getHazardColor(item.hazardLevel) + '20' }]}>
          <Text style={[styles.hazardText, { color: getHazardColor(item.hazardLevel) }]}>{item.hazardLevel}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Construction Sites" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={sites} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default SitesScreen;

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
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  id: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  name: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  supervisor: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 10 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  workers: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  hazard: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  hazardText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
});

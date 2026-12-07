import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const SiteProgressScreen = ({ navigation }) => {
  const [progressData, setProgressData] = useState([
    { id: 'PRG001', siteId: 'SITE001', phase: 'Foundation Work', status: 'Completed', progress: 100, startDate: '2024-01-01', endDate: '2024-01-15', supervisor: 'Raj Singh' },
    { id: 'PRG002', siteId: 'SITE001', phase: 'Structural Framework', status: 'In Progress', progress: 65, startDate: '2024-01-16', endDate: '2024-02-20', supervisor: 'Raj Singh' },
    { id: 'PRG003', siteId: 'SITE002', phase: 'Site Preparation', status: 'Completed', progress: 100, startDate: '2024-01-05', endDate: '2024-01-10', supervisor: 'Priya Verma' },
    { id: 'PRG004', siteId: 'SITE002', phase: 'Excavation', status: 'In Progress', progress: 45, startDate: '2024-01-11', endDate: '2024-02-05', supervisor: 'Priya Verma' },
  ]);

  const getStatusColor = (status) => {
    return status === 'Completed' ? Colors.success : status === 'In Progress' ? Colors.info : Colors.warning;
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('ProgressDetails', { progress: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.phase}>{item.phase}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.progress}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
        </View>
        <Text style={styles.progressPercent}>{item.progress}%</Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.supervisor}>{item.supervisor}</Text>
        <Text style={styles.duration}>{item.endDate}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Site Progress" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={progressData} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default SiteProgressScreen;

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
  phase: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  progress: { flexDirection: 'row', alignItems: 'center', marginVertical: 10, gap: 8 },
  progressBar: { flex: 1, height: 8, backgroundColor: Colors.neutral.border, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  progressPercent: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, minWidth: 35 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  supervisor: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
  duration: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
});

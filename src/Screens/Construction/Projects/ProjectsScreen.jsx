import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const ProjectsScreen = ({ navigation }) => {
  const [projects, setProjects] = useState([
    {
      id: 'PRJ001',
      name: 'Office Complex - Phase 1',
      location: 'Delhi, India',
      status: 'In Progress',
      progress: 60,
      startDate: '2024-01-01',
      endDate: '2024-06-30',
      contractor: 'BuildRight Constructions',
      budget: 50000000,
      spent: 30000000,
    },
    {
      id: 'PRJ002',
      name: 'Residential Tower - Zone A',
      location: 'Mumbai, India',
      status: 'Planning',
      progress: 20,
      startDate: '2024-02-15',
      endDate: '2024-12-31',
      contractor: 'ConstructHub Ltd',
      budget: 75000000,
      spent: 15000000,
    },
    {
      id: 'PRJ003',
      name: 'Mall Extension Project',
      location: 'Bangalore, India',
      status: 'Completed',
      progress: 100,
      startDate: '2023-06-01',
      endDate: '2024-01-15',
      contractor: 'ProBuild Developers',
      budget: 40000000,
      spent: 40000000,
    },
  ]);

  const getStatusColor = (status) => {
    return status === 'Completed' ? Colors.success : status === 'In Progress' ? Colors.info : Colors.warning;
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('ProjectDetails', { project: item })}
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
      <Text style={styles.location}>{item.location}</Text>
      <View style={styles.progress}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
        </View>
        <Text style={styles.progressPercent}>{item.progress}%</Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.contractor}>{item.contractor}</Text>
        <Text style={styles.budget}>₹{(item.spent / item.budget * 100).toFixed(0)}% spent</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Construction Projects" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList data={projects} renderItem={renderCard} keyExtractor={(item) => item.id} scrollEnabled={false} ItemSeparatorComponent={() => <View style={{ height: 12 }} />} />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ProjectsScreen;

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
  location: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 10 },
  progress: { flexDirection: 'row', alignItems: 'center', marginVertical: 10, gap: 8 },
  progressBar: { flex: 1, height: 8, backgroundColor: Colors.neutral.border, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  progressPercent: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, minWidth: 35 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  contractor: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
  budget: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
});

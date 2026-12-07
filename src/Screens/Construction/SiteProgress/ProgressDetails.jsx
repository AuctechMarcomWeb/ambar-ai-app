import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const ProgressDetails = ({ navigation, route }) => {
  const { progress } = route.params;

  const getStatusColor = (status) => {
    return status === 'Completed' ? Colors.success : status === 'In Progress' ? Colors.info : Colors.warning;
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Progress Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{progress.id}</Text>
              <Text style={styles.label}>{progress.phase}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(progress.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(progress.status) }]}>{progress.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Phase Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Phase Name</Text>
            <Text style={styles.value}>{progress.phase}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Supervisor</Text>
            <Text style={styles.value}>{progress.supervisor}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Site ID</Text>
            <Text style={styles.value}>{progress.siteId}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Progress</Text>
          <View style={styles.progressBox}>
            <Text style={styles.progressLabel}>Completion Status</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress.progress}%` }]} />
            </View>
            <Text style={styles.progressValue}>{progress.progress}% completed</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Timeline</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Start Date</Text>
            <Text style={styles.value}>{progress.startDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>End Date</Text>
            <Text style={styles.value}>{progress.endDate}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Daily Updates</Text>
          <View style={styles.updateBox}>
            <MaterialCommunityIcons name="file-document-outline" size={20} color={Colors.primary} />
            <Text style={styles.updateText}>No daily reports yet</Text>
          </View>
        </View>

        {progress.status === 'In Progress' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.btn}>
              <MaterialCommunityIcons name="pencil" size={18} color={Colors.white} />
              <Text style={styles.btnText}>Add Daily Update</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ProgressDetails;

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
  progressBox: { backgroundColor: Colors.primaryBg, borderRadius: 8, padding: 12 },
  progressLabel: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 8 },
  progressBar: { height: 10, backgroundColor: Colors.neutral.border, borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  progressValue: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.primary },
  updateBox: { backgroundColor: Colors.backgroundSecondary, borderRadius: 8, padding: 16, alignItems: 'center', justifyContent: 'center' },
  updateText: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor, marginTop: 8 },
  buttonContainer: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 30 },
  btn: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  btnText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.white },
});

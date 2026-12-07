import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const ProjectDetails = ({ navigation, route }) => {
  const { project } = route.params;

  const getStatusColor = (status) => {
    return status === 'Completed' ? Colors.success : status === 'In Progress' ? Colors.info : Colors.warning;
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Project Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{project.id}</Text>
              <Text style={styles.label}>{project.name}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(project.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(project.status) }]}>{project.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Project Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Project Name</Text>
            <Text style={styles.value}>{project.name}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.value}>{project.location}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Contractor</Text>
            <Text style={styles.value}>{project.contractor}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Progress</Text>
          <View style={styles.progressBox}>
            <Text style={styles.progressLabel}>Overall Progress</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${project.progress}%` }]} />
            </View>
            <Text style={styles.progressValue}>{project.progress}% completed</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Timeline</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Start Date</Text>
            <Text style={styles.value}>{project.startDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>End Date</Text>
            <Text style={styles.value}>{project.endDate}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Budget</Text>
          <View style={styles.budgetGrid}>
            <View style={styles.budgetBox}>
              <Text style={styles.budgetLabel}>Total Budget</Text>
              <Text style={styles.budgetValue}>₹{(project.budget / 1000000).toFixed(0)}M</Text>
            </View>
            <View style={styles.budgetBox}>
              <Text style={styles.budgetLabel}>Spent</Text>
              <Text style={[styles.budgetValue, { color: Colors.warning }]}>₹{(project.spent / 1000000).toFixed(0)}M</Text>
            </View>
            <View style={styles.budgetBox}>
              <Text style={styles.budgetLabel}>Remaining</Text>
              <Text style={[styles.budgetValue, { color: Colors.success }]}>₹{((project.budget - project.spent) / 1000000).toFixed(0)}M</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.btn}>
            <MaterialCommunityIcons name="file-document" size={18} color={Colors.white} />
            <Text style={styles.btnText}>View Documents</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ProjectDetails;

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
  budgetGrid: { flexDirection: 'row', gap: 10 },
  budgetBox: { flex: 1, backgroundColor: Colors.primaryBg, borderRadius: 8, padding: 12, alignItems: 'center' },
  budgetLabel: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 4 },
  budgetValue: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.primary },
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

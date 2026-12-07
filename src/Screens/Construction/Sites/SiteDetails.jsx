import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const SiteDetails = ({ navigation, route }) => {
  const { site } = route.params;

  const getStatusColor = (status) => {
    return status === 'Active' ? Colors.success : Colors.warning;
  };

  const getHazardColor = (level) => {
    return level === 'High' ? Colors.danger : level === 'Medium' ? Colors.warning : Colors.success;
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Site Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{site.id}</Text>
              <Text style={styles.label}>{site.name}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(site.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(site.status) }]}>{site.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Site Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Site Name</Text>
            <Text style={styles.value}>{site.name}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.value}>{site.location}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Project ID</Text>
            <Text style={styles.value}>{site.projectId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Site Supervisor</Text>
            <Text style={styles.value}>{site.supervisor}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Workforce</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Active Workers</Text>
            <Text style={styles.value}>{site.workers}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Assigned Contractors</Text>
            <Text style={styles.value}>3</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Safety</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Hazard Level</Text>
            <View style={[styles.hazardBadge, { backgroundColor: getHazardColor(site.hazardLevel) + '20' }]}>
              <Text style={[styles.hazardText, { color: getHazardColor(site.hazardLevel) }]}>{site.hazardLevel}</Text>
            </View>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Last Safety Audit</Text>
            <Text style={styles.value}>2024-01-18</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.btn}>
            <MaterialCommunityIcons name="file-document" size={18} color={Colors.white} />
            <Text style={styles.btnText}>Daily Report</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: Colors.warning }]}>
            <MaterialCommunityIcons name="alert" size={18} color={Colors.white} />
            <Text style={styles.btnText}>Report Issue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default SiteDetails;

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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  value: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, textAlign: 'right' },
  hazardBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  hazardText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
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

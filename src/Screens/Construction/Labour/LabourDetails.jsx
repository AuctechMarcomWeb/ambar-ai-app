import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const LabourDetails = ({ navigation, route }) => {
  const { labour } = route.params;

  const getStatusColor = (status) => {
    return status === 'Present' ? Colors.success : Colors.danger;
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Labour Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View style={styles.icon}>
              <MaterialCommunityIcons name="account" size={32} color={Colors.white} />
            </View>
            <View>
              <Text style={styles.id}>{labour.workerName}</Text>
              <Text style={styles.label}>{labour.role}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(labour.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(labour.status) }]}>{labour.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Personal Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Worker ID</Text>
            <Text style={styles.value}>{labour.id}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{labour.workerName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Role/Designation</Text>
            <Text style={styles.value}>{labour.role}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Contractor</Text>
            <Text style={styles.value}>{labour.contractor}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Attendance</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Today's Status</Text>
            <Text style={[styles.value, { color: getStatusColor(labour.status) }]}>{labour.status}</Text>
          </View>
          {labour.checkIn && (
            <View style={styles.row}>
              <Text style={styles.label}>Check-In Time</Text>
              <Text style={styles.value}>{labour.checkIn}</Text>
            </View>
          )}
          <View style={styles.row}>
            <Text style={styles.label}>Working Since</Text>
            <Text style={styles.value}>25 days</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.btn}>
            <MaterialCommunityIcons name="file-document" size={18} color={Colors.white} />
            <Text style={styles.btnText}>View Attendance</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default LabourDetails;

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
  header: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 50, height: 50, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  id: { fontSize: FontSize.lg, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 2 },
  label: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, marginLeft: 'auto' },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  title: { fontSize: FontSize.md, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  value: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, textAlign: 'right' },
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

import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const FinishingDetails = ({ navigation, route }) => {
  const { job } = route.params;

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Finishing Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{job.id}</Text>
              <Text style={styles.label}>{job.type}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Job Details</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Finishing ID</Text>
            <Text style={styles.value}>{job.id}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{job.orderId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Operation Type</Text>
            <Text style={styles.value}>{job.type}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Quantity</Text>
            <Text style={styles.value}>{job.quantity.toLocaleString()} units</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Assigned Team</Text>
            <Text style={styles.value}>{job.assignedTo}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Start Date</Text>
            <Text style={styles.value}>{job.startDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <Text style={[styles.value, { color: job.status === 'Completed' ? Colors.success : Colors.info }]}>
              {job.status}
            </Text>
          </View>
        </View>

        {job.status === 'In Progress' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.completeBtn}>
              <MaterialCommunityIcons name="check" size={18} color={Colors.white} />
              <Text style={styles.btnText}>Mark Complete</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default FinishingDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 16 },
  section: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  id: { fontSize: FontSize.xl, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  label: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  title: { fontSize: FontSize.md, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  value: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, textAlign: 'right' },
  buttonContainer: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 30 },
  completeBtn: {
    flex: 1,
    backgroundColor: Colors.success,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  btnText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.white },
});

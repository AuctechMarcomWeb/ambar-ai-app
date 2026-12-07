import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const PrintingDetails = ({ navigation, route }) => {
  const { job } = route.params;

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Printing Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{job.id}</Text>
              <Text style={styles.label}>{job.machine}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Job Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Job ID</Text>
            <Text style={styles.value}>{job.id}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{job.orderId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Machine</Text>
            <Text style={styles.value}>{job.machine}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Operator</Text>
            <Text style={styles.value}>{job.operator}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <Text style={[styles.value, { color: job.status === 'Completed' ? Colors.success : Colors.info }]}>{job.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Progress</Text>
          <View style={styles.progressBox}>
            <Text style={styles.progressLabel}>Completion</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${job.progress}%` }]} />
            </View>
            <Text style={styles.progressValue}>{job.progress}% completed</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Timeline</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Start Time</Text>
            <Text style={styles.value}>{job.startTime}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Estimated End</Text>
            <Text style={styles.value}>{job.estimatedEnd}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Quantity</Text>
            <Text style={styles.value}>{job.quantity.toLocaleString()} units</Text>
          </View>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default PrintingDetails;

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
  progressBox: { backgroundColor: Colors.primaryBg, borderRadius: 8, padding: 12 },
  progressLabel: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor, marginBottom: 8 },
  progressBar: { height: 10, backgroundColor: Colors.neutral.border, borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  progressValue: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.primary },
});

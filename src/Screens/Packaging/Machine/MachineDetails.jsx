import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const MachineDetails = ({ navigation, route }) => {
  const { machine } = route.params;

  const getStatusColor = (status) => {
    switch (status) {
      case 'Operational':
        return Colors.success;
      case 'Maintenance':
        return Colors.warning;
      case 'Idle':
        return Colors.secondary;
      case 'Faulty':
        return Colors.danger;
      default:
        return Colors.secondary;
    }
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Machine Details" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Machine Header */}
        <View style={styles.section}>
          <View style={styles.headerInfo}>
            <View>
              <Text style={styles.machineName}>{machine.name}</Text>
              <Text style={styles.machineId}>{machine.id}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusColor(machine.status) + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(machine.status) },
                ]}
              >
                {machine.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Machine Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Machine Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Machine Type</Text>
            <Text style={styles.value}>{machine.type}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Machine ID</Text>
            <Text style={styles.value}>{machine.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.value}>{machine.location}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Daily Capacity</Text>
            <Text style={styles.value}>{machine.capacity}</Text>
          </View>
        </View>

        {/* Operator Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Operator Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Assigned Operator</Text>
            <Text style={styles.value}>{machine.operator}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Shift</Text>
            <Text style={styles.value}>Morning (6 AM - 2 PM)</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Operator Status</Text>
            <Text style={[styles.value, { color: Colors.success }]}>
              Present
            </Text>
          </View>
        </View>

        {/* Maintenance Schedule */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Maintenance Schedule</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Last Maintenance</Text>
            <Text style={styles.value}>{machine.lastMaintenance}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Next Maintenance</Text>
            <Text style={styles.value}>{machine.nextMaintenance}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Maintenance Status</Text>
            <Text style={[styles.value, { color: Colors.success }]}>
              Up to Date
            </Text>
          </View>
        </View>

        {/* Performance Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance Metrics</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Average Efficiency</Text>
            <Text style={[styles.value, { color: Colors.success }]}>
              94.5%
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Total Runtime (Hours)</Text>
            <Text style={styles.value}>8,245 hrs</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Downtime (Month)</Text>
            <Text style={[styles.value, { color: Colors.warning }]}>
              2.5 hrs
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.primaryButton}>
            <MaterialCommunityIcons
              name="wrench"
              size={18}
              color={Colors.white}
            />
            <Text style={styles.buttonText}>Request Maintenance</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton}>
            <MaterialCommunityIcons
              name="file-document"
              size={18}
              color={Colors.primary}
            />
            <Text style={[styles.buttonText, { color: Colors.primary }]}>
              View History
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
      </AppLayout>
  );
};

export default MachineDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  section: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  headerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  machineName: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
  },
  machineId: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.border,
  },
  label: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    flex: 1,
  },
  value: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
    textAlign: 'right',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  buttonText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.white,
  },
});

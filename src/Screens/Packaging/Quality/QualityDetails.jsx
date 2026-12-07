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

const QualityDetails = ({ navigation, route }) => {
  const { qc } = route.params;

  const getStatusColor = (status) => {
    return status === 'Passed' ? Colors.success : Colors.danger;
  };

  return (
       <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Quality Check Details" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* QC Header */}
        <View style={styles.section}>
          <View style={styles.headerInfo}>
            <View>
              <Text style={styles.qcId}>{qc.id}</Text>
              <Text style={styles.batchNo}>Batch: {qc.batchNo}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusColor(qc.status) + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(qc.status) },
                ]}
              >
                {qc.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Order Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{qc.orderId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Batch Number</Text>
            <Text style={styles.value}>{qc.batchNo}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Check Date</Text>
            <Text style={styles.value}>{qc.checkDate}</Text>
          </View>
        </View>

        {/* Inspector Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Inspector Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Inspector Name</Text>
            <Text style={styles.value}>{qc.inspector}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Inspection Status</Text>
            <Text style={[styles.value, { color: Colors.success }]}>
              Completed
            </Text>
          </View>
        </View>

        {/* Quality Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quality Metrics</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Samples Checked</Text>
              <Text style={styles.metricValue}>{qc.samplesChecked}</Text>
              <Text style={styles.metricUnit}>units</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Defective Units</Text>
              <Text style={[styles.metricValue, { color: Colors.danger }]}>
                {qc.defectiveUnits}
              </Text>
              <Text style={styles.metricUnit}>units</Text>
            </View>
            <View style={styles.metricBox}>
              <Text style={styles.metricLabel}>Defect Rate</Text>
              <Text
                style={[
                  styles.metricValue,
                  {
                    color:
                      qc.defectRate === 0
                        ? Colors.success
                        : qc.defectRate < 2
                          ? Colors.warning
                          : Colors.danger,
                  },
                ]}
              >
                {qc.defectRate}%
              </Text>
              <Text style={styles.metricUnit}>of total</Text>
            </View>
          </View>
        </View>

        {/* Defect Classification */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Defect Classification</Text>
          <View style={styles.defectItem}>
            <View style={styles.defectIcon}>
              <MaterialCommunityIcons
                name="alert-circle"
                size={18}
                color={Colors.warning}
              />
            </View>
            <View style={styles.defectContent}>
              <Text style={styles.defectType}>Surface Defects</Text>
              <Text style={styles.defectCount}>2 units</Text>
            </View>
          </View>
          <View style={styles.defectItem}>
            <View style={styles.defectIcon}>
              <MaterialCommunityIcons
                name="alert-circle"
                size={18}
                color={Colors.warning}
              />
            </View>
            <View style={styles.defectContent}>
              <Text style={styles.defectType}>Packaging Issues</Text>
              <Text style={styles.defectCount}>0 units</Text>
            </View>
          </View>
        </View>

        {/* Inspector Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Inspector Notes</Text>
          <View style={styles.notesBox}>
            <Text style={styles.notesText}>{qc.notes}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        {qc.status === 'Failed' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.approveButton}>
              <MaterialCommunityIcons
                name="check"
                size={18}
                color={Colors.white}
              />
              <Text style={styles.buttonText}>Approve Rework</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectButton}>
              <MaterialCommunityIcons
                name="close"
                size={18}
                color={Colors.danger}
              />
              <Text style={[styles.buttonText, { color: Colors.danger }]}>
                Reject Batch
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
       </AppLayout>
  );
};

export default QualityDetails;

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
  qcId: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
  },
  batchNo: {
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
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricBox: {
    flex: 1,
    backgroundColor: Colors.primaryBg,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginBottom: 4,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
  },
  metricUnit: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginTop: 2,
  },
  defectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.border,
  },
  defectIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  defectContent: {
    flex: 1,
  },
  defectType: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
    marginBottom: 2,
  },
  defectCount: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  notesBox: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 8,
    padding: 12,
  },
  notesText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  approveButton: {
    flex: 1,
    backgroundColor: Colors.success,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  rejectButton: {
    flex: 1,
    backgroundColor: Colors.dangerBg,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  buttonText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.white,
  },
});

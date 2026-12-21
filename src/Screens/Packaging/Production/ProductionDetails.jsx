import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { INPUT_HEIGHT, INPUT_RADIUS } from '../../../themes/metrics';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const ProductionDetails = ({ navigation, route }) => {
  const { production } = route.params;
  const [updateProgress, setUpdateProgress] = useState(production.progress.toString());

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'In Progress':
        return Colors.info;
      case 'Completed':
        return Colors.success;
      case 'On Hold':
        return Colors.danger;
      default:
        return Colors.secondary;
    }
  };

  return (
      <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Production Details" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Production Header */}
        <View style={styles.section}>
          <View style={styles.headerInfo}>
            <View>
              <Text style={styles.productionId}>{production.id}</Text>
              <Text style={styles.label}>Production ID</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusColor(production.status) + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(production.status) },
                ]}
              >
                {production.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Order & Product Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{production.orderId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Product Type</Text>
            <Text style={styles.value}>{production.productType}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Quantity</Text>
            <Text style={styles.value}>
              {production.quantity.toLocaleString()} units
            </Text>
          </View>
        </View>

        {/* Machine & Operator */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Machine & Operator</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Assigned Machine</Text>
            <Text style={styles.value}>{production.machine}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Operator</Text>
            <Text style={styles.value}>{production.operator}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Machine Status</Text>
            <Text style={[styles.value, { color: Colors.success }]}>
              Operational
            </Text>
          </View>
        </View>

        {/* Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Start Date</Text>
            <Text style={styles.value}>{production.startDate}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Expected End Date</Text>
            <Text style={styles.value}>{production.endDate}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Duration</Text>
            <Text style={styles.value}>7 days</Text>
          </View>
        </View>

        {/* Progress Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Production Progress</Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressInfo}>
              <Text style={styles.progressLabel}>Current Progress</Text>
              <Text style={styles.progressValue}>{production.progress}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${production.progress}%`,
                    backgroundColor:
                      production.progress === 100
                        ? Colors.success
                        : Colors.primary,
                  },
                ]}
              />
            </View>
          </View>

          {production.status === 'In Progress' && (
            <View style={styles.updateProgressSection}>
              <Text style={styles.label}>Update Progress (%)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter progress percentage"
                placeholderTextColor={Colors.placeHolderColor}
                keyboardType="number-pad"
                value={updateProgress}
                onChangeText={setUpdateProgress}
              />
              <TouchableOpacity style={styles.updateButton}>
                <MaterialCommunityIcons
                  name="refresh"
                  size={16}
                  color={Colors.white}
                />
                <Text style={styles.updateButtonText}>Update Progress</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Quality Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quality Metrics</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Units Produced</Text>
            <Text style={styles.value}>{Math.floor((production.quantity * production.progress) / 100).toLocaleString()}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Defect Rate</Text>
            <Text style={[styles.value, { color: Colors.success }]}>
              0.5%
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Wastage</Text>
            <Text style={styles.value}>50 units</Text>
          </View>
        </View>

        {/* Action Buttons */}
        {production.status === 'In Progress' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.completeButton}>
              <MaterialCommunityIcons
                name="check-circle"
                size={18}
                color={Colors.white}
              />
              <Text style={styles.completeButtonText}>Mark as Completed</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.holdButton}>
              <MaterialCommunityIcons
                name="pause-circle"
                size={18}
                color={Colors.danger}
              />
              <Text style={[styles.completeButtonText, { color: Colors.danger }]}>
                Put On Hold
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ProductionDetails;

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
  productionId: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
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
  progressContainer: {
    marginVertical: 10,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  progressValue: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  progressBar: {
    height: 12,
    backgroundColor: Colors.neutral.border,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  updateProgressSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.border,
  },
  input: {
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginVertical: 8,
    // Same size as every other screen's input / dropdown
    minHeight: INPUT_HEIGHT,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.textPrimary,
  },
  updateButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  updateButtonText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.white,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  completeButton: {
    flex: 1,
    backgroundColor: Colors.success,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  holdButton: {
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
  completeButtonText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.white,
  },
});

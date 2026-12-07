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

const WastageDetails = ({ navigation, route }) => {
  const { wastage } = route.params;

  const getStatusColor = (status) => {
    switch (status) {
      case 'Recorded':
        return Colors.info;
      case 'Reviewed':
        return Colors.success;
      case 'Pending Review':
        return Colors.warning;
      default:
        return Colors.secondary;
    }
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Wastage Details" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Wastage Header */}
        <View style={styles.section}>
          <View style={styles.headerInfo}>
            <View>
              <Text style={styles.wastageId}>{wastage.id}</Text>
              <Text style={styles.material}>{wastage.material}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusColor(wastage.status) + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(wastage.status) },
                ]}
              >
                {wastage.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Order Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{wastage.orderId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Wastage ID</Text>
            <Text style={styles.value}>{wastage.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Date Reported</Text>
            <Text style={styles.value}>{wastage.date}</Text>
          </View>
        </View>

        {/* Wastage Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Wastage Details</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Material</Text>
            <Text style={styles.value}>{wastage.material}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Quantity Wasted</Text>
            <Text style={[styles.value, { color: Colors.danger }]}>
              {wastage.quantity} {wastage.unit}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Wastage Percentage</Text>
            <Text
              style={[
                styles.value,
                {
                  color:
                    wastage.wastagePercentage < 1
                      ? Colors.success
                      : wastage.wastagePercentage < 2
                        ? Colors.warning
                        : Colors.danger,
                },
              ]}
            >
              {wastage.wastagePercentage}%
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Reason</Text>
            <Text style={[styles.value, { textAlign: 'right', maxWidth: '50%' }]}>
              {wastage.reason}
            </Text>
          </View>
        </View>

        {/* Reporter Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reporter Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Reported By</Text>
            <Text style={styles.value}>{wastage.reportedBy}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Report Date</Text>
            <Text style={styles.value}>{wastage.date}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Department</Text>
            <Text style={styles.value}>Production</Text>
          </View>
        </View>

        {/* Financial Impact */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Financial Impact</Text>
          <View style={styles.costBox}>
            <Text style={styles.costLabel}>Estimated Loss</Text>
            <Text style={styles.costValue}>₹{(wastage.quantity * 50).toLocaleString()}</Text>
            <Text style={styles.costUnit}>Based on market rate</Text>
          </View>
        </View>

        {/* Action Buttons */}
        {wastage.status === 'Pending Review' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.approveButton}>
              <MaterialCommunityIcons
                name="check-circle"
                size={18}
                color={Colors.white}
              />
              <Text style={styles.buttonText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectButton}>
              <MaterialCommunityIcons
                name="close-circle"
                size={18}
                color={Colors.danger}
              />
              <Text style={[styles.buttonText, { color: Colors.danger }]}>
                Reject
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.documentButton}>
            <MaterialCommunityIcons
              name="file-document"
              size={18}
              color={Colors.primary}
            />
            <Text style={[styles.buttonText, { color: Colors.primary }]}>
              View Documents
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default WastageDetails;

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
    alignItems: 'flex-start',
  },
  wastageId: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
  },
  material: {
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
  costBox: {
    backgroundColor: Colors.dangerBg,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  costLabel: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginBottom: 4,
  },
  costValue: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.danger,
    marginBottom: 2,
  },
  costUnit: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 10,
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
  documentButton: {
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

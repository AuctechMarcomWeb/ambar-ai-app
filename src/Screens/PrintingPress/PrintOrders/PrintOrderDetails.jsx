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

const PrintOrderDetails = ({ navigation, route }) => {
  const { order } = route.params;

  const getStatusColor = (status) => {
    switch (status) {
      case 'Design Approval':
        return Colors.info;
      case 'Artwork Review':
        return Colors.warning;
      case 'In Production':
        return Colors.info;
      case 'Finishing':
        return Colors.warning;
      case 'Completed':
        return Colors.success;
      default:
        return Colors.secondary;
    }
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Print Order Details" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Order Header */}
        <View style={styles.section}>
          <View style={styles.headerInfo}>
            <View>
              <Text style={styles.orderId}>{order.id}</Text>
              <Text style={styles.label}>Print Order ID</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusColor(order.status) + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(order.status) },
                ]}
              >
                {order.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Customer Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Customer Name</Text>
            <Text style={styles.value}>{order.customerName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Contact</Text>
            <Text style={styles.value}>+91-9876543210</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>customer@example.com</Text>
          </View>
        </View>

        {/* Product Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Product Details</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Product</Text>
            <Text style={styles.value}>{order.productType}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Quantity</Text>
            <Text style={styles.value}>{order.quantity.toLocaleString()} units</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Pages</Text>
            <Text style={styles.value}>{order.pages}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Binding Type</Text>
            <Text style={styles.value}>{order.bindingType}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Paper Quality</Text>
            <Text style={styles.value}>Premium Glossy</Text>
          </View>
        </View>

        {/* Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Order Date</Text>
            <Text style={styles.value}>{order.orderDate}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Due Date</Text>
            <Text style={[styles.value, { color: Colors.danger }]}>
              {order.dueDate}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Estimated Duration</Text>
            <Text style={styles.value}>20 days</Text>
          </View>
        </View>

        {/* Specifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Specifications</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Paper Weight</Text>
            <Text style={styles.value}>300 GSM</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Lamination</Text>
            <Text style={styles.value}>Matte Finish</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Color Separation</Text>
            <Text style={styles.value}>4-Color CMYK</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.primaryButton}>
            <MaterialCommunityIcons
              name="pencil"
              size={18}
              color={Colors.white}
            />
            <Text style={styles.buttonText}>Edit Order</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton}>
            <MaterialCommunityIcons
              name="file-pdf-box"
              size={18}
              color={Colors.primary}
            />
            <Text style={[styles.buttonText, { color: Colors.primary }]}>
              View PDF
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default PrintOrderDetails;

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
    borderLeftColor: Colors.accent,
  },
  headerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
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

import React, { useState } from 'react';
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

const OrderDetails = ({ navigation, route }) => {
  const { order } = route.params;

  const [orderDetails] = useState({
    ...order,
    specifications: 'Premium Quality, Food Grade Material',
    materialType: 'Kraft Paper with Plastic Coating',
    colorPrint: '4-Color CMYK',
    dimensions: '100mm x 150mm x 50mm',
    unitPrice: 2.5,
    totalPrice: order.quantity * 2.5,
    productionStartDate: '2024-01-16',
    productionEndDate: '2024-01-23',
    createdBy: 'John Doe',
    createdDate: '2024-01-15',
    approvedBy: 'Manager - Production',
  });

  const getStatusColor = status => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'In Production':
        return Colors.info;
      case 'Completed':
        return Colors.success;
      default:
        return Colors.secondary;
    }
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Order Details" />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* Order Header Section */}
          <View style={styles.section}>
            <View style={styles.headerInfo}>
              <View>
                <Text style={styles.orderId}>{orderDetails.id}</Text>
                <Text style={styles.label}>Order ID</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: getStatusColor(orderDetails.status) + '20',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: getStatusColor(orderDetails.status) },
                  ]}
                >
                  {orderDetails.status}
                </Text>
              </View>
            </View>
          </View>

          {/* Customer & Order Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Customer Information</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Customer Name</Text>
              <Text style={styles.value}>{orderDetails.customerName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Product Type</Text>
              <Text style={styles.value}>{orderDetails.productType}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Quantity</Text>
              <Text style={styles.value}>
                {orderDetails.quantity.toLocaleString()} units
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Priority</Text>
              <Text
                style={[
                  styles.value,
                  {
                    color:
                      orderDetails.priority === 'High'
                        ? Colors.danger
                        : orderDetails.priority === 'Medium'
                        ? Colors.warning
                        : Colors.success,
                  },
                ]}
              >
                {orderDetails.priority}
              </Text>
            </View>
          </View>

          {/* Product Specifications */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Product Specifications</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Material Type</Text>
              <Text style={styles.value}>{orderDetails.materialType}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Dimensions</Text>
              <Text style={styles.value}>{orderDetails.dimensions}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Color Print</Text>
              <Text style={styles.value}>{orderDetails.colorPrint}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Specifications</Text>
              <Text style={styles.value}>{orderDetails.specifications}</Text>
            </View>
          </View>

          {/* Timeline */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Timeline</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Order Date</Text>
              <Text style={styles.value}>{orderDetails.orderDate}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Production Start</Text>
              <Text style={styles.value}>
                {orderDetails.productionStartDate}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Production End</Text>
              <Text style={styles.value}>{orderDetails.productionEndDate}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Due Date</Text>
              <Text style={[styles.value, { color: Colors.danger }]}>
                {orderDetails.dueDate}
              </Text>
            </View>
          </View>

          {/* Pricing */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pricing</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Unit Price</Text>
              <Text style={styles.value}>₹{orderDetails.unitPrice}</Text>
            </View>
            <View style={[styles.infoRow, styles.totalRow]}>
              <Text style={styles.label}>Total Price</Text>
              <Text style={[styles.value, { fontSize: FontSize.lg }]}>
                ₹{orderDetails.totalPrice.toLocaleString()}
              </Text>
            </View>
          </View>

          {/* Approvals & Creation */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Approvals & Creation</Text>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Created By</Text>
              <Text style={styles.value}>{orderDetails.createdBy}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Created Date</Text>
              <Text style={styles.value}>{orderDetails.createdDate}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Approved By</Text>
              <Text style={styles.value}>{orderDetails.approvedBy}</Text>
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
                name="file-document"
                size={18}
                color={Colors.primary}
              />
              <Text style={[styles.buttonText, { color: Colors.primary }]}>
                View Invoice
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

export default OrderDetails;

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
  statusBadgeText: {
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
  totalRow: {
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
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

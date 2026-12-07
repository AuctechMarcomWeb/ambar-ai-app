import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Text,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const PrintOrdersScreen = ({ navigation }) => {
  const [printOrders, setPrintOrders] = useState([
    {
      id: 'PRN001',
      customerName: 'Magazine Publishers Co',
      productType: 'Magazine - 32 Pages',
      quantity: 5000,
      status: 'Design Approval',
      orderDate: '2024-01-15',
      dueDate: '2024-02-05',
      priority: 'High',
      pages: 32,
      bindingType: 'Saddle Stitch',
    },
    {
      id: 'PRN002',
      customerName: 'Corporate Branding Ltd',
      productType: 'Business Cards - Glossy',
      quantity: 10000,
      status: 'In Production',
      orderDate: '2024-01-10',
      dueDate: '2024-01-28',
      priority: 'Medium',
      pages: 1,
      bindingType: 'Cut & Stack',
    },
    {
      id: 'PRN003',
      customerName: 'Educational Publishers',
      productType: 'Books - Hardcover',
      quantity: 2000,
      status: 'Artwork Review',
      orderDate: '2024-01-16',
      dueDate: '2024-02-20',
      priority: 'High',
      pages: 256,
      bindingType: 'Hardcover',
    },
    {
      id: 'PRN004',
      customerName: 'Event Management',
      productType: 'Promotional Flyers',
      quantity: 15000,
      status: 'Completed',
      orderDate: '2024-01-05',
      dueDate: '2024-01-20',
      priority: 'Low',
      pages: 2,
      bindingType: 'Cut & Stack',
    },
  ]);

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

  const renderOrderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate('PrintOrderDetails', { order: item })
      }
      style={styles.orderCard}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.orderId}>{item.id}</Text>
          <Text style={styles.customerName}>{item.customerName}</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) + '20' },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: getStatusColor(item.status) },
            ]}
          >
            {item.status}
          </Text>
        </View>
      </View>

      <Text style={styles.productType}>{item.productType}</Text>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Quantity</Text>
          <Text style={styles.value}>{item.quantity.toLocaleString()}</Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Pages</Text>
          <Text style={styles.value}>{item.pages}</Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Due</Text>
          <Text style={styles.value}>{item.dueDate}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader
        navigation={navigation}
        title="Print Orders"
        rightIcon="plus"
        onRightPress={() => navigation.navigate('CreatePrintOrder')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          data={printOrders}
          renderItem={renderOrderCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default PrintOrdersScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  separator: {
    height: 12,
  },
  orderCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderId: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
  },
  customerName: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.semiBold,
  },
  productType: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.medium,
    color: Colors.SecondTitleColor,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.border,
  },
  footerItem: {
    flex: 1,
  },
  label: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginBottom: 2,
  },
  value: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
  },
});

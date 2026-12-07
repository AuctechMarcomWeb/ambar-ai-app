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

const OrdersScreen = ({ navigation }) => {
  const [orders, setOrders] = useState([
    {
      id: 'ORD001',
      customerName: 'ABC Retail Ltd',
      productType: 'Rigid Boxes',
      quantity: 5000,
      status: 'Pending',
      orderDate: '2024-01-15',
      dueDate: '2024-01-25',
      priority: 'High',
    },
    {
      id: 'ORD002',
      customerName: 'XYZ Pharma',
      productType: 'Blister Packaging',
      quantity: 10000,
      status: 'In Production',
      orderDate: '2024-01-10',
      dueDate: '2024-01-28',
      priority: 'Medium',
    },
    {
      id: 'ORD003',
      customerName: 'Fresh Foods Co',
      productType: 'Food Grade Boxes',
      quantity: 15000,
      status: 'Completed',
      orderDate: '2024-01-05',
      dueDate: '2024-01-20',
      priority: 'Low',
    },
    {
      id: 'ORD004',
      customerName: 'Tech Gadgets Inc',
      productType: 'Protective Packaging',
      quantity: 8000,
      status: 'Pending',
      orderDate: '2024-01-16',
      dueDate: '2024-01-30',
      priority: 'High',
    },
  ]);

  const getStatusColor = status => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'In Production':
        return Colors.info;
      case 'Completed':
        return Colors.success;
      case 'Cancelled':
        return Colors.danger;
      default:
        return Colors.secondary;
    }
  };

  const getStatusIcon = status => {
    switch (status) {
      case 'Pending':
        return 'clock-outline';
      case 'In Production':
        return 'cog';
      case 'Completed':
        return 'check-circle';
      case 'Cancelled':
        return 'close-circle';
      default:
        return 'help-circle';
    }
  };

  const renderOrderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('OrderDetails', { order: item })}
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
          <MaterialCommunityIcons
            name={getStatusIcon(item.status)}
            size={16}
            color={getStatusColor(item.status)}
          />
          <Text
            style={[styles.statusText, { color: getStatusColor(item.status) }]}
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
          <Text style={styles.label}>Due Date</Text>
          <Text style={styles.value}>{item.dueDate}</Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Priority</Text>
          <Text
            style={[
              styles.value,
              {
                color:
                  item.priority === 'High'
                    ? Colors.danger
                    : item.priority === 'Medium'
                    ? Colors.warning
                    : Colors.success,
              },
            ]}
          >
            {item.priority}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader
          navigation={navigation}
          title="Packaging Orders"
          rightIcon="plus"
          onRightPress={() => navigation.navigate('CreateOrder')}
        />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <FlatList
            data={orders}
            renderItem={renderOrderCard}
            keyExtractor={item => item.id}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </ScrollView>
      </View>
    </AppLayout>
  );
};

export default OrdersScreen;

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
    borderLeftColor: Colors.primary,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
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

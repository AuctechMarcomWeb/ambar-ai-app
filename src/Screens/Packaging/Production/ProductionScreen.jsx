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

const ProductionScreen = ({ navigation }) => {
  const [productions, setProductions] = useState([
    {
      id: 'PRD001',
      orderId: 'ORD001',
      productType: 'Rigid Boxes',
      quantity: 5000,
      startDate: '2024-01-16',
      endDate: '2024-01-23',
      status: 'In Progress',
      progress: 65,
      machine: 'Machine A1',
      operator: 'Raj Kumar',
    },
    {
      id: 'PRD002',
      orderId: 'ORD002',
      productType: 'Blister Packaging',
      quantity: 10000,
      startDate: '2024-01-10',
      endDate: '2024-01-28',
      status: 'Completed',
      progress: 100,
      machine: 'Machine B2',
      operator: 'Priya Singh',
    },
    {
      id: 'PRD003',
      orderId: 'ORD004',
      productType: 'Protective Packaging',
      quantity: 8000,
      startDate: '2024-01-17',
      endDate: '2024-01-30',
      status: 'Pending',
      progress: 0,
      machine: 'Machine C3',
      operator: 'Amit Patel',
    },
    {
      id: 'PRD004',
      orderId: 'ORD003',
      productType: 'Food Grade Boxes',
      quantity: 15000,
      startDate: '2024-01-05',
      endDate: '2024-01-20',
      status: 'Completed',
      progress: 100,
      machine: 'Machine A1',
      operator: 'Raj Kumar',
    },
  ]);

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

  const renderProductionCard = ({ item }) => (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate('ProductionDetails', { production: item })
      }
      style={styles.productionCard}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.productionId}>{item.id}</Text>
          <Text style={styles.orderRef}>Order: {item.orderId}</Text>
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

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressLabel}>
          <Text style={styles.progressText}>Progress</Text>
          <Text style={styles.progressPercentage}>{item.progress}%</Text>
        </View>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${item.progress}%`,
                backgroundColor:
                  item.progress === 100 ? Colors.success : Colors.primary,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Machine</Text>
          <Text style={styles.value}>{item.machine}</Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Operator</Text>
          <Text style={styles.value}>{item.operator}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
       <AppLayout>
    <View style={styles.container}>
      <BackHeader
        navigation={navigation}
        title="Production Management"
        rightIcon="plus"
        onRightPress={() => navigation.navigate('ProductionUpdate')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          data={productions}
          renderItem={renderProductionCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ProductionScreen;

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
  productionCard: {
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
  productionId: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 2,
  },
  orderRef: {
    fontSize: FontSize.xs,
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
  progressContainer: {
    marginVertical: 10,
  },
  progressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  progressPercentage: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.neutral.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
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

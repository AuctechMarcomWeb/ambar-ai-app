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

const WastageScreen = ({ navigation }) => {
  const [wastageRecords, setWastageRecords] = useState([
    {
      id: 'WAS001',
      orderId: 'ORD001',
      date: '2024-01-20',
      material: 'Kraft Paper - Defective',
      quantity: 50,
      unit: 'units',
      reason: 'Quality defect - Surface damage',
      wastagePercentage: 1.0,
      reportedBy: 'Raj Kumar',
      status: 'Recorded',
    },
    {
      id: 'WAS002',
      orderId: 'ORD002',
      date: '2024-01-21',
      material: 'Blister Film - Torn',
      quantity: 30,
      unit: 'rolls',
      reason: 'Machine malfunction',
      wastagePercentage: 0.3,
      reportedBy: 'Priya Singh',
      status: 'Reviewed',
    },
    {
      id: 'WAS003',
      orderId: 'ORD004',
      date: '2024-01-22',
      material: 'Ink - Spillage',
      quantity: 2,
      unit: 'liters',
      reason: 'Operational accident',
      wastagePercentage: 2.5,
      reportedBy: 'Amit Patel',
      status: 'Pending Review',
    },
  ]);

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

  const renderWastageCard = ({ item }) => (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate('WastageDetails', { wastage: item })
      }
      style={styles.wastageCard}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.wastageId}>{item.id}</Text>
          <Text style={styles.material}>{item.material}</Text>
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

      <View style={styles.cardContent}>
        <View style={styles.contentItem}>
          <Text style={styles.label}>Quantity</Text>
          <Text style={styles.value}>
            {item.quantity} {item.unit}
          </Text>
        </View>
        <View style={styles.contentItem}>
          <Text style={styles.label}>Wastage %</Text>
          <Text
            style={[
              styles.value,
              {
                color:
                  item.wastagePercentage < 1
                    ? Colors.success
                    : item.wastagePercentage < 2
                      ? Colors.warning
                      : Colors.danger,
              },
            ]}
          >
            {item.wastagePercentage}%
          </Text>
        </View>
        <View style={styles.contentItem}>
          <Text style={styles.label}>Reported</Text>
          <Text style={styles.value}>{item.date}</Text>
        </View>
      </View>

      <Text style={styles.reason}>Reason: {item.reason}</Text>
    </TouchableOpacity>
  );

  return (
       <AppLayout>
    <View style={styles.container}>
      <BackHeader
        navigation={navigation}
        title="Wastage Management"
        rightIcon="plus"
        onRightPress={() => navigation.navigate('RecordWastage')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          data={wastageRecords}
          renderItem={renderWastageCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default WastageScreen;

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
  wastageCard: {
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
  wastageId: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 2,
  },
  material: {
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
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.border,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.border,
  },
  contentItem: {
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
  reason: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginTop: 8,
  },
});

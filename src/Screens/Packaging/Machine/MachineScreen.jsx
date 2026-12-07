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

const MachineScreen = ({ navigation }) => {
  const [machines, setMachines] = useState([
    {
      id: 'MCH001',
      name: 'Machine A1',
      type: 'Automatic Packaging',
      status: 'Operational',
      capacity: '5000 units/day',
      lastMaintenance: '2024-01-10',
      nextMaintenance: '2024-02-10',
      location: 'Production Line 1',
      operator: 'Raj Kumar',
    },
    {
      id: 'MCH002',
      name: 'Machine B2',
      type: 'Blister Packing',
      status: 'Maintenance',
      capacity: '3000 units/day',
      lastMaintenance: '2024-01-12',
      nextMaintenance: '2024-02-12',
      location: 'Production Line 2',
      operator: 'Priya Singh',
    },
    {
      id: 'MCH003',
      name: 'Machine C3',
      type: 'Box Forming',
      status: 'Operational',
      capacity: '8000 units/day',
      lastMaintenance: '2024-01-05',
      nextMaintenance: '2024-02-05',
      location: 'Production Line 3',
      operator: 'Amit Patel',
    },
    {
      id: 'MCH004',
      name: 'Machine D4',
      type: 'Label Applicator',
      status: 'Idle',
      capacity: '2000 units/day',
      lastMaintenance: '2024-01-15',
      nextMaintenance: '2024-02-15',
      location: 'Finishing Area',
      operator: 'Neha Sharma',
    },
  ]);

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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Operational':
        return 'check-circle';
      case 'Maintenance':
        return 'wrench';
      case 'Idle':
        return 'pause-circle';
      case 'Faulty':
        return 'alert-circle';
      default:
        return 'help-circle';
    }
  };

  const renderMachineCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MachineDetails', { machine: item })}
      style={styles.machineCard}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.machineName}>{item.name}</Text>
          <Text style={styles.machineType}>{item.type}</Text>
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
        </View>
      </View>

      <View style={styles.cardContent}>
        <View style={styles.infoItem}>
          <Text style={styles.label}>Location</Text>
          <Text style={styles.value}>{item.location}</Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={styles.label}>Operator</Text>
          <Text style={styles.value}>{item.operator}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Status</Text>
          <Text
            style={[
              styles.value,
              { color: getStatusColor(item.status) },
            ]}
          >
            {item.status}
          </Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.label}>Capacity</Text>
          <Text style={styles.value}>{item.capacity}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
     <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Machinery Management" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          data={machines}
          renderItem={renderMachineCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default MachineScreen;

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
  machineCard: {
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
  machineName: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 2,
  },
  machineType: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  statusBadge: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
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
  infoItem: {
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
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  footerItem: {
    flex: 1,
  },
});

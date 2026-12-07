import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  TextInput,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { FontFamily, FontSize } from '../../../../themes/typography';
import colors from '../../../../themes/colors';
import AppLayout from '../../../../components/AppLayout/AppLayout';
import BackHeader from '../../../../components/BackHeader/BackHeader';

const INSIDE_FACTORY_VEHICLES = [
  {
    id: 'i1',
    number: 'UP32 CN 4418',
    type: 'Truck',
    driver: 'Rajesh Kumar',
    company: 'ABC Logistics',
    entryTime: '09:15 AM',
    entryDate: '04 Dec, 2026',
    location: 'Warehouse A',
  },
  {
    id: 'i2',
    number: 'MH12 PQ 9021',
    type: 'Container',
    driver: 'Amit Singh',
    company: 'XYZ Transport',
    entryTime: '10:30 AM',
    entryDate: '04 Dec, 2026',
    location: 'Loading Bay B',
  },
  {
    id: 'i3',
    number: 'DL01 GB 5520',
    type: 'Tempo',
    driver: 'Suresh Yadav',
    company: 'Delhi Goods',
    entryTime: '11:45 AM',
    entryDate: '04 Dec, 2026',
    location: 'Dock C',
  },
  {
    id: 'i4',
    number: 'PB07 WX 1234',
    type: 'Container',
    driver: 'Vikram Singh',
    company: 'Punjab Freight',
    entryTime: '03:15 PM',
    entryDate: '04 Dec, 2026',
    location: 'Warehouse A',
  },
];

const InsideFactoryScreen = ({ navigation }) => {
  const [searchText, setSearchText] = useState('');

  const filteredVehicles = useMemo(() => {
    if (!searchText.trim()) return INSIDE_FACTORY_VEHICLES;
    const q = searchText.toLowerCase();
    return INSIDE_FACTORY_VEHICLES.filter(
      v =>
        v.number.toLowerCase().includes(q) ||
        v.driver.toLowerCase().includes(q) ||
        v.company.toLowerCase().includes(q),
    );
  }, [searchText]);

  return (
    <AppLayout>
      <View style={styles.container}>
        <StatusBar backgroundColor={colors.primary2} barStyle="light-content" />

        <BackHeader
          navigation={navigation}
          title="Inside Factory"
          onBackPress={() => navigation.goBack()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Search Section */}
          <View style={styles.searchSection}>
            <View style={styles.searchCard}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={colors.textMuted}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search vehicle number, driver or company..."
                placeholderTextColor={colors.textMuted}
                value={searchText}
                onChangeText={setSearchText}
                keyboardType="default"
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Vehicles List */}
          <View style={styles.listSection}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>Vehicles Inside Factory</Text>
              <Text style={styles.listSubtitle}>
                {filteredVehicles.length} vehicle(s) currently inside
              </Text>
            </View>

            {filteredVehicles.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="factory-off-outline"
                  size={48}
                  color={colors.textMuted}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No vehicles inside</Text>
                <Text style={styles.emptySubtitle}>
                  All vehicles have exited the factory premises.
                </Text>
              </View>
            ) : (
              filteredVehicles.map(vehicle => (
                <TouchableOpacity
                  key={vehicle.id}
                  activeOpacity={0.85}
                  onPress={() =>
                    navigation?.navigate?.('InsideFactoryDetails', {
                      vehicle: vehicle,
                    })
                  }
                  style={styles.vehicleItem}
                >
                  <View style={styles.vehicleLeft}>
                    <Text style={styles.vehicleNumber}>{vehicle.number}</Text>
                    <Text style={styles.vehicleType}>
                      {vehicle.type} • {vehicle.company}
                    </Text>
                    <Text style={styles.vehicleDriver}>
                      Driver: {vehicle.driver}
                    </Text>
                    <Text style={styles.vehicleLocation}>
                      {MaterialCommunityIcons.getFontFamily ? '' : ''}
                      Location: {vehicle.location}
                    </Text>
                  </View>
                  <View style={styles.vehicleRight}>
                    <View style={styles.entryTimeBox}>
                      <Text style={styles.entryTime}>{vehicle.entryTime}</Text>
                      <Text style={styles.entryDate}>{vehicle.entryDate}</Text>
                    </View>
                    <MaterialCommunityIcons
                      name="logout-variant"
                      size={20}
                      color={colors.textMuted}
                    />
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  searchSection: {
    marginBottom: 16,
    marginTop: 12,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 54,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  statLabel: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.semiBold || undefined,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSection: {
    marginBottom: 16,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '800',
    color: colors.TitleColor,
  },
  listSubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
  },
  vehicleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardColor,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
  },
  vehicleLeft: {
    flex: 1,
    marginRight: 12,
  },
  vehicleNumber: {
    fontSize: FontSize?.md || 16,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  vehicleType: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 2,
  },
  vehicleDriver: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    marginTop: 1,
  },
  vehicleLocation: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textMuted,
    marginTop: 1,
  },
  vehicleRight: {
    alignItems: 'flex-end',
  },
  entryTimeBox: {
    alignItems: 'flex-end',
  },
  entryTime: {
    fontSize: FontSize?.md || 15,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
  },
  entryDate: {
    fontSize: FontSize?.xs || 11,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textMuted,
    marginTop: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: FontSize?.lg || 19,
    fontFamily: FontFamily?.bold || undefined,
    fontWeight: '700',
    color: colors.TitleColor,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: FontSize?.sm || 13,
    fontFamily: FontFamily?.regular || undefined,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});

export default InsideFactoryScreen;

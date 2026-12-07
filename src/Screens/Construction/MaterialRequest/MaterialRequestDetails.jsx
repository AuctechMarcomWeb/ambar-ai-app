import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const MaterialRequestDetails = ({ navigation, route }) => {
  const { material } = route.params;

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved':
        return Colors.success;
      case 'Pending':
        return Colors.warning;
      case 'Received':
        return Colors.info;
      case 'Rejected':
        return Colors.danger;
      default:
        return Colors.secondary;
    }
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Material Request Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{material.id}</Text>
              <Text style={styles.label}>{material.material}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(material.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(material.status) }]}>{material.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Request Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Request ID</Text>
            <Text style={styles.value}>{material.id}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Material</Text>
            <Text style={styles.value}>{material.material}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Quantity</Text>
            <Text style={styles.value}>{material.quantity} {material.unit}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Site ID</Text>
            <Text style={styles.value}>{material.siteId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Supervisor</Text>
            <Text style={styles.value}>{material.supervisor}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Timeline</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Request Date</Text>
            <Text style={styles.value}>{material.requestDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Required By</Text>
            <Text style={styles.value}>{material.requiredDate}</Text>
          </View>
        </View>

        {material.status === 'Pending' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.approveBtn}>
              <MaterialCommunityIcons name="check" size={18} color={Colors.white} />
              <Text style={styles.btnText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectBtn}>
              <MaterialCommunityIcons name="close" size={18} color={Colors.danger} />
              <Text style={[styles.btnText, { color: Colors.danger }]}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default MaterialRequestDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 16 },
  section: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  id: { fontSize: FontSize.xl, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  label: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold },
  title: { fontSize: FontSize.md, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.neutral.border },
  value: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor, textAlign: 'right' },
  buttonContainer: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 30 },
  approveBtn: {
    flex: 1,
    backgroundColor: Colors.success,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  rejectBtn: {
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
  btnText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.white },
});

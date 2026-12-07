import React from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const DesignDetails = ({ navigation, route }) => {
  const { design } = route.params;

  const getStatusColor = (status) => {
    switch (status) {
      case 'Under Review':
        return Colors.info;
      case 'Approved':
        return Colors.success;
      case 'Revision Required':
        return Colors.warning;
      default:
        return Colors.secondary;
    }
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Design Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <View style={styles.header}>
            <View>
              <Text style={styles.id}>{design.id}</Text>
              <Text style={styles.label}>{design.designName}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: getStatusColor(design.status) + '20' }]}>
              <Text style={[styles.badgeText, { color: getStatusColor(design.status) }]}>
                {design.status}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Design Information</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Design Name</Text>
            <Text style={styles.value}>{design.designName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Designer</Text>
            <Text style={styles.value}>{design.designer}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Version</Text>
            <Text style={styles.value}>v{design.version}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Pages</Text>
            <Text style={styles.value}>{design.pages}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Created Date</Text>
            <Text style={styles.value}>{design.createdDate}</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.btn}>
            <MaterialCommunityIcons name="eye" size={18} color={Colors.white} />
            <Text style={styles.btnText}>View Design</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: Colors.primary }]}>
            <MaterialCommunityIcons name="check" size={18} color={Colors.white} />
            <Text style={styles.btnText}>Approve</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default DesignDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 16 },
  section: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  id: { fontSize: FontSize.xl, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  label: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold },
  title: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.border,
  },
  value: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  buttonContainer: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 30 },
  btn: {
    flex: 1,
    backgroundColor: Colors.info,
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  btnText: { fontSize: FontSize.sm, fontFamily: FontFamily.semiBold, color: Colors.white },
});

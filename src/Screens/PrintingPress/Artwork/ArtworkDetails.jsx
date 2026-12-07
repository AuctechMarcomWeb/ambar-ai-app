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

const ArtworkDetails = ({ navigation, route }) => {
  const { artwork } = route.params;

  const getStatusColor = status => {
    return status === 'Approved'
      ? Colors.success
      : status === 'Pending Approval'
      ? Colors.info
      : Colors.warning;
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Artwork Details" />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.section}>
            <View style={styles.header}>
              <View>
                <Text style={styles.id}>{artwork.id}</Text>
                <Text style={styles.label}>{artwork.artworkName}</Text>
              </View>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: getStatusColor(artwork.status) + '20' },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: getStatusColor(artwork.status) },
                  ]}
                >
                  {artwork.status}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.title}>Artwork Information</Text>
            <View style={styles.row}>
              <Text style={styles.label}>Artwork Name</Text>
              <Text style={styles.value}>{artwork.artworkName}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Order ID</Text>
              <Text style={styles.value}>{artwork.orderId}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Version</Text>
              <Text style={styles.value}>{artwork.version}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Submitted Date</Text>
              <Text style={styles.value}>{artwork.submittedDate}</Text>
            </View>
            {artwork.approvedBy && (
              <View style={styles.row}>
                <Text style={styles.label}>Approved By</Text>
                <Text style={styles.value}>{artwork.approvedBy}</Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.title}>File Details</Text>
            <View style={styles.fileBox}>
              <MaterialCommunityIcons
                name="file-pdf-box"
                size={32}
                color={Colors.primary}
              />
              <Text style={styles.fileName}>artwork_final.pdf</Text>
              <Text style={styles.fileSize}>2.5 MB</Text>
            </View>
          </View>

          {artwork.status === 'Pending Approval' && (
            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.approveBtn}>
                <MaterialCommunityIcons
                  name="check"
                  size={18}
                  color={Colors.white}
                />
                <Text style={styles.btnText}>Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.rejectBtn}>
                <MaterialCommunityIcons
                  name="close"
                  size={18}
                  color={Colors.danger}
                />
                <Text style={[styles.btnText, { color: Colors.danger }]}>
                  Request Changes
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </AppLayout>
  );
};

export default ArtworkDetails;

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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  id: {
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
  },
  label: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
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
  value: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
  },
  fileBox: {
    backgroundColor: Colors.primaryBg,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  fileName: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
    marginTop: 8,
  },
  fileSize: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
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
  btnText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.white,
  },
});

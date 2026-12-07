import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const ArtworkScreen = ({ navigation }) => {
  const [artworks, setArtworks] = useState([
    {
      id: 'ART001',
      orderId: 'PRN001',
      artworkName: 'Magazine Full Mockup',
      status: 'Pending Approval',
      submittedDate: '2024-01-16',
      approvedBy: null,
      version: 'Final',
    },
    {
      id: 'ART002',
      orderId: 'PRN003',
      artworkName: 'Book Interior Pages',
      status: 'Approved',
      submittedDate: '2024-01-15',
      approvedBy: 'Production Manager',
      version: 'Final',
    },
    {
      id: 'ART003',
      orderId: 'PRN002',
      artworkName: 'Business Card Final Art',
      status: 'Needs Revision',
      submittedDate: '2024-01-14',
      approvedBy: null,
      version: 'Draft',
    },
  ]);

  const getStatusColor = (status) => {
    return status === 'Approved'
      ? Colors.success
      : status === 'Pending Approval'
        ? Colors.info
        : Colors.warning;
  };

  const renderCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('ArtworkDetails', { artwork: item })}
      style={styles.card}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.id}>{item.id}</Text>
          <Text style={styles.name}>{item.artworkName}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>
            {item.status}
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.version}>{item.version}</Text>
        <Text style={styles.date}>{item.submittedDate}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Artwork Management" rightIcon="plus" />
      <ScrollView contentContainerStyle={styles.content}>
        <FlatList
          data={artworks}
          renderItem={renderCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default ArtworkScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 12 },
  card: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
    elevation: 3,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  id: { fontSize: FontSize.md, fontFamily: FontFamily.bold, color: Colors.TitleColor, marginBottom: 4 },
  name: { fontSize: FontSize.sm, fontFamily: FontFamily.regular, color: Colors.lableColor },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.neutral.border },
  version: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  date: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
});

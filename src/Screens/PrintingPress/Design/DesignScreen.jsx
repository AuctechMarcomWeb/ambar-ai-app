import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const DesignScreen = ({ navigation }) => {
  const [designs, setDesigns] = useState([
    {
      id: 'DSN001',
      orderId: 'PRN001',
      designName: 'Magazine Cover & Layout',
      designer: 'Sarah Johnson',
      status: 'Under Review',
      createdDate: '2024-01-16',
      version: 'v2.0',
      pages: 32,
    },
    {
      id: 'DSN002',
      orderId: 'PRN003',
      designName: 'Book Cover Design',
      designer: 'Michael Brown',
      status: 'Approved',
      createdDate: '2024-01-15',
      version: 'v1.5',
      pages: 1,
    },
    {
      id: 'DSN003',
      orderId: 'PRN002',
      designName: 'Business Card Design',
      designer: 'Emma Davis',
      status: 'Revision Required',
      createdDate: '2024-01-14',
      version: 'v1.0',
      pages: 1,
    },
  ]);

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

  const renderDesignCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('DesignDetails', { design: item })}
      style={styles.designCard}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.designId}>{item.id}</Text>
          <Text style={styles.designName}>{item.designName}</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) + '20' },
          ]}
        >
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.designer}>Designer: {item.designer}</Text>
      <View style={styles.cardFooter}>
        <Text style={styles.version}>v{item.version}</Text>
        <Text style={styles.pages}>{item.pages} page(s)</Text>
        <Text style={styles.date}>{item.createdDate}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Design Management" rightIcon="plus" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          data={designs}
          renderItem={renderDesignCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default DesignScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 16, paddingVertical: 12 },
  separator: { height: 12 },
  designCard: {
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
  designId: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 4,
  },
  designName: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  statusText: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold },
  designer: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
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
  version: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  pages: { fontSize: FontSize.xs, fontFamily: FontFamily.semiBold, color: Colors.TitleColor },
  date: { fontSize: FontSize.xs, fontFamily: FontFamily.regular, color: Colors.lableColor },
});

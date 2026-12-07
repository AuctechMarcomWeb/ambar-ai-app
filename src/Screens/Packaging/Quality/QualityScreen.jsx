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

const QualityScreen = ({ navigation }) => {
  const [qualityChecks, setQualityChecks] = useState([
    {
      id: 'QC001',
      orderId: 'ORD001',
      batchNo: 'BATCH001',
      checkDate: '2024-01-20',
      inspector: 'Quality Inspector - A',
      samplesChecked: 100,
      defectiveUnits: 2,
      defectRate: 2.0,
      status: 'Passed',
      notes: 'Minor surface defects on 2 units',
    },
    {
      id: 'QC002',
      orderId: 'ORD002',
      batchNo: 'BATCH002',
      checkDate: '2024-01-21',
      inspector: 'Quality Inspector - B',
      samplesChecked: 150,
      defectiveUnits: 0,
      defectRate: 0,
      status: 'Passed',
      notes: 'All units meet quality standards',
    },
    {
      id: 'QC003',
      orderId: 'ORD004',
      batchNo: 'BATCH003',
      checkDate: '2024-01-22',
      inspector: 'Quality Inspector - A',
      samplesChecked: 120,
      defectiveUnits: 5,
      defectRate: 4.17,
      status: 'Failed',
      notes: 'Color mismatch and packaging issues detected',
    },
  ]);

  const getStatusColor = (status) => {
    return status === 'Passed' ? Colors.success : Colors.danger;
  };

  const getStatusIcon = (status) => {
    return status === 'Passed' ? 'check-circle' : 'close-circle';
  };

  const renderQCCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('QualityDetails', { qc: item })}
      style={styles.qcCard}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.qcId}>{item.id}</Text>
          <Text style={styles.batchNo}>Batch: {item.batchNo}</Text>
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

      <Text style={styles.inspector}>Inspector: {item.inspector}</Text>

      <View style={styles.cardContent}>
        <View style={styles.contentItem}>
          <Text style={styles.label}>Samples</Text>
          <Text style={styles.value}>{item.samplesChecked}</Text>
        </View>
        <View style={styles.contentItem}>
          <Text style={styles.label}>Defective</Text>
          <Text style={[styles.value, { color: Colors.danger }]}>
            {item.defectiveUnits}
          </Text>
        </View>
        <View style={styles.contentItem}>
          <Text style={styles.label}>Defect Rate</Text>
          <Text
            style={[
              styles.value,
              {
                color:
                  item.defectRate === 0
                    ? Colors.success
                    : item.defectRate < 2
                      ? Colors.warning
                      : Colors.danger,
              },
            ]}
          >
            {item.defectRate}%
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
        title="Quality Control"
        rightIcon="plus"
        onRightPress={() => navigation.navigate('CreateQCCheck')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          data={qualityChecks}
          renderItem={renderQCCard}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </ScrollView>
    </View>
       </AppLayout>
  );
};

export default QualityScreen;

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
  qcCard: {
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
  qcId: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
    marginBottom: 2,
  },
  batchNo: {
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
  inspector: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginBottom: 10,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.border,
  },
  contentItem: {
    flex: 1,
    alignItems: 'center',
  },
  label: {
    fontSize: FontSize.xs,
    fontFamily: FontFamily.regular,
    color: Colors.lableColor,
    marginBottom: 4,
  },
  value: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.bold,
    color: Colors.TitleColor,
  },
});

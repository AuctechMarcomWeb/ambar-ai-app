import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';
import { FontFamily } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import { navigateTo } from '../../navigation/navigationRef';

const ReportDetails = ({ navigation, route }) => {
  const report = route?.params?.report || {};

  const title = report.title || 'Report';
  const description = report.description || '';
  const iconName = report.icon || 'file-chart-outline';
  const iconColor = report.color || colors.primary || '#1E9E3A';
  const iconBg = report.bg || colors.primaryLight || '#E6F6E8';
  const status = report.status || 'Live';
  const statusColor = report.statusColor || colors.primary || '#1E9E3A';
  const metrics = Array.isArray(report.metrics) ? report.metrics : [];
  const sections = Array.isArray(report.sections) ? report.sections : [];

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigateTo('ReportsList');
    }
  };

  return (
    <AppLayout statusBarColor={colors.primary2 || '#0B1F5C'}>
      <View style={styles.screen}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.primary2 || '#0B1F5C'}
        />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={handleBack}
            activeOpacity={0.75}
          >
            <Icon name="arrow-left" size={22} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* Report Hero */}
          <View style={styles.heroCard}>
            <View style={[styles.heroIcon, { backgroundColor: iconBg }]}>
              <Icon name={iconName} size={27} color={iconColor} />
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.heroTitle} numberOfLines={2}>
                {title}
              </Text>
              <Text style={styles.heroSub} numberOfLines={1}>
                {description || 'Live workflow report'}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: iconBg }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>
                {status}
              </Text>
            </View>
          </View>

          {/* Info */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>Report Information</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="calendar-outline" size={17} color={colors.accent} />
              <Text style={styles.infoLabel}>Period</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {report.dateRange || 'Current workflow'}
              </Text>
            </View>
            <View style={styles.rowDivider} />
            <View style={styles.infoRow}>
              <Icon name="clock-outline" size={17} color={colors.primary} />
              <Text style={styles.infoLabel}>Generated</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {report.generatedOn || '—'}
              </Text>
            </View>
          </View>

          {/* Metrics */}
          {metrics.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Key Metrics</Text>
              </View>
              <View style={styles.metricsRow}>
                {metrics.map(metric => (
                  <View key={metric.label} style={styles.metricBox}>
                    <Text style={styles.metricValue} numberOfLines={1}>
                      {metric.value}
                    </Text>
                    <Text style={styles.metricLabel} numberOfLines={1}>
                      {metric.label}
                    </Text>
                  </View>
                ))}
              </View>
              {/* All zero → tell the user why, instead of a blank-looking report */}
              {metrics.every(m => Number(m.value) === 0) && (
                <View style={styles.emptyPeriodBox}>
                  <Icon name="calendar-search" size={16} color={colors.info || '#2563EB'} />
                  <Text style={styles.highlightText}>
                    No activity in the selected period ({report.dateRange || 'Today'}). Go back and choose 7 Days or 30 Days to see earlier trips.
                  </Text>
                </View>
              )}
              {!!report.highlight && (
                <View style={styles.highlightBox}>
                  <Icon
                    name="lightbulb-on-outline"
                    size={16}
                    color={colors.warning || '#F59E0B'}
                  />
                  <Text style={styles.highlightText}>{report.highlight}</Text>
                </View>
              )}
            </View>
          )}

          {/* Detail sections from live data */}
          {sections.map(section => (
            <View key={section.title} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>{section.title}</Text>
              </View>
              <View style={styles.rowsCard}>
                {(section.rows || []).length ? (
                  section.rows.map((row, index) => (
                    <View
                      key={`${row.label}-${index}`}
                      style={[
                        styles.dataRow,
                        index !== section.rows.length - 1 && styles.dataRowDivider,
                      ]}
                    >
                      <Text style={styles.dataLabel} numberOfLines={2}>
                        {row.label}
                      </Text>
                      <Text style={styles.dataValue} numberOfLines={2}>
                        {row.value}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noData}>No records available</Text>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    backgroundColor: colors.primary2 || '#0B1F5C',
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.glass || 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerPlaceholder: {
    width: 36,
    height: 36,
  },

  headerTitle: {
    flex: 1,
    marginHorizontal: 12,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.white,
  },

  content: {
    padding: 16,
    paddingBottom: 30,
  },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 15,
    marginBottom: 16,
  },

  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  heroInfo: {
    flex: 1,
  },

  heroTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FontFamily?.bold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  heroSub: {
    fontSize: 11,
    color: colors.textSecondary || '#64748B',
    marginTop: 4,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },

  section: {
    backgroundColor: colors.cardColor || '#FFFFFF',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.neutral?.border || '#E2E8F0',
    padding: 15,
    marginBottom: 14,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  sectionAccent: {
    width: 4,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.primary || '#1E9E3A',
    marginRight: 8,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FontFamily?.semiBold || undefined,
    color: colors.TitleColor || '#111A3A',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 34,
    gap: 9,
  },

  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary || '#64748B',
  },

  infoValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.TitleColor || '#111A3A',
    textAlign: 'right',
  },

  // Line under each data row (the old rowDivider has height: 1 and squashed the rows)
  dataRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral?.border || '#E2E8F0',
  },

  rowDivider: {
    height: 1,
    backgroundColor: colors.neutral?.border || '#E2E8F0',
    marginVertical: 4,
  },

  metricsRow: {
    flexDirection: 'row',
    gap: 9,
  },

  metricBox: {
    flex: 1,
    backgroundColor: colors.cardColorLight || '#F8FAFC',
    borderRadius: 9,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },

  metricValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary || '#1E9E3A',
  },

  metricLabel: {
    fontSize: 10,
    color: colors.textSecondary || '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },

  highlightBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.warningBg || 'rgba(245,158,11,0.14)',
    borderRadius: 9,
    padding: 11,
    marginTop: 12,
    gap: 8,
  },

  emptyPeriodBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.infoBg || 'rgba(37,99,235,0.12)',
    borderRadius: 9,
    padding: 11,
    marginTop: 12,
    gap: 8,
  },

  highlightText: {
    flex: 1,
    fontSize: 11,
    color: colors.TitleColor || '#111A3A',
    lineHeight: 17,
  },

  rowsCard: {
    borderRadius: 9,
  },

  dataRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 12,
  },

  dataLabel: {
    flex: 1,
    fontSize: 12,
    color: colors.TitleColor || '#111A3A',
  },

  dataValue: {
    maxWidth: '45%',
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary || '#64748B',
    textAlign: 'right',
  },

  noData: {
    fontSize: 12,
    color: colors.textMuted || '#94A3B8',
    textAlign: 'center',
    paddingVertical: 16,
  },
});

export default ReportDetails;

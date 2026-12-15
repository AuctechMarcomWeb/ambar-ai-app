// Simple list layout used by the role "All →" screens (Transport/<Role>/...).
// Each screen loads its own data and passes ready rows here.
// row: { id, title, subtitle, meta, badge, tone, icon, route, params }
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../themes/colors';
import { SubShell } from '../Workflow/Shells';
import { TONES, Pill, EmptyState } from '../Workflow/WorkflowUI';

const TripListView = ({
  navigation,
  title,
  summary, // short line on top, e.g. "5 bills pending"
  tabs, // optional [{ key, label }]
  activeTab,
  onTab,
  rows = [],
  loading,
  onRefresh,
  emptyText = 'Nothing here',
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SubShell navigation={navigation} title={title} scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
          />
        }
      >
        {tabs?.length ? (
          <View style={styles.tabs}>
            {tabs.map(t => {
              const on = t.key === activeTab;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => onTab?.(t.key)}
                  style={[styles.tab, on && styles.tabOn]}
                >
                  <Text style={[styles.tabText, on && styles.tabTextOn]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {summary ? <Text style={styles.summary}>{summary}</Text> : null}

        {loading && !refreshing ? (
          <ActivityIndicator color={Colors.primary} style={styles.loader} />
        ) : rows.length === 0 ? (
          <EmptyState text={emptyText} />
        ) : (
          rows.map(row => {
            const tone = TONES[row.tone] || TONES.purple;
            return (
              <TouchableOpacity
                key={row.id}
                activeOpacity={row.route ? 0.75 : 1}
                disabled={!row.route}
                onPress={() => navigation?.navigate?.(row.route, row.params)}
                style={styles.row}
              >
                <View style={[styles.icon, { backgroundColor: tone.bg }]}>
                  <MaterialCommunityIcons
                    name={row.icon || 'truck-outline'}
                    size={20}
                    color={tone.fg}
                  />
                </View>
                <View style={styles.body}>
                  <Text style={styles.title} numberOfLines={1}>
                    {row.title}
                  </Text>
                  {row.subtitle ? (
                    <Text style={styles.subtitle} numberOfLines={2}>
                      {row.subtitle}
                    </Text>
                  ) : null}
                  {row.meta ? (
                    <Text style={styles.meta} numberOfLines={1}>
                      {row.meta}
                    </Text>
                  ) : null}
                </View>
                {row.badge ? <Pill label={row.badge} tone={row.tone} /> : null}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SubShell>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  tabOn: { backgroundColor: Colors.primary2, borderColor: Colors.primary2 },
  tabText: { fontSize: 12, fontWeight: '700', color: Colors.SecondTitleColor },
  tabTextOn: { color: Colors.white },
  summary: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 10,
  },
  loader: { marginTop: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: Colors.cardColor,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: Colors.TitleColor },
  subtitle: { fontSize: 12, color: Colors.SecondTitleColor, marginTop: 2 },
  meta: { fontSize: 11, color: Colors.textMuted, marginTop: 3 },
});

export default TripListView;

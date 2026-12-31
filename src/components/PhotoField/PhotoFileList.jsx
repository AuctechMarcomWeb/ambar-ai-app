// Already uploaded photos as a compact list (no big previews):
// "2 images uploaded" + one row per file name. Tapping a row opens the photo.
// <PhotoFileList urls={trip.loadingPhotos} label="Loading photos" />
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';

/** "https://…/trips/abc123.jpg?x=1" → "abc123.jpg" */
export const photoFileName = (url, i = 0) => {
  const last = String(url || '').split('?')[0].split('#')[0].split('/').filter(Boolean).pop() || '';
  try {
    return decodeURIComponent(last) || `Image ${i + 1}`;
  } catch {
    return last || `Image ${i + 1}`;
  }
};

const PhotoFileList = ({ urls = [], label, style }) => {
  const [open, setOpen] = useState('');
  const [loading, setLoading] = useState(false);
  const list = (urls || []).filter(Boolean);
  if (!list.length) return null;

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.head}>
        <MaterialCommunityIcons name="image-multiple-outline" size={16} color={colors.success} />
        <Text style={styles.count}>
          {list.length} image{list.length > 1 ? 's' : ''} uploaded
          {label ? <Text style={styles.label}> · {label}</Text> : null}
        </Text>
      </View>
      {list.map((url, i) => (
        <TouchableOpacity
          key={url}
          style={styles.row}
          activeOpacity={0.7}
          onPress={() => {
            setLoading(true);
            setOpen(url);
          }}
          accessibilityLabel={`Open image ${i + 1}`}
        >
          <MaterialCommunityIcons name="file-image-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.name} numberOfLines={1} ellipsizeMode="middle">
            {photoFileName(url, i)}
          </Text>
          <MaterialCommunityIcons name="eye-outline" size={16} color={colors.primary} />
        </TouchableOpacity>
      ))}

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen('')}>
        <View style={styles.viewer}>
          <TouchableOpacity style={styles.close} onPress={() => setOpen('')} hitSlop={10}>
            <MaterialCommunityIcons name="close" size={26} color={colors.white} />
          </TouchableOpacity>
          {loading ? <ActivityIndicator color={colors.white} style={styles.spinner} /> : null}
          {open ? (
            <Image
              source={{ uri: open }}
              style={styles.full}
              resizeMode="contain"
              onLoadEnd={() => setLoading(false)}
            />
          ) : null}
          <Text style={styles.viewerName} numberOfLines={1}>
            {photoFileName(open)}
          </Text>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    backgroundColor: colors.cardColorLight,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  count: { fontSize: 12.5, fontWeight: '800', color: colors.TitleColor },
  label: { fontWeight: '600', color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  name: { flex: 1, fontSize: 12.5, color: colors.TitleColor },
  viewer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: { position: 'absolute', top: 48, right: 20, zIndex: 2 },
  spinner: { position: 'absolute' },
  full: { width: '100%', height: '78%' },
  viewerName: { color: colors.white, fontSize: 12.5, marginTop: 12, paddingHorizontal: 24 },
});

export default PhotoFileList;

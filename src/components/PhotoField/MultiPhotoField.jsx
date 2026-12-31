// Several photos in one field (thumbnail grid + "Add photo" tile).
// <MultiPhotoField photos={useMultiPhotoUpload(5)} label="Loading photos" required min={1} />
import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';

const MultiPhotoField = ({
  photos, // useMultiPhotoUpload() result
  label,
  required,
  min = 1,
  title = 'Photo',
  disabled,
  style,
}) => {
  const { items, max, full } = photos;

  return (
    <View style={[styles.wrap, style]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? (
            <Text style={styles.req}> *</Text>
          ) : (
            <Text style={styles.optional}> (optional)</Text>
          )}
          <Text style={styles.optional}>
            {'  '}
            {items.length}/{max}
          </Text>
        </Text>
      ) : null}

      <View style={styles.grid}>
        {items.map((p, i) => (
          <View key={p.id} style={styles.tile}>
            <Image source={{ uri: p.uri }} style={styles.img} />
            {p.status === 'uploading' ? (
              <View style={styles.overlay}>
                <ActivityIndicator size="small" color={colors.white} />
              </View>
            ) : p.status === 'failed' ? (
              <TouchableOpacity
                style={[styles.overlay, styles.failed]}
                onPress={() => photos.retry(p.id)}
                disabled={disabled}
                accessibilityLabel={`Retry photo ${i + 1}`}
              >
                <MaterialCommunityIcons name="refresh" size={20} color={colors.white} />
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.okBadge}>
                <MaterialCommunityIcons name="check" size={12} color={colors.white} />
              </View>
            )}
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => photos.remove(p.id)}
              disabled={disabled}
              hitSlop={6}
              accessibilityLabel={`Remove photo ${i + 1}`}
            >
              <MaterialCommunityIcons name="close" size={14} color={colors.white} />
            </TouchableOpacity>
          </View>
        ))}

        {!full ? (
          <TouchableOpacity
            style={[styles.tile, styles.addTile]}
            onPress={() => photos.pick(title)}
            disabled={disabled}
            activeOpacity={0.85}
            accessibilityLabel="Add photo"
          >
            <MaterialCommunityIcons name="camera-plus-outline" size={24} color={colors.primary} />
            <Text style={styles.addText}>Add photo</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={styles.hint}>
        {photos.failed
          ? 'A photo failed to upload – tap it to retry, or remove it.'
          : photos.uploading
          ? 'Uploading… · फोटो अपलोड हो रही है'
          : required && items.length < min
          ? `Add at least ${min} photo${min > 1 ? 's' : ''} (up to ${max}).`
          : `Up to ${max} photos.`}
      </Text>
    </View>
  );
};

/** Submit label while the photos are not ready */
export const multiPhotoButtonLabel = (photos, required, normalLabel) => {
  if (photos.uploading) return 'Uploading photos… · अपलोड हो रही है';
  if (photos.failed) return 'Photo failed – Retry or remove';
  if (required && !photos.count) return 'Add photo first · पहले फोटो लगाएँ';
  return normalLabel;
};

/** Submit stays disabled while photos upload / failed / missing (if required) */
export const multiPhotoBlocksSubmit = (photos, required) =>
  photos.uploading || photos.failed || (required && !photos.ready);

const TILE = 92;
const styles = StyleSheet.create({
  wrap: { marginTop: 12 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.labelColor,
    marginBottom: 6,
  },
  req: { color: colors.requiredColor },
  optional: { color: colors.textSecondary, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.cardColorLight,
  },
  img: { width: '100%', height: '100%' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  failed: { backgroundColor: 'rgba(229,57,53,0.6)' },
  retryText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  okBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight || colors.primaryBg,
  },
  addText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: 6 },
});

export default MultiPhotoField;

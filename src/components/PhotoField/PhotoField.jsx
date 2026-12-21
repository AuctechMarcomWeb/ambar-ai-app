// Photo input for forms, driven by usePhotoUpload():
// pick button → preview + live upload status + Retry / Change / Remove.
//
// <PhotoField photo={photo} label="Invoice photo" required title="Invoice Photo" />
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';

const PhotoField = ({
  photo, // usePhotoUpload() result
  label,
  required,
  title = 'Photo',
  placeholder = 'Capture / select photo',
  disabled,
  style,
}) => {
  const { uri, uploading, ready, failed } = photo;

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
        </Text>
      ) : null}

      {!uri ? (
        <TouchableOpacity
          style={styles.pickBtn}
          onPress={() => photo.pick(title)}
          activeOpacity={0.85}
          disabled={disabled}
        >
          <MaterialCommunityIcons
            name="camera-plus-outline"
            size={20}
            color={colors.primary}
          />
          <Text style={styles.pickText}>{placeholder}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.card}>
          <Image source={{ uri }} style={styles.preview} />
          <View style={styles.statusRow}>
            {uploading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <MaterialCommunityIcons
                name={ready ? 'check-circle' : 'alert-circle-outline'}
                size={17}
                color={ready ? colors.success : colors.danger}
              />
            )}
            <Text
              style={[
                styles.statusText,
                { color: failed ? colors.danger : ready ? colors.success : colors.primary },
              ]}
              numberOfLines={2}
            >
              {uploading
                ? 'Uploading photo… · फोटो अपलोड हो रही है'
                : ready
                ? 'Photo uploaded ✓ · फोटो तैयार'
                : 'Upload failed – tap Retry · फिर से कोशिश करें'}
            </Text>
          </View>
          <View style={styles.actions}>
            {failed ? (
              <TouchableOpacity
                style={[styles.actBtn, styles.retryBtn]}
                onPress={photo.retry}
                disabled={disabled}
              >
                <MaterialCommunityIcons
                  name="refresh"
                  size={15}
                  color={colors.white}
                />
                <Text style={[styles.actText, { color: colors.white }]}>
                  Retry
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.actBtn}
              onPress={() => photo.pick(title)}
              disabled={disabled || uploading}
            >
              <MaterialCommunityIcons
                name="camera-retake-outline"
                size={15}
                color={colors.accent}
              />
              <Text style={[styles.actText, { color: colors.accent }]}>
                Change
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actBtn}
              onPress={photo.clear}
              disabled={disabled}
            >
              <MaterialCommunityIcons
                name="delete-outline"
                size={15}
                color={colors.danger}
              />
              <Text style={[styles.actText, { color: colors.danger }]}>
                Remove
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

/** Label for a form's submit button while its photo is not ready. */
export const photoButtonLabel = (photo, required, normalLabel) => {
  if (photo.uploading) return 'Uploading photo… · अपलोड हो रही है';
  if (photo.failed) return 'Photo failed – Retry · फोटो दोबारा भेजें';
  if (required && !photo.hasPhoto) return 'Add photo first · पहले फोटो लगाएँ';
  return normalLabel;
};

/** Submit stays disabled while the photo uploads / failed / is missing (if required). */
export const photoBlocksSubmit = (photo, required) =>
  photo.uploading || photo.failed || (required && !photo.ready);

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
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight || colors.primaryBg,
  },
  pickText: { fontSize: 13.5, fontWeight: '700', color: colors.primary },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    padding: 8,
    backgroundColor: colors.cardColorLight,
  },
  preview: { width: '100%', height: 170, borderRadius: 10 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  statusText: { flex: 1, fontSize: 12.5, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    backgroundColor: colors.cardColor,
  },
  retryBtn: { backgroundColor: colors.danger, borderColor: colors.danger },
  actText: { fontSize: 12, fontWeight: '800' },
});

export default PhotoField;

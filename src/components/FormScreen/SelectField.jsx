// Dropdown field for form screens: tap → searchable option list (small modal).
// options: [{ id, label, sublabel? }]
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Keyboard,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import colors from '../../themes/colors';
import {
  INPUT_HEIGHT,
  INPUT_RADIUS,
  INPUT_FONT_SIZE,
  INPUT_PADDING_H,
  CONTROL_HEIGHT,
} from '../../themes/metrics';
import { useModalKeyboard } from '../../hooks/useKeyboardHeight';

// Show a search box only when the list is long
const SEARCH_MIN = 7;

const SelectField = ({
  label,
  required,
  icon,
  value, // selected option id
  displayValue, // text to show when the selected id is not in options
  placeholder,
  options = [],
  onSelect,
  emptyText = 'No options found.',
  disabled,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const modalKb = useModalKeyboard(0.75);

  const selected = options.find(o => o.id === value);
  const text = selected?.label || displayValue || '';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(o =>
      [o.label, o.sublabel].some(x =>
        String(x || '')
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [options, query]);

  const show = () => {
    Keyboard.dismiss();
    setQuery('');
    setOpen(true);
  };

  const pick = o => {
    setOpen(false);
    onSelect?.(o);
  };

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.req}> *</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={show}
        disabled={disabled}
        style={[styles.row, disabled && styles.rowDisabled]}
      >
        {icon ? (
          <MaterialCommunityIcons
            name={icon}
            size={18}
            color={text ? colors.primary : colors.textMuted}
          />
        ) : null}
        <Text
          style={[styles.rowText, !text && styles.placeholder]}
          numberOfLines={1}
        >
          {text || placeholder || `Select ${label || ''}`}
        </Text>
        <MaterialCommunityIcons
          name="chevron-down"
          size={20}
          color={colors.textSecondary}
        />
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.backdrop, modalKb.backdropStyle]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setOpen(false)}
          />
          <View style={[styles.card, { maxHeight: modalKb.maxHeight }]}>
            <View style={styles.head}>
              <Text style={styles.title}>
                {placeholder || `Select ${label || ''}`}
              </Text>
              <TouchableOpacity
                onPress={() => setOpen(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={colors.TitleColor}
                />
              </TouchableOpacity>
            </View>

            {options.length >= SEARCH_MIN ? (
              <View style={styles.search}>
                <MaterialCommunityIcons
                  name="magnify"
                  size={18}
                  color={colors.textMuted}
                />
                <TextInput
                  style={styles.searchInput}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search…"
                  placeholderTextColor={colors.placeHolderColor}
                  cursorColor={colors.cursorColor}
                />
              </View>
            ) : null}

            <FlatList
              data={filtered}
              keyExtractor={o => String(o.id)}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
              renderItem={({ item: o }) => (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => pick(o)}
                  style={styles.option}
                >
                  <View style={styles.optionText}>
                    <Text style={styles.optionTitle} numberOfLines={1}>
                      {o.label}
                    </Text>
                    {o.sublabel ? (
                      <Text style={styles.optionSub} numberOfLines={1}>
                        {o.sublabel}
                      </Text>
                    ) : null}
                  </View>
                  <MaterialCommunityIcons
                    name={o.id === value ? 'check-circle' : 'chevron-right'}
                    size={19}
                    color={o.id === value ? colors.primary : colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginTop: 10 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.labelColor || colors.SecondTitleColor,
    marginBottom: 6,
  },
  req: { color: colors.requiredColor || colors.danger },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cardColorLight,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: INPUT_PADDING_H,
    // Same height as the input box (WorkflowUI Field)
    height: INPUT_HEIGHT,
  },
  rowDisabled: { opacity: 0.6 },
  rowText: {
    flex: 1,
    fontSize: INPUT_FONT_SIZE,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  placeholder: { color: colors.placeHolderColor, fontWeight: '400' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.TitleColor },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: 10,
    height: CONTROL_HEIGHT,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: INPUT_FONT_SIZE,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  optionText: { flex: 1, marginRight: 8 },
  optionTitle: { fontSize: 15, fontWeight: '700', color: colors.TitleColor },
  optionSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  empty: {
    fontSize: 13,
    color: colors.textSecondary,
    paddingVertical: 16,
    textAlign: 'center',
  },
});

export default SelectField;

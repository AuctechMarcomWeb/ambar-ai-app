// Amber AI – chat history panel (slides in from the left, Gemini-style).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../ScaledText/ScaledText';
import { groupChats } from './chatHistory';
import { AI_GRADIENT } from './VoiceOverlay';

const C = { surface: '#F0F4F9', text: '#1F1F1F', sub: '#5F6368', muted: '#9AA0A6', line: '#E3E8EF', active: '#D3E3FD' };

const timeLabel = ts => {
  const d = new Date(ts);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const HistoryPanel = ({ visible, chats, activeId, onClose, onOpen, onNew, onDelete, onClearAll }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panelW = Math.min(360, Math.round(width * 0.86));
  const slide = useRef(new Animated.Value(0)).current;
  const [query, setQuery] = useState('');
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(slide, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (mounted) {
      Animated.timing(slide, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
        setMounted(false);
        setQuery('');
      });
    }
  }, [visible, mounted, slide]);

  const groups = useMemo(() => groupChats(chats, query), [chats, query]);

  const confirmDelete = chat =>
    Alert.alert('Delete chat?', `"${chat.title}"`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(chat.id) },
    ]);
  const confirmClear = () =>
    Alert.alert('Delete all history?', "This can't be undone.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: onClearAll },
    ]);

  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[s.backdrop, { opacity: slide }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close history" />
      </Animated.View>
      <Animated.View
        style={[
          s.panel,
          { width: panelW, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 },
          { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-panelW, 0] }) }] },
        ]}
      >
        <View style={s.head}>
          <Text style={s.headTitle}>Your chats</Text>
          <Pressable onPress={onClose} hitSlop={10} style={s.iconBtn} accessibilityLabel="Close">
            <MaterialCommunityIcons name="close" size={22} color={C.text} />
          </Pressable>
        </View>

        <Pressable onPress={onNew} style={({ pressed }) => [s.newBtn, pressed && s.pressed]}>
          <LinearGradient colors={AI_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.newIcon}>
            <MaterialCommunityIcons name="plus" size={18} color="#fff" />
          </LinearGradient>
          <Text style={s.newText}>New chat</Text>
        </Pressable>

        <View style={s.search}>
          <MaterialCommunityIcons name="magnify" size={20} color={C.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search chats"
            placeholderTextColor={C.muted}
            style={s.searchInput}
            maxFontSizeMultiplier={1.2}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <MaterialCommunityIcons name="close-circle" size={18} color={C.muted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView style={s.flex} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
          {!chats.length ? (
            <View style={s.empty}>
              <MaterialCommunityIcons name="history" size={36} color={C.muted} />
              <Text style={s.emptyText}>No chats yet. Everything you ask will be saved here.</Text>
            </View>
          ) : !groups.length ? (
            <Text style={s.emptyText}>No chats match "{query}".</Text>
          ) : (
            groups.map(g => (
              <View key={g.title} style={s.group}>
                <Text style={s.groupTitle}>{g.title}</Text>
                {g.items.map(c => {
                  const active = c.id === activeId;
                  const asked = c.count ?? c.questions?.length ?? 0;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => onOpen(c)}
                      onLongPress={() => confirmDelete(c)}
                      style={({ pressed }) => [s.item, active && s.itemActive, pressed && s.itemPressed]}
                    >
                      <MaterialCommunityIcons name="message-text-outline" size={18} color={active ? '#0B57D0' : C.sub} />
                      <View style={s.flex}>
                        <Text style={[s.itemTitle, active && s.itemTitleActive]} numberOfLines={1}>
                          {c.title}
                        </Text>
                        <Text style={s.itemSub} numberOfLines={1}>
                          {asked} {asked === 1 ? 'question' : 'questions'} · {timeLabel(c.updatedAt)}
                        </Text>
                      </View>
                      <Pressable onPress={() => confirmDelete(c)} hitSlop={10} style={s.del} accessibilityLabel="Delete chat">
                        <MaterialCommunityIcons name="trash-can-outline" size={18} color={C.muted} />
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            ))
          )}
        </ScrollView>

        {chats.length ? (
          <Pressable onPress={confirmClear} style={s.clearAll}>
            <MaterialCommunityIcons name="delete-sweep-outline" size={18} color="#D93025" />
            <Text style={s.clearText}>Delete all history</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </Modal>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.75 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    paddingHorizontal: 12,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, marginBottom: 10 },
  headTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: C.text },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 24, padding: 8, paddingRight: 18, alignSelf: 'flex-start', marginBottom: 12 },
  newIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  newText: { fontSize: 15, fontWeight: '600', color: C.text },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.line, borderRadius: 22, paddingHorizontal: 12, height: 44, marginBottom: 8 },
  searchInput: { flex: 1, fontSize: 14.5, color: C.text, paddingVertical: 0 },
  list: { paddingBottom: 12 },
  group: { marginTop: 12 },
  groupTitle: { fontSize: 12.5, fontWeight: '700', color: C.sub, marginLeft: 10, marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 12, paddingRight: 6, borderRadius: 22 },
  itemActive: { backgroundColor: C.active },
  itemPressed: { backgroundColor: C.surface },
  itemTitle: { fontSize: 14.5, color: C.text },
  itemTitleActive: { color: '#0B57D0', fontWeight: '600' },
  itemSub: { fontSize: 11.5, color: C.muted, marginTop: 1 },
  del: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 40, paddingHorizontal: 16 },
  emptyText: { fontSize: 13.5, color: C.sub, textAlign: 'center', marginTop: 12 },
  clearAll: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  clearText: { color: '#D93025', fontWeight: '600', fontSize: 13.5 },
});

export default HistoryPanel;

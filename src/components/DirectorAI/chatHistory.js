// Amber AI chat history – saved on the server (same history in the app and the
// admin panel). The phone keeps a small copy of the list so it shows at once
// and when offline. Chats saved on the phone before the server had history
// are uploaded once.
// list item: { id, title, updatedAt, count, questions[] }
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearAiChats,
  deleteAiChat,
  getAiChat,
  importAiChats,
  listAiChats,
  saveAiChat,
} from '../../api/directorAi';

const MAX_TURNS = 20;
const listKey = userId => `amberAI.chatList.${userId || 'me'}`;
const legacyKey = userId => `amberAI.chats.${userId || 'me'}`; // old phone-only history

let memory = { userId: null, list: [] };

const remember = (userId, list) => {
  const sorted = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  memory = { userId, list: sorted };
  AsyncStorage.setItem(listKey(userId), JSON.stringify(sorted)).catch(() => {});
  return sorted;
};

const readJson = async key => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

// One-time upload of the old phone-only history
const uploadLegacy = async userId => {
  const old = await readJson(legacyKey(userId));
  if (!Array.isArray(old) || !old.length) return false;
  const chats = old
    .map(c => ({
      id: String(c.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64),
      updatedAt: c.updatedAt,
      turns: (c.turns || []).filter(t => t.answer || t.error).slice(-MAX_TURNS),
    }))
    .filter(c => c.id.length >= 4 && c.turns.length)
    .slice(0, 30);
  const res = chats.length ? await importAiChats(chats) : { success: true };
  if (res.success) await AsyncStorage.removeItem(legacyKey(userId)).catch(() => {});
  return res.success && chats.length > 0;
};

/** Cached list right away (may be empty) */
export const cachedChats = async userId => {
  if (memory.userId === userId && memory.list.length) return memory.list;
  const list = await readJson(listKey(userId));
  return Array.isArray(list) ? list : [];
};

/** Fresh list from the server; falls back to the cached list when offline */
export const loadChats = async userId => {
  await uploadLegacy(userId);
  const res = await listAiChats();
  if (res.success && Array.isArray(res.data)) return remember(userId, res.data);
  return cachedChats(userId);
};

/** Full chat (turns) for opening it; null when it can't be loaded */
export const openChatTurns = async id => {
  const res = await getAiChat(id);
  return res.success && Array.isArray(res.data?.turns) ? res.data.turns : null;
};

/** Save one chat; returns the updated list (newest first) */
export const saveChat = async (userId, chat) => {
  const turns = (chat.turns || []).filter(t => t.answer || t.error).slice(-MAX_TURNS);
  const base = await cachedChats(userId);
  if (!turns.length) return base;
  const res = await saveAiChat(chat.id, turns);
  const item = {
    id: chat.id,
    title: res.data?.title || String(turns[0].question).slice(0, 120),
    updatedAt: res.data?.updatedAt || Date.now(),
    count: turns.length,
    questions: turns.map(t => t.question),
  };
  return remember(userId, [item, ...base.filter(c => c.id !== chat.id)].slice(0, 50));
};

export const deleteChat = async (userId, id) => {
  await deleteAiChat(id);
  return remember(userId, (await cachedChats(userId)).filter(c => c.id !== id));
};

export const clearChats = async userId => {
  await clearAiChats();
  return remember(userId, []);
};

// "Today" / "Yesterday" / "Previous 7 days" / "Older"
export const groupChats = (list, query = '') => {
  const q = query.trim().toLowerCase();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  const yesterday = today - 86400000;
  const week = today - 6 * 86400000;
  const groups = [
    { title: 'Today', items: [] },
    { title: 'Yesterday', items: [] },
    { title: 'Previous 7 days', items: [] },
    { title: 'Older', items: [] },
  ];
  list
    .filter(
      c =>
        !q ||
        String(c.title).toLowerCase().includes(q) ||
        (c.questions || []).some(x => String(x).toLowerCase().includes(q)),
    )
    .forEach(c => {
      const g = c.updatedAt >= today ? 0 : c.updatedAt >= yesterday ? 1 : c.updatedAt >= week ? 2 : 3;
      groups[g].items.push(c);
    });
  return groups.filter(g => g.items.length);
};

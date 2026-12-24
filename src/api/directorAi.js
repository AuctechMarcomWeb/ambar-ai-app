import { createAxiosInstance } from './apiConfig';

// Backend: ambar-ai-backend/routes/directorAi.routes.js → /api/v1/ai  (DIRECTOR / SUPERADMIN)
const aiApi = createAxiosInstance('ai');

const fail = (error, fallback) => ({
  success: false,
  data: null,
  message: error?.response?.data?.message || error?.message || fallback,
  status: error?.response?.status ?? null,
});

/** { configured, snapshotAt } – also builds the data snapshot ahead of the first question */
export const getDirectorAiStatus = async () => {
  try {
    const res = await aiApi.get('/director/status', { timeout: 20000 });
    return { success: true, data: res?.data?.data ?? null, message: '', status: res?.status ?? 200 };
  } catch (error) {
    return fail(error, 'Could not reach the AI assistant.');
  }
};

/**
 * @param {string} question
 * @param {{ role: 'user'|'assistant', content: string }[]} history  earlier turns, oldest first
 * @returns data: { answer, kpis[], table|null, followUps[], meta }
 */
export const askDirectorAi = async (question, history = []) => {
  try {
    const res = await aiApi.post('/director/ask', { question, history }, { timeout: 60000 });
    return { success: true, data: res?.data?.data ?? null, message: '', status: res?.status ?? 200 };
  } catch (error) {
    return fail(error, 'AI could not answer. Please try again.');
  }
};

/* ── Chat history (saved on the server, same in the app and the admin panel) ── */
const ok = res => ({ success: true, data: res?.data?.data ?? null, message: '', status: res?.status ?? 200 });

/** [{ id, title, updatedAt, count, questions[] }] newest first */
export const listAiChats = async () => {
  try {
    return ok(await aiApi.get('/director/chats', { timeout: 20000 }));
  } catch (error) {
    return fail(error, 'Could not load chat history.');
  }
};

/** { id, title, updatedAt, turns[] } */
export const getAiChat = async id => {
  try {
    return ok(await aiApi.get(`/director/chats/${encodeURIComponent(id)}`, { timeout: 20000 }));
  } catch (error) {
    return fail(error, 'Could not open this chat.');
  }
};

export const saveAiChat = async (id, turns) => {
  try {
    return ok(await aiApi.put(`/director/chats/${encodeURIComponent(id)}`, { turns }, { timeout: 20000 }));
  } catch (error) {
    return fail(error, 'Could not save this chat.');
  }
};

export const importAiChats = async chats => {
  try {
    return ok(await aiApi.post('/director/chats/import', { chats }, { timeout: 30000 }));
  } catch (error) {
    return fail(error, 'Could not upload old chats.');
  }
};

export const deleteAiChat = async id => {
  try {
    return ok(await aiApi.delete(`/director/chats/${encodeURIComponent(id)}`, { timeout: 20000 }));
  } catch (error) {
    return fail(error, 'Could not delete this chat.');
  }
};

export const clearAiChats = async () => {
  try {
    return ok(await aiApi.delete('/director/chats', { timeout: 20000 }));
  } catch (error) {
    return fail(error, 'Could not clear history.');
  }
};

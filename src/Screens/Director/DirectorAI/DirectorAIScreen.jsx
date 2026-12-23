// Director – Amber AI screen (opened from the floating AI button on the dashboard).
// Director types or speaks (in-app mic, Hindi / English / Hinglish) a question
// about trips, vehicles, drivers, delays or expenses. Answer: short reply,
// headline numbers, a list as cards, follow-up questions to tap.
// API: POST /ai/director/ask (Claude or Gemini, picked on the server).
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../../themes/colors';
import { TONES } from '../../../components/Workflow/WorkflowUI';
import { SubShell } from '../../../components/Workflow/Shells';
import { Text } from '../../../components/ScaledText/ScaledText';
import { askDirectorAi, getDirectorAiStatus } from '../../../api/directorAi';
import useVoiceInput from '../../../components/DirectorAI/useVoiceInput';

const STARTERS = [
  'Aaj kitni trips late hain?',
  'Is mahine ka kharcha type-wise batao',
  'Abhi factory ke andar kaun si gaadiyan hain?',
  'Sabse zyada delay kis driver ka hai?',
];

const KPI_TONE = { good: 'green', bad: 'red', warn: 'gold', info: 'blue' };
const MAX_TURNS = 20; // older ones drop off

const fmtClock = v => {
  if (!v) return '';
  const d = new Date(v);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

// One answer: text, KPI chips, list as cards, follow-ups
const Answer = ({ turn, onAsk, disabled }) => {
  const a = turn.answer;
  return (
    <View style={s.answer}>
      <View style={s.answerHead}>
        <View style={s.botDot}>
          <MaterialCommunityIcons name="robot-outline" size={14} color={Colors.white} />
        </View>
        <Text style={s.answerLabel}>Amber AI</Text>
        {a.meta ? (
          <Text style={s.meta}>
            data {fmtClock(a.meta.snapshotAt)} · {(a.meta.ms / 1000).toFixed(1)}s
          </Text>
        ) : null}
      </View>

      <Text style={s.answerText} selectable>
        {a.answer}
      </Text>

      {a.kpis?.length ? (
        <View style={s.kpis}>
          {a.kpis.map((k, i) => {
            const t = TONES[KPI_TONE[k.tone]] || TONES.blue;
            return (
              <View key={`${k.label}-${i}`} style={[s.kpi, { backgroundColor: t.bg }]}>
                <Text style={[s.kpiValue, { color: t.fg }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {k.value}
                </Text>
                <Text style={s.kpiLabel} numberOfLines={2}>
                  {k.label}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {a.table?.rows?.length ? (
        <View style={s.list}>
          <Text style={s.listTitle}>{a.table.title}</Text>
          {a.table.rows.map((row, ri) => (
            <View key={ri} style={s.rowCard}>
              <Text style={s.rowTitle} numberOfLines={2}>
                {row[0]}
              </Text>
              {a.table.columns.slice(1).map((col, ci) =>
                row[ci + 1] ? (
                  <View key={col + ci} style={s.kv}>
                    <Text style={s.kvLabel} numberOfLines={1}>
                      {col}
                    </Text>
                    <Text style={s.kvValue} numberOfLines={2}>
                      {row[ci + 1]}
                    </Text>
                  </View>
                ) : null,
              )}
            </View>
          ))}
        </View>
      ) : null}

      {a.followUps?.length ? (
        <View style={s.chips}>
          {a.followUps.map(q => (
            <TouchableOpacity
              key={q}
              style={s.chip}
              activeOpacity={0.8}
              disabled={disabled}
              onPress={() => onAsk(q)}
            >
              <MaterialCommunityIcons name="arrow-top-right" size={13} color={Colors.accent} />
              <Text style={s.chipText} numberOfLines={2}>
                {q}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const DirectorAIScreen = ({ navigation, route }) => {
  const [text, setText] = useState('');
  const [turns, setTurns] = useState([]); // { id, question, answer?, error? }
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState(null); // { configured } | null
  const [voiceHint, setVoiceHint] = useState(false);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const startedWith = useRef(false);

  // Check the key + build the data snapshot so the first answer is quick
  useEffect(() => {
    let alive = true;
    getDirectorAiStatus().then(r => alive && setStatus(r.success ? r.data : { configured: null, error: r.message }));
    return () => {
      alive = false;
    };
  }, []);

  // Opened with a question (e.g. from a dashboard shortcut) → ask it once
  useEffect(() => {
    const q = route?.params?.question;
    if (q && !startedWith.current) {
      startedWith.current = true;
      ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.question]);

  // "Thinking… 3s" counter
  useEffect(() => {
    if (!loading) return undefined;
    setElapsed(0);
    const id = setInterval(() => setElapsed(v => v + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  const ask = async raw => {
    const question = String(raw ?? text).trim();
    if (question.length < 2 || loading) return;
    Keyboard.dismiss();
    setVoiceHint(false);
    setText('');
    const id = Date.now();
    // Earlier answered turns go along so follow-ups ("aur kal ka?") make sense
    const history = turns
      .filter(t => t.answer)
      .slice(-3)
      .flatMap(t => [
        { role: 'user', content: t.question },
        { role: 'assistant', content: t.answer.answer },
      ]);
    setTurns(prev => [...prev, { id, question }].slice(-MAX_TURNS));
    setLoading(true);
    const res = await askDirectorAi(question, history);
    setLoading(false);
    setTurns(prev =>
      prev.map(t =>
        t.id === id
          ? res.success && res.data
            ? { ...t, answer: res.data }
            : { ...t, error: res.message || 'AI could not answer. Please try again.' }
          : t,
      ),
    );
  };

  // Voice: in-app mic → words appear live in the box → sent when the Director stops.
  // Falls back to the keyboard's mic if the app was built without the voice module.
  const voice = useVoiceInput({ onPartial: setText, onFinal: q => ask(q) });
  const toggleVoice = async () => {
    if (voice.listening) {
      voice.stop();
      return;
    }
    Keyboard.dismiss();
    setVoiceHint(false);
    const result = await voice.start();
    if (result === 'unavailable') {
      setVoiceHint(true);
      inputRef.current?.focus();
    }
  };

  const notReady = status && status.configured === false;

  const providerLabel = (status?.providers || [])
    .map(p => (p === 'anthropic' ? 'Claude' : p === 'gemini' ? 'Gemini' : p))
    .join(' + ');

  return (
    <SubShell
      navigation={navigation}
      title="Amber AI"
      scroll={false}
      rightIcon={turns.length ? 'delete-sweep-outline' : undefined}
      onRightPress={() => !loading && setTurns([])}
    >
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={s.flex}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {!turns.length ? (
            <View style={s.hero}>
              <View style={s.heroIcon}>
                <MaterialCommunityIcons name="robot-happy-outline" size={34} color={Colors.accent} />
              </View>
              <Text style={s.heroTitle}>Namaste! Kya jaanna hai?</Text>
              <Text style={s.heroSub}>
                Trips, gaadiyan, drivers, delay ya kharche – kuch bhi poochiye. Mic dabakar boliye ya type kijiye.
              </Text>
              {providerLabel ? <Text style={s.heroMeta}>Powered by {providerLabel}</Text> : null}
            </View>
          ) : null}

        {notReady ? (
          <View style={s.note}>
            <MaterialCommunityIcons name="key-alert-outline" size={16} color={Colors.warning} />
            <Text style={s.noteText}>AI is not set up yet. The admin needs to add the AI key on the server.</Text>
          </View>
        ) : null}

        {/* Conversation */}
        {turns.map(t => (
          <View key={t.id}>
            <View style={s.qWrap}>
              <Text style={s.q}>{t.question}</Text>
            </View>
            {t.answer ? (
              <Answer turn={t} onAsk={ask} disabled={loading} />
            ) : t.error ? (
              <View style={s.err}>
                <Text style={s.errText}>{t.error}</Text>
                <TouchableOpacity onPress={() => ask(t.question)} disabled={loading} hitSlop={8}>
                  <Text style={s.retry}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={s.thinking}>
                <ActivityIndicator size="small" color={Colors.accent} />
                <Text style={s.thinkingText}>Data dekh raha hoon… {elapsed}s</Text>
              </View>
            )}
          </View>
        ))}

        {/* Starter questions */}
        {!turns.length ? (
          <View style={s.chips}>
            {STARTERS.map(q => (
              <TouchableOpacity key={q} style={s.chip} activeOpacity={0.8} onPress={() => ask(q)} disabled={loading}>
                <MaterialCommunityIcons name="lightning-bolt-outline" size={13} color={Colors.accent} />
                <Text style={s.chipText} numberOfLines={2}>
                  {q}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        </ScrollView>

        <View style={s.bottom}>
        {voice.listening ? (
          <TouchableOpacity style={s.listening} onPress={voice.stop} activeOpacity={0.85}>
            <View style={s.recDot} />
            <Text style={s.listeningText} numberOfLines={3}>
              {text ? text : 'Sun raha hoon… boliye (Hindi / English)'}
            </Text>
            <Text style={s.stopText}>Stop</Text>
          </TouchableOpacity>
        ) : null}

        {voice.error ? (
          <View style={s.err}>
            <Text style={s.errText}>{voice.error}</Text>
            <TouchableOpacity onPress={voice.clearError} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={16} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        ) : null}

        {voiceHint ? (
          <View style={s.voiceHint}>
            <MaterialCommunityIcons name="microphone" size={16} color={Colors.accent} />
            <Text style={s.voiceHintText}>
              Keyboard ke 🎤 mic par tap karke boliye (Hindi ya English), phir Send dabaiye.
            </Text>
            <TouchableOpacity onPress={() => setVoiceHint(false)} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Input */}
        <View style={s.inputRow}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            placeholder="Kuch bhi poochiye… e.g. UP32AB1234 abhi kahan hai?"
            placeholderTextColor={Colors.textMuted}
            style={s.input}
            multiline
            maxLength={1000}
            maxFontSizeMultiplier={1.25}
            returnKeyType="send"
            blurOnSubmit
            onSubmitEditing={() => ask()}
            editable={!loading && !voice.listening}
          />
          <TouchableOpacity
            style={[s.micBtn, voice.listening && s.micOn]}
            onPress={toggleVoice}
            activeOpacity={0.8}
            disabled={loading}
          >
            <MaterialCommunityIcons
              name={voice.listening ? 'stop' : 'microphone'}
              size={22}
              color={voice.listening ? Colors.white : Colors.accent}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.sendBtn, (loading || text.trim().length < 2) && s.dim]}
            onPress={() => ask()}
            activeOpacity={0.8}
            disabled={loading || text.trim().length < 2}
          >
            {loading ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <MaterialCommunityIcons name="send" size={20} color={Colors.white} />
            )}
          </TouchableOpacity>
        </View>
        </View>
      </KeyboardAvoidingView>
    </SubShell>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  scroll: { padding: 14, paddingBottom: 20, flexGrow: 1 },
  hero: { alignItems: 'center', paddingVertical: 22, paddingHorizontal: 10 },
  heroIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: { fontSize: 19, fontWeight: '800', color: Colors.TitleColor, textAlign: 'center' },
  heroSub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  heroMeta: { fontSize: 11, color: Colors.textMuted, marginTop: 8 },
  bottom: {
    backgroundColor: Colors.cardColor,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.neutral.border,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  note: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: Colors.warningBg || '#FEF3C7',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  noteText: { flex: 1, fontSize: 12, color: Colors.TitleColor },
  qWrap: { alignItems: 'flex-end', marginBottom: 8 },
  q: {
    maxWidth: '88%',
    backgroundColor: Colors.accent,
    color: Colors.white,
    fontSize: 13.5,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderBottomRightRadius: 4,
    overflow: 'hidden',
  },
  answer: {
    backgroundColor: Colors.cardColorLight,
    borderRadius: 14,
    borderTopLeftRadius: 4,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  answerHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  botDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerLabel: { fontSize: 12.5, fontWeight: '800', color: Colors.accent },
  meta: { marginLeft: 'auto', fontSize: 10.5, color: Colors.textMuted },
  answerText: { fontSize: 14, lineHeight: 20, color: Colors.TitleColor },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  kpi: { width: '48.5%', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 10, marginBottom: 8 },
  kpiValue: { fontSize: 18, fontWeight: '800' },
  kpiLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  list: { marginTop: 6 },
  listTitle: { fontSize: 13, fontWeight: '800', color: Colors.TitleColor, marginBottom: 6 },
  rowCard: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    padding: 10,
    marginBottom: 6,
  },
  rowTitle: { fontSize: 13.5, fontWeight: '800', color: Colors.TitleColor, marginBottom: 4 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2, gap: 10 },
  kvLabel: { fontSize: 12, color: Colors.textSecondary, flexShrink: 0, maxWidth: '45%' },
  kvValue: { fontSize: 12.5, fontWeight: '700', color: Colors.TitleColor, flexShrink: 1, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    backgroundColor: Colors.primaryBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: Colors.accent, flexShrink: 1 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, marginBottom: 8 },
  thinkingText: { fontSize: 12.5, color: Colors.textSecondary },
  err: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.dangerBg,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errText: { flex: 1, fontSize: 12.5, color: Colors.danger },
  retry: { fontWeight: '800', color: Colors.danger },
  voiceHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primaryBg,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  voiceHintText: { flex: 1, fontSize: 12, color: Colors.TitleColor },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.cardColorLight,
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'ios' ? 13 : 10,
    paddingBottom: Platform.OS === 'ios' ? 13 : 10,
    fontSize: 14,
    color: Colors.TitleColor,
  },
  micBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micOn: { backgroundColor: Colors.danger },
  listening: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.dangerBg,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.danger },
  listeningText: { flex: 1, fontSize: 13.5, color: Colors.TitleColor, fontWeight: '600' },
  stopText: { fontWeight: '800', color: Colors.danger },
  dim: { opacity: 0.45 },
});

export default DirectorAIScreen;

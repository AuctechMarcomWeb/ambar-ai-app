// Director – Amber AI (opened from the floating AI button on the dashboard).
// Gemini-style chat: gradient greeting, suggestion cards, clean answers with
// number cards / list cards / follow-ups, pill input bar, and a full-screen
// voice mode (Hindi / English / Hinglish).
// API: POST /ai/director/ask (Claude or Gemini, picked on the server).
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from '../../../components/common/LinearGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, {
  Defs,
  LinearGradient as SvgGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

import { Text } from '../../../components/ScaledText/ScaledText';
import { askDirectorAi, getDirectorAiStatus } from '../../../api/directorAi';
import useVoiceInput from '../../../components/DirectorAI/useVoiceInput';
import useSpeaker from '../../../components/DirectorAI/useSpeaker';
import useKeyboardHeight from '../../../hooks/useKeyboardHeight';
import HistoryPanel from '../../../components/DirectorAI/HistoryPanel';
import {
  cachedChats,
  clearChats,
  deleteChat,
  loadChats,
  openChatTurns,
  saveChat,
} from '../../../components/DirectorAI/chatHistory';
import VoiceOverlay, {
  AI_GRADIENT,
} from '../../../components/DirectorAI/VoiceOverlay';

const C = {
  bg: '#FFFFFF',
  surface: '#F0F4F9',
  text: '#1F1F1F',
  sub: '#5F6368',
  muted: '#9AA0A6',
  line: '#E3E8EF',
};

const STARTERS = [
  {
    q: 'How many trips are late today, and why?',
    icon: 'clock-alert-outline',
    tint: '#E8F0FE',
    fg: '#1A73E8',
  },
  {
    q: "Show this month's expenses by type",
    icon: 'cash-multiple',
    tint: '#E6F4EA',
    fg: '#188038',
  },
  {
    q: 'Which vehicles are inside the factory right now?',
    icon: 'truck-outline',
    tint: '#F3E8FD',
    fg: '#8E24AA',
  },
  {
    q: 'Which driver has the most delays?',
    icon: 'account-alert-outline',
    tint: '#FCE8E6',
    fg: '#D93025',
  },
  {
    q: 'Which vehicle documents expire soon?',
    icon: 'file-alert-outline',
    tint: '#FEF7E0',
    fg: '#B06000',
  },
];

const TONE = {
  good: { fg: '#188038', bg: '#E6F4EA' },
  bad: { fg: '#D93025', bg: '#FCE8E6' },
  warn: { fg: '#B06000', bg: '#FEF7E0' },
  info: { fg: '#1A73E8', bg: '#E8F0FE' },
};
const PROVIDER = { anthropic: 'Claude', gemini: 'Gemini' };
const MAX_TURNS = 20;

const greetingWord = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

// Gradient text (greeting) via SVG
const GradientTitle = ({ text, size = 32 }) => (
  <Svg height={size * 1.35} width="100%">
    <Defs>
      <SvgGradient id="aiTitle" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={AI_GRADIENT[0]} />
        <Stop offset="0.55" stopColor={AI_GRADIENT[1]} />
        <Stop offset="1" stopColor={AI_GRADIENT[2]} />
      </SvgGradient>
    </Defs>
    <SvgText
      fill="url(#aiTitle)"
      fontSize={size}
      fontWeight="700"
      x="0"
      y={size * 1.05}
    >
      {text}
    </SvgText>
  </Svg>
);

// Sparkle avatar; spins while thinking
const Sparkle = ({ spinning, size = 28 }) => {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!spinning) return undefined;
    const a = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    a.start();
    return () => a.stop();
  }, [spinning, spin]);
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <LinearGradient
        colors={AI_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          s.sparkle,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <MaterialCommunityIcons
          name="star-four-points"
          size={size * 0.55}
          color="#fff"
        />
      </LinearGradient>
    </Animated.View>
  );
};

// Shimmer lines while the answer is coming
const Thinking = ({ elapsed }) => {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [pulse]);
  const opacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });
  return (
    <View style={s.aiRow}>
      <Sparkle spinning />
      <View style={s.aiBody}>
        <Text style={s.thinkingText}>
          Checking your data… {elapsed}s
        </Text>
        {[0.92, 0.75, 0.55].map(w => (
          <Animated.View
            key={w}
            style={[s.shimmer, { width: `${w * 100}%`, opacity }]}
          >
            <LinearGradient
              colors={['#E8F0FE', '#F3E8FD', '#FCE8F1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

// One AI answer: text, number cards, list cards, actions, follow-ups
const Answer = ({ turn, onAsk, onRetry, busy, speaking, onSpeak }) => {
  const a = turn.answer;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  }, [fade]);
  return (
    <Animated.View
      style={[
        s.aiRow,
        {
          opacity: fade,
          transform: [
            {
              translateY: fade.interpolate({
                inputRange: [0, 1],
                outputRange: [8, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Sparkle />
      <View style={s.aiBody}>
        <Text style={s.answerText} selectable>
          {a.answer}
        </Text>

        {a.kpis?.length ? (
          <View style={s.kpis}>
            {a.kpis.map((k, i) => {
              const t = TONE[k.tone] || TONE.info;
              return (
                <View
                  key={`${k.label}-${i}`}
                  style={[s.kpi, { backgroundColor: t.bg }]}
                >
                  <Text
                    style={[s.kpiValue, { color: t.fg }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                  >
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
            {a.table.title ? (
              <Text style={s.listTitle}>{a.table.title}</Text>
            ) : null}
            {a.table.rows.map((row, ri) => (
              <View
                key={ri}
                style={[s.rowCard, ri === a.table.rows.length - 1 && s.rowLast]}
              >
                <View style={s.rowHead}>
                  <View style={s.rowNum}>
                    <Text style={s.rowNumText}>{ri + 1}</Text>
                  </View>
                  <Text style={s.rowTitle} numberOfLines={2}>
                    {row[0]}
                  </Text>
                </View>
                <View style={s.kvWrap}>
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
              </View>
            ))}
          </View>
        ) : null}

        <View style={s.actions}>
          {onSpeak ? (
            <Pressable
              onPress={onSpeak}
              hitSlop={8}
              style={[s.actionBtn, speaking && s.actionOn]}
              accessibilityLabel={speaking ? 'Stop reading' : 'Read aloud'}
            >
              <MaterialCommunityIcons
                name={speaking ? 'stop' : 'volume-high'}
                size={18}
                color={speaking ? '#fff' : C.sub}
              />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onRetry}
            disabled={busy}
            hitSlop={8}
            style={s.actionBtn}
            accessibilityLabel="Ask again"
          >
            <MaterialCommunityIcons name="refresh" size={18} color={C.sub} />
          </Pressable>
          {speaking ? <Text style={s.speakingText}>Speaking…</Text> : null}
          {a.meta && !speaking ? (
            <Text style={s.meta}>
              {(a.meta.ms / 1000).toFixed(1)}s ·{' '}
              {PROVIDER[a.meta.provider] || 'AI'} · live data
            </Text>
          ) : null}
        </View>

        {a.followUps?.length ? (
          <View style={s.follows}>
            {a.followUps.map(q => (
              <Pressable
                key={q}
                style={({ pressed }) => [s.follow, pressed && s.pressed]}
                disabled={busy}
                onPress={() => onAsk(q)}
              >
                <MaterialCommunityIcons
                  name="subdirectory-arrow-right"
                  size={15}
                  color={AI_GRADIENT[1]}
                />
                <Text style={s.followText} numberOfLines={2}>
                  {q}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
};

const DirectorAIScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const kb = useKeyboardHeight(); // open → drop the bottom inset + disclaimer, scroll to the latest answer
  const small = width < 360;
  const cardW = Math.max(140, Math.min(176, Math.round((width - 36) / 2.2)));
  const user = useSelector(
    state => state.user?.user || state.user?.profile || {},
  );
  const firstName =
    String(user?.name || '')
      .trim()
      .split(/\s+/)[0] || 'Director';

  const [text, setText] = useState('');
  const [turns, setTurns] = useState([]); // { id, question, answer?, error? }
  // History (saved on the server, per user)
  const userId = user?.id || user?._id || user?.userId || 'me';
  const [chats, setChats] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  const [opening, setOpening] = useState(false); // fetching an old chat from the server
  const [historyNote, setHistoryNote] = useState('');
  const chatIdRef = useRef(null);
  const openedTurns = useRef(null); // turns just loaded from history – not a change, don't re-save
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [voiceHint, setVoiceHint] = useState(false);
  const [voicePhase, setVoicePhase] = useState('idle'); // idle | starting | on | sending
  const [voiceMsg, setVoiceMsg] = useState('');
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const startedWith = useRef(false);
  const speaker = useSpeaker();
  const [muted, setMuted] = useState(false);
  const dictated = useRef(false); // text in the box came from the mic

  // Check the key + build the data snapshot so the first answer is quick
  useEffect(() => {
    let alive = true;
    getDirectorAiStatus().then(
      r => alive && setStatus(r.success ? r.data : { configured: null }),
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) return undefined;
    setElapsed(0);
    const id = setInterval(() => setElapsed(v => v + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  // Voice questions get a spoken answer (unless muted)
  const ask = async (raw, { voice: byVoice = false } = {}) => {
    const question = String(raw ?? text).trim();
    if (question.length < 2 || loading) return;
    if (!chatIdRef.current) {
      chatIdRef.current = `c${Date.now()}`;
      setActiveChat(chatIdRef.current);
    }
    const speakBack = (byVoice || (raw == null && dictated.current)) && !muted;
    dictated.current = false;
    speaker.stop();
    Keyboard.dismiss();
    setVoiceHint(false);
    setText('');
    const id = Date.now();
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
            : {
                ...t,
                error: res.message || 'AI could not answer. Please try again.',
              }
          : t,
      ),
    );
    if (speakBack && res.success && res.data?.answer)
      speaker.speak(id, res.data.answer);
  };

  // History: load once, save the chat after every answer
  useEffect(() => {
    let alive = true;
    cachedChats(userId).then(list => alive && list.length && setChats(list));
    loadChats(userId).then(list => alive && setChats(list));
    return () => {
      alive = false;
    };
  }, [userId]);
  // Fresh list each time the panel opens (chats asked on the admin panel show up too)
  useEffect(() => {
    if (historyOpen) loadChats(userId).then(setChats);
  }, [historyOpen, userId]);
  useEffect(() => {
    if (
      loading ||
      !chatIdRef.current ||
      turns === openedTurns.current ||
      !turns.some(t => t.answer || t.error)
    )
      return;
    saveChat(userId, { id: chatIdRef.current, turns }).then(setChats);
  }, [turns, loading, userId]);

  const newChat = () => {
    if (loading) return;
    speaker.stop();
    setTurns([]);
    chatIdRef.current = null;
    setActiveChat(null);
    setHistoryOpen(false);
  };
  const openChat = async c => {
    if (loading || opening) return;
    speaker.stop();
    setHistoryOpen(false);
    setHistoryNote('');
    setOpening(true);
    const saved = await openChatTurns(c.id);
    setOpening(false);
    if (!saved) {
      setHistoryNote(
        "Couldn't open this chat. Check your internet and try again.",
      );
      return;
    }
    chatIdRef.current = c.id;
    setActiveChat(c.id);
    openedTurns.current = saved;
    setTurns(saved);
  };
  const removeChat = async id => {
    setChats(await deleteChat(userId, id));
    if (id === chatIdRef.current) {
      setTurns([]);
      chatIdRef.current = null;
      setActiveChat(null);
    }
  };
  const removeAll = async () => {
    setChats(await clearChats(userId));
    setTurns([]);
    chatIdRef.current = null;
    setActiveChat(null);
  };

  // Opened with a question (e.g. from a dashboard shortcut) → ask it once
  useEffect(() => {
    const q = route?.params?.question;
    if (q && !startedWith.current) {
      startedWith.current = true;
      ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.question]);

  // Voice mode
  // Two ways to speak:
  //  mic      → words are written into the box live (like keyboard dictation); edit, then Send
  //  waveform → full-screen Live mode; the question is sent when you stop
  const voiceMode = useRef('live');
  const baseText = useRef('');
  const joinText = v =>
    [baseText.current.trim(), String(v || '').trim()].filter(Boolean).join(' ');
  const voice = useVoiceInput({
    onPartial: v =>
      voiceMode.current === 'inline' ? setText(joinText(v)) : setVoiceText(v),
    onFinal: q => {
      if (voiceMode.current === 'inline') {
        setText(joinText(q));
        dictated.current = true;
        return;
      }
      setVoicePhase('idle');
      setVoiceOpen(false);
      setVoiceText('');
      ask(q, { voice: true });
    },
  });

  const dictating = voice.listening && voiceMode.current === 'inline';
  const toggleDictation = async () => {
    if (loading) return;
    if (voice.listening) {
      voice.stop();
      return;
    }
    speaker.stop();
    voiceMode.current = 'inline';
    baseText.current = text;
    setVoiceHint(false);
    voice.clearError();
    Keyboard.dismiss();
    const result = await voice.start();
    if (result === 'unavailable') {
      setVoiceHint(true);
      inputRef.current?.focus();
    }
  };

  const startVoice = async () => {
    if (loading) return;
    if (voice.listening) await voice.cancel();
    speaker.stop();
    voiceMode.current = 'live';
    Keyboard.dismiss();
    setVoiceHint(false);
    setVoiceText('');
    voice.clearError();
    setVoiceMsg('');
    setVoicePhase('starting');
    setVoiceOpen(true);
    const result = await voice.start();
    setVoicePhase(result === 'ok' ? 'on' : 'idle');
    if (result === 'unavailable') {
      setVoiceOpen(false);
      setVoiceHint(true);
      inputRef.current?.focus();
    }
  };
  const stopVoice = () => {
    setVoicePhase('sending');
    voice.stop();
  };
  const cancelVoice = () => {
    setVoicePhase('idle');
    voice.cancel();
    setVoiceOpen(false);
    setVoiceText('');
  };
  const voiceToKeyboard = () => {
    const heard = voiceText;
    setVoicePhase('idle');
    voice.cancel();
    setVoiceOpen(false);
    setVoiceText('');
    if (heard) setText(heard);
    setTimeout(() => inputRef.current?.focus(), 250);
  };

  // Mic ended but nothing was heard → say so instead of waiting forever
  useEffect(() => {
    if (
      !voiceOpen ||
      voice.listening ||
      voice.error ||
      !['on', 'sending'].includes(voicePhase)
    )
      return undefined;
    const id = setTimeout(() => {
      setVoicePhase('idle');
      setVoiceMsg("Didn't catch that. Tap the mic and try again.");
    }, 1800);
    return () => clearTimeout(id);
  }, [voiceOpen, voice.listening, voice.error, voicePhase]);

  useEffect(() => {
    if (kb && turns.length)
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }, [kb, turns.length]);

  const providerLabel = (status?.providers || [])
    .map(p => PROVIDER[p] || p)
    .join(' + ');
  const canSend = text.trim().length >= 2 && !loading;

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      {/* Header */}
      <View style={s.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={s.headerBtn}
          accessibilityLabel="Back"
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={C.text} />
        </Pressable>
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            setHistoryOpen(true);
          }}
          hitSlop={10}
          style={s.headerBtn}
          accessibilityLabel="Chat history"
        >
          <MaterialCommunityIcons name="history" size={24} color={C.text} />
        </Pressable>
        <View style={s.headerMid}>
          <Text style={s.headerTitle}>Amber AI</Text>
          {providerLabel ? (
            <View style={s.badge}>
              <Text style={s.badgeText}>{providerLabel}</Text>
            </View>
          ) : null}
        </View>
        <Pressable
          onPress={() => {
            if (!muted) speaker.stop();
            setMuted(m => !m);
          }}
          hitSlop={10}
          style={[s.headerBtn, !speaker.available && s.hidden]}
          disabled={!speaker.available}
          accessibilityLabel={
            muted ? 'Turn voice replies on' : 'Turn voice replies off'
          }
        >
          <MaterialCommunityIcons
            name={muted ? 'volume-off' : 'volume-high'}
            size={22}
            color={muted ? C.muted : C.text}
          />
        </Pressable>
        <Pressable
          onPress={newChat}
          hitSlop={10}
          style={[s.headerBtn, !turns.length && s.hidden]}
          disabled={!turns.length || loading}
          accessibilityLabel="New chat"
        >
          <MaterialCommunityIcons
            name="square-edit-outline"
            size={22}
            color={C.text}
          />
        </Pressable>
      </View>

      {/* 'padding' on Android too: the app is edge-to-edge, so the window is not
          resized by the keyboard; KAV pads only the part the keyboard covers */}
      <KeyboardAvoidingView style={s.flex} behavior="padding">
        <ScrollView
          ref={scrollRef}
          style={s.flex}
          contentContainerStyle={[s.scroll, !turns.length && s.scrollEmpty]}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            turns.length && scrollRef.current?.scrollToEnd({ animated: true })
          }
        >
          {opening ? (
            <View style={s.opening}>
              <Sparkle spinning />
              <Text style={s.thinkingText}>Opening chat…</Text>
            </View>
          ) : null}
          {historyNote ? (
            <View style={s.warn}>
              <MaterialCommunityIcons
                name="cloud-off-outline"
                size={18}
                color="#B06000"
              />
              <Text style={s.warnText}>{historyNote}</Text>
            </View>
          ) : null}
          {!turns.length && !opening ? (
            <View>
              <GradientTitle
                text={`Hello, ${firstName}`}
                size={small ? 26 : width > 600 ? 38 : 32}
              />
              <Text style={[s.heroSub, small && s.heroSubSmall]}>
                What would you like to know?
              </Text>
              <Text style={s.heroNote}>
                {greetingWord()} · Ask about trips, vehicles, drivers, delays or
                expenses — type or speak.
              </Text>

              {status?.configured === false ? (
                <View style={s.warn}>
                  <MaterialCommunityIcons
                    name="key-alert-outline"
                    size={18}
                    color="#B06000"
                  />
                  <Text style={s.warnText}>
                    AI is not set up yet. The admin needs to add the AI key on
                    the server.
                  </Text>
                </View>
              ) : null}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.cards}
                keyboardShouldPersistTaps="handled"
              >
                {STARTERS.map(c => (
                  <Pressable
                    key={c.q}
                    style={({ pressed }) => [
                      s.card,
                      { width: cardW, height: Math.round(cardW * 0.95) },
                      pressed && s.pressed,
                    ]}
                    onPress={() => ask(c.q)}
                    disabled={loading}
                  >
                    <Text style={s.cardText} numberOfLines={4}>
                      {c.q}
                    </Text>
                    <View style={[s.cardIcon, { backgroundColor: c.tint }]}>
                      <MaterialCommunityIcons
                        name={c.icon}
                        size={20}
                        color={c.fg}
                      />
                    </View>
                  </Pressable>
                ))}
              </ScrollView>

              {chats.length ? (
                <View style={s.recent}>
                  <View style={s.recentHead}>
                    <Text style={s.recentTitle}>Recent chats</Text>
                    <Pressable onPress={() => setHistoryOpen(true)} hitSlop={8}>
                      <Text style={s.recentAll}>See all</Text>
                    </Pressable>
                  </View>
                  {chats.slice(0, 3).map(c => (
                    <Pressable
                      key={c.id}
                      onPress={() => openChat(c)}
                      style={({ pressed }) => [
                        s.recentItem,
                        pressed && s.pressed,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="message-text-outline"
                        size={18}
                        color={C.sub}
                      />
                      <Text style={s.recentText} numberOfLines={1}>
                        {c.title}
                      </Text>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={18}
                        color={C.muted}
                      />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {turns.map(t => (
            <View key={t.id} style={s.turn}>
              <View style={s.userRow}>
                <View style={s.userBubble}>
                  <Text style={s.userText} selectable>
                    {t.question}
                  </Text>
                </View>
              </View>
              {t.answer ? (
                <Answer
                  turn={t}
                  onAsk={ask}
                  onRetry={() => ask(t.question)}
                  busy={loading}
                  speaking={speaker.speakingId === t.id}
                  onSpeak={
                    speaker.available
                      ? () =>
                          speaker.speakingId === t.id
                            ? speaker.stop()
                            : speaker.speak(t.id, t.answer.answer)
                      : null
                  }
                />
              ) : t.error ? (
                <View style={s.aiRow}>
                  <Sparkle />
                  <View style={[s.aiBody, s.errBox]}>
                    <Text style={s.errText}>{t.error}</Text>
                    <Pressable
                      onPress={() => ask(t.question)}
                      disabled={loading}
                      hitSlop={8}
                      style={s.retryBtn}
                    >
                      <MaterialCommunityIcons
                        name="refresh"
                        size={16}
                        color="#D93025"
                      />
                      <Text style={s.retryText}>Try again</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Thinking elapsed={elapsed} />
              )}
            </View>
          ))}
        </ScrollView>

        {/* Input bar */}
        <View
          style={[
            s.bottom,
            { paddingBottom: kb ? 8 : Math.max(insets.bottom, 10) },
          ]}
        >
          {voiceHint ? (
            <View style={s.hint}>
              <MaterialCommunityIcons
                name="microphone-outline"
                size={16}
                color={AI_GRADIENT[1]}
              />
              <Text style={s.hintText}>
                Voice is not available in this app build. Use the 🎤 mic on your keyboard.
              </Text>
              <Pressable onPress={() => setVoiceHint(false)} hitSlop={8}>
                <MaterialCommunityIcons name="close" size={16} color={C.sub} />
              </Pressable>
            </View>
          ) : null}
          {voice.error && !voiceOpen ? (
            <View style={s.hint}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={16}
                color="#D93025"
              />
              <Text style={s.hintText}>{voice.error}</Text>
              <Pressable onPress={voice.clearError} hitSlop={8}>
                <MaterialCommunityIcons name="close" size={16} color={C.sub} />
              </Pressable>
            </View>
          ) : null}

          <View style={s.pill}>
            <TextInput
              ref={inputRef}
              value={text}
              onChangeText={v => {
                setText(v);
                if (!v) dictated.current = false;
              }}
              placeholder={
                dictating
                  ? 'Listening… your words will appear here'
                  : 'Ask Amber AI'
              }
              placeholderTextColor={dictating ? '#D93025' : C.muted}
              style={s.input}
              multiline
              maxLength={1000}
              maxFontSizeMultiplier={1.25}
              editable={!loading && !dictating}
            />
            <Pressable
              onPress={toggleDictation}
              disabled={loading}
              hitSlop={6}
              style={s.iconBtn}
              accessibilityLabel={dictating ? 'Stop dictation' : 'Dictate'}
            >
              {dictating ? (
                <Animated.View
                  style={[
                    s.recRing,
                    {
                      transform: [
                        {
                          scale: voice.volume.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.35],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <MaterialCommunityIcons name="stop" size={20} color="#fff" />
                </Animated.View>
              ) : (
                <MaterialCommunityIcons
                  name="microphone-outline"
                  size={24}
                  color={loading ? C.muted : C.text}
                />
              )}
            </Pressable>
            {dictating ? null : canSend ? (
              <Pressable
                onPress={() => ask()}
                style={({ pressed }) => [s.sendBtn, pressed && s.pressed]}
                accessibilityLabel="Send"
              >
                <LinearGradient
                  colors={AI_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.sendFill}
                >
                  <MaterialCommunityIcons
                    name="arrow-up"
                    size={22}
                    color="#fff"
                  />
                </LinearGradient>
              </Pressable>
            ) : (
              <Pressable
                onPress={startVoice}
                disabled={loading}
                style={[s.liveBtn, loading && s.dim]}
                accessibilityLabel="Live voice mode"
              >
                <LinearGradient
                  colors={AI_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.sendFill}
                >
                  <MaterialCommunityIcons
                    name="waveform"
                    size={22}
                    color="#fff"
                  />
                </LinearGradient>
              </Pressable>
            )}
          </View>
          {kb && !dictating ? null : (
            <Text style={[s.disclaimer, dictating && s.recNote]}>
              {dictating
                ? '● Listening — tap ■ when done, then Send'
                : 'Amber AI answers from your live data. Please double-check important details.'}
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>

      <HistoryPanel
        visible={historyOpen}
        chats={chats}
        activeId={activeChat}
        onClose={() => setHistoryOpen(false)}
        onOpen={openChat}
        onNew={newChat}
        onDelete={removeChat}
        onClearAll={removeAll}
      />

      <VoiceOverlay
        visible={voiceOpen}
        listening={voice.listening}
        text={voiceText}
        volume={voice.volume}
        phase={voicePhase}
        error={voice.error || voiceMsg}
        onStop={stopVoice}
        onCancel={cancelVoice}
        onRetry={startVoice}
        onKeyboard={voiceToKeyboard}
      />
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  hidden: { opacity: 0 },
  dim: { opacity: 0.5 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  headerBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  headerMid: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerTitle: { fontSize: 19, fontWeight: '600', color: C.text },
  badge: {
    backgroundColor: C.surface,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 11, color: C.sub, fontWeight: '600' },

  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },
  scrollEmpty: { flexGrow: 1, justifyContent: 'center' },

  heroSub: {
    fontSize: 30,
    fontWeight: '600',
    color: '#C4C7C5',
    marginTop: -2,
    lineHeight: 38,
  },
  heroSubSmall: { fontSize: 24, lineHeight: 30 },
  heroNote: { fontSize: 14, color: C.sub, marginTop: 12, lineHeight: 20 },
  warn: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: '#FEF7E0',
    padding: 12,
    borderRadius: 14,
    marginTop: 16,
  },
  warnText: { flex: 1, color: '#7A4A00', fontSize: 13 },
  cards: { gap: 10, paddingVertical: 22, paddingRight: 18 },
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
  },
  recent: { marginTop: 2 },
  opening: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    paddingVertical: 30,
  },
  recentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  recentTitle: { fontSize: 14, fontWeight: '700', color: C.text },
  recentAll: { fontSize: 13, fontWeight: '600', color: '#0B57D0' },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  recentText: { flex: 1, fontSize: 14.5, color: C.text },
  cardText: { fontSize: 14.5, color: C.text, lineHeight: 20 },
  cardIcon: {
    alignSelf: 'flex-end',
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },

  turn: { marginBottom: 22 },
  userRow: { alignItems: 'flex-end', marginBottom: 16 },
  userBubble: {
    maxWidth: '85%',
    backgroundColor: C.surface,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
    borderTopRightRadius: 6,
  },
  userText: { fontSize: 15.5, color: C.text, lineHeight: 22 },

  aiRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  aiBody: { flex: 1, minWidth: 0 },
  sparkle: { alignItems: 'center', justifyContent: 'center' },
  answerText: { fontSize: 15.5, color: C.text, lineHeight: 24, marginTop: 2 },

  thinkingText: { fontSize: 13, color: C.sub, marginTop: 4, marginBottom: 10 },
  shimmer: { height: 12, borderRadius: 6, overflow: 'hidden', marginBottom: 8 },

  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  kpi: {
    flexGrow: 1,
    flexBasis: '46%',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  kpiValue: { fontSize: 22, fontWeight: '700' },
  kpiLabel: { fontSize: 12.5, color: C.sub, marginTop: 2 },

  list: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  rowCard: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowNumText: { fontSize: 11, fontWeight: '700', color: C.sub },
  rowTitle: { flex: 1, fontSize: 14.5, fontWeight: '600', color: C.text },
  kvWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
    marginLeft: 32,
    columnGap: 14,
    rowGap: 4,
  },
  kv: { minWidth: '40%', flexShrink: 1 },
  kvLabel: {
    fontSize: 11,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  kvValue: { fontSize: 13.5, color: C.text, marginTop: 1 },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.surface,
  },
  meta: { fontSize: 11.5, color: C.muted },
  actionOn: { backgroundColor: AI_GRADIENT[1] },
  speakingText: { fontSize: 12, color: AI_GRADIENT[1], fontWeight: '600' },

  follows: { marginTop: 12, gap: 8 },
  follow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxWidth: '100%',
  },
  followText: { fontSize: 13.5, color: C.text, flexShrink: 1 },

  errBox: { backgroundColor: '#FCE8E6', borderRadius: 16, padding: 12 },
  errText: { color: '#8C1D18', fontSize: 14, lineHeight: 20 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  retryText: { color: '#D93025', fontWeight: '700', fontSize: 13 },

  bottom: { paddingHorizontal: 12, paddingTop: 6, backgroundColor: C.bg },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  hintText: { flex: 1, fontSize: 12.5, color: C.sub },
  pill: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: C.surface,
    borderRadius: 28,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 56,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: C.text,
    maxHeight: 120,
    paddingTop: Platform.OS === 'ios' ? 12 : 8,
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
    alignSelf: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recRing: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D93025',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recNote: { color: '#D93025', fontWeight: '600' },
  liveBtn: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  disclaimer: {
    fontSize: 11,
    color: C.muted,
    textAlign: 'center',
    marginTop: 6,
  },
});

export default DirectorAIScreen;

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const SUGGESTED_QUERIES = [
  {
    id: 1,
    icon: 'chart-line',
    title: 'Daily Summary',
    subtitle: 'All 3 units overview',
    prompt:
      "Give me today's summary across Packaging, Printing Press, and Construction.",
    color: '#2563EB',
    bg: '#ECF4FE',
  },
  {
    id: 2,
    icon: 'alert-circle-outline',
    title: 'Open Alerts',
    subtitle: 'What needs attention?',
    prompt: 'Show open alerts and pending approvals across all units.',
    color: '#DC2626',
    bg: '#FEF2F2',
  },
  {
    id: 3,
    icon: 'package-variant-closed',
    title: 'Packaging Stats',
    subtitle: 'Batch & seal metrics',
    prompt: "Show today's Packaging batch output and QC pass rate.",
    color: '#16A34A',
    bg: '#EBF8F0',
  },
  {
    id: 4,
    icon: 'printer-outline',
    title: 'Print & Site Jobs',
    subtitle: 'Press & construction status',
    prompt:
      'Check Printing Press artwork status and Construction site progress.',
    color: '#EA580C',
    bg: '#FFF5EB',
  },
];

const getSmartReply = rawText => {
  const q = (rawText || '').toLowerCase();
  if (q.includes('alert') || q.includes('attention')) {
    return 'Open Alerts: PKG-M03 maintenance is due today, Magazine Full Mockup (ART001) is awaiting approval, and Q4 Site Safety Audit is at 65%.';
  }
  if (q.includes('pack') || q.includes('batch')) {
    return 'Packaging Update: 12,480 units packed today (96.4% of daily target) with 98.2% QC seal pass rate.';
  }
  if (q.includes('print') || q.includes('site') || q.includes('construct')) {
    return 'Printing & Construction: ART002 is approved for press, ART003 needs revision, and Construction material trips are 8 active with 71% overall site progress.';
  }
  if (q.includes('optim')) {
    return 'Optimization Tip: Shift PKG-M03 maintenance to off-peak hours and clear ART001 artwork sign-off first to keep press and dispatch schedules on track.';
  }
  return "Today's Overview: 42 active batches & jobs running across Packaging, Printing Press, and Construction, with 18 active dispatches and 6 open items needing review.";
};

const AIAssistantScreen = ({ navigation }) => {
  const scrollRef = useRef(null);
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      text: "Hello! I'm Amber AI. Ask me for live summaries, alerts, or quick actions across Packaging, Printing Press, and Construction.",
      sender: 'ai',
      timestamp: 'Just now',
    },
  ]);
  const [inputText, setInputText] = useState('');

  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd?.({ animated: true });
    });
  };

  const triggerPrompt = textToSend => {
    const cleanText = (textToSend || '').trim();
    if (!cleanText) {
      return;
    }

    const userMsg = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: cleanText,
      sender: 'user',
      timestamp: 'Just now',
    };

    setMessages(prev => [...prev, userMsg]);
    scrollToEnd();

    setTimeout(() => {
      const aiMsg = {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: getSmartReply(cleanText),
        sender: 'ai',
        timestamp: 'Just now',
      };
      setMessages(prev => [...prev, aiMsg]);
      scrollToEnd();
    }, 650);
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) {
      return;
    }
    const outgoing = inputText;
    setInputText('');
    triggerPrompt(outgoing);
  };

  const handleSuggestedQuery = query => {
    triggerPrompt(query.prompt || query.title);
  };

  const handleQuickAction = actionLabel => {
    triggerPrompt(
      `${actionLabel} operations across Packaging, Printing & Construction`,
    );
  };

  return (
    <AppLayout>
      <KeyboardAvoidingView
        style={styles.container}
        // 'padding' on Android too: edge-to-edge window is not resized by the keyboard
        behavior="padding"
      >
        <BackHeader navigation={navigation} title="Amber AI Assistant" />

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
     
          {/* Messages */}
          <View style={styles.messagesContainer}>
            {messages.map(item => {
              const isUser = item.sender === 'user';
              return (
                <View
                  key={item.id}
                  style={[
                    styles.messageRow,
                    isUser ? styles.messageRowUser : styles.messageRowAI,
                  ]}
                >
                  {!isUser && (
                    <View style={styles.aiBotAvatar}>
                      <MaterialCommunityIcons
                        name="robot-happy-outline"
                        size={18}
                        color="#FF7A00"
                      />
                    </View>
                  )}

                  <View
                    style={[
                      styles.messageBubble,
                      isUser ? styles.bubbleUser : styles.bubbleAI,
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageText,
                        isUser && styles.messageTextUser,
                      ]}
                    >
                      {item.text}
                    </Text>
                    <Text
                      style={[
                        styles.messageTime,
                        isUser && styles.messageTimeUser,
                      ]}
                    >
                      {item.timestamp}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Suggested Queries */}
          {messages.length <= 2 && (
            <View style={styles.suggestionsSection}>
              <Text style={styles.sectionTitle}>Try asking about</Text>
              <View style={styles.suggestionsGrid}>
                {SUGGESTED_QUERIES.map(query => (
                  <TouchableOpacity
                    key={query.id}
                    activeOpacity={0.78}
                    onPress={() => handleSuggestedQuery(query)}
                    style={styles.suggestionCard}
                  >
                    <View
                      style={[
                        styles.suggestionBox,
                        { backgroundColor: query.bg },
                      ]}
                    >
                      <View
                        style={[
                          styles.suggestionIconBox,
                          { backgroundColor: `${query.color}1E` },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={query.icon}
                          size={20}
                          color={query.color}
                        />
                      </View>
                      <Text style={styles.suggestionTitle} numberOfLines={1}>
                        {query.title}
                      </Text>
                      <Text style={styles.suggestionSubtitle} numberOfLines={1}>
                        {query.subtitle}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Quick Actions */}
          <View style={styles.actionsSection}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionBtn}
                activeOpacity={0.78}
                onPress={() => handleQuickAction('Optimize')}
              >
                <MaterialCommunityIcons
                  name="lightning-bolt-outline"
                  size={16}
                  color="#FF7A00"
                />
                <Text style={styles.actionBtnText}>Optimize</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                activeOpacity={0.78}
                onPress={() => handleQuickAction('Analyze')}
              >
                <MaterialCommunityIcons
                  name="chart-line"
                  size={16}
                  color="#2563EB"
                />
                <Text style={styles.actionBtnText}>Analyze</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                activeOpacity={0.78}
                onPress={() => handleQuickAction('Alerts')}
              >
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={16}
                  color="#DC2626"
                />
                <Text style={styles.actionBtnText}>Alerts</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Input Bar */}
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="Ask Amber AI anything..."
              placeholderTextColor="#94A3B8"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={400}
            />
            <TouchableOpacity
              onPress={handleSendMessage}
              activeOpacity={0.8}
              style={styles.sendButton}
            >
              <LinearGradient
                colors={['#FF7A00', '#FF9640']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.sendButtonGradient}
              >
                <MaterialCommunityIcons name="send" size={18} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EEF3F8',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    gap: 10,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  heroAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTextWrap: {
    flex: 1,
  },
  heroTitle: {
    fontSize: FontSize.md || 15,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: 2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ADE80',
  },
  liveText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#BBF7D0',
  },
  messagesContainer: {
    marginBottom: 16,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAI: {
    justifyContent: 'flex-start',
  },
  aiBotAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF5EB',
    borderWidth: 1,
    borderColor: '#FDBA74',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  bubbleAI: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  bubbleUser: {
    backgroundColor: '#FF7A00',
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#0F172A',
    lineHeight: 20,
  },
  messageTextUser: {
    color: '#FFFFFF',
    fontFamily: FontFamily.semiBold,
  },
  messageTime: {
    fontSize: 10.5,
    fontFamily: FontFamily.regular,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'right',
  },
  messageTimeUser: {
    color: 'rgba(255, 255, 255, 0.82)',
  },
  sectionTitle: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  suggestionsSection: {
    marginBottom: 16,
  },
  suggestionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  suggestionCard: {
    width: '48.5%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  suggestionBox: {
    padding: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  suggestionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  suggestionTitle: {
    fontSize: FontSize.sm || 13.5,
    fontFamily: FontFamily.semiBold,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  suggestionSubtitle: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 2,
  },
  actionsSection: {
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionBtnText: {
    fontSize: FontSize.xs || 13,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#0F172A',
  },
  inputContainer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#0F172A',
    maxHeight: 100,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 11,
    overflow: 'hidden',
  },
  sendButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AIAssistantScreen;

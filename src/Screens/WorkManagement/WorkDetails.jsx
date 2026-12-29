import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from '../../components/common/LinearGradient';

import { FontFamily, FontSize } from '../../themes/typography';
import AppLayout from '../../components/AppLayout/AppLayout';
import BackHeader from '../../components/BackHeader/BackHeader';

const INITIAL_SUBTASKS = [
  { id: 's1', title: 'Review requirements', done: true },
  { id: 's2', title: 'Gather resources', done: true },
  { id: 's3', title: 'Execute work items', done: false },
  { id: 's4', title: 'Review and validate', done: false },
];

const WorkDetails = ({ navigation, route }) => {
  const initialTask = route?.params?.task || {};

  const [status, setStatus] = useState(initialTask.status || 'In Progress');
  const [statusColor, setStatusColor] = useState(
    initialTask.statusColor || '#F59E0B',
  );
  const [progress, setProgress] = useState(
    typeof initialTask.progress === 'number' ? initialTask.progress : 50,
  );
  const [subtasks, setSubtasks] = useState(INITIAL_SUBTASKS);

  const taskTitle = initialTask.title || 'Task Details';
  const companyName = initialTask.company || 'Operations';
  const assigneeName = initialTask.assignee || 'Unassigned';
  const dueDateText = initialTask.dueDate || '—';
  const priorityLabel = initialTask.priority || 'Medium';
  const priorityColor = initialTask.priorityColor || '#D97706';
  const iconName = initialTask.icon || 'clipboard-check-outline';

  const clampedProgress = useMemo(
    () => Math.max(0, Math.min(100, Number(progress) || 0)),
    [progress],
  );

  const handleToggleSubtask = id => {
    setSubtasks(prev =>
      prev.map(item => (item.id === id ? { ...item, done: !item.done } : item)),
    );
  };

  const handleUpdateProgress = () => {
    setProgress(prev => {
      const next = Math.min(100, (Number(prev) || 0) + 15);
      if (next === 100) {
        setStatus('Completed');
        setStatusColor('#16A34A');
      }
      return next;
    });
  };

  const handleMarkComplete = () => {
    setProgress(100);
    setStatus('Completed');
    setStatusColor('#16A34A');
    setSubtasks(prev => prev.map(item => ({ ...item, done: true })));
    Alert.alert('Completed', `"${taskTitle}" marked as completed.`);
  };

  const handleAddComment = () => {
    Alert.alert('Comment', `Add a note or comment on "${taskTitle}".`);
  };

  return (
    <AppLayout>
      <View style={styles.container}>
        <BackHeader navigation={navigation} title="Task Details" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Task Header Card */}
          <LinearGradient
            colors={['#FFF5EB', '#FDE7D4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerCard}
          >
            <View style={styles.headerTop}>
              <View style={styles.iconBg}>
                <MaterialCommunityIcons
                  name={iconName}
                  size={30}
                  color="#FF7A00"
                />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.companyTag} numberOfLines={1}>
                  {companyName}
                </Text>
                <Text style={styles.title} numberOfLines={2}>
                  {taskTitle}
                </Text>
                <Text style={styles.dueDate} numberOfLines={1}>
                  {dueDateText}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* Progress Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Progress</Text>
            <View style={styles.card}>
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <LinearGradient
                    colors={['#FF7A00', '#FF9640']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      styles.progressFill,
                      { width: `${clampedProgress}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {clampedProgress}% Complete
                </Text>
              </View>
            </View>
          </View>

          {/* Status & Priority */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Status & Priority</Text>
            <View style={styles.card}>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: `${statusColor}18` },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="information-outline"
                    size={18}
                    color={statusColor}
                  />
                  <Text
                    style={[styles.statusText, { color: statusColor }]}
                    numberOfLines={1}
                  >
                    {status}
                  </Text>
                </View>

                <View
                  style={[
                    styles.priorityBadge,
                    { backgroundColor: `${priorityColor}18` },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="alert-circle-outline"
                    size={18}
                    color={priorityColor}
                  />
                  <Text
                    style={[styles.priorityText, { color: priorityColor }]}
                    numberOfLines={1}
                  >
                    {priorityLabel}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Task Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Task Information</Text>
            <View style={styles.card}>
              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="account-outline"
                  size={20}
                  color="#FF7A00"
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Assigned To</Text>
                  <Text style={styles.infoValue}>{assigneeName}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="calendar-outline"
                  size={20}
                  color="#2563EB"
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Due Date</Text>
                  <Text style={styles.infoValue}>{dueDateText}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={20}
                  color="#16A34A"
                />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Last Updated</Text>
                  <Text style={styles.infoValue}>Today at 2:30 PM</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <View style={styles.card}>
              <Text style={styles.descriptionText}>
                Complete the assigned task following standard operating
                procedures for {companyName}. Keep records accurate and report
                any blockers immediately.
              </Text>
            </View>
          </View>

          {/* Sub-tasks */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sub-tasks</Text>
            <View style={styles.card}>
              {subtasks.map(sub => (
                <TouchableOpacity
                  key={sub.id}
                  activeOpacity={0.75}
                  onPress={() => handleToggleSubtask(sub.id)}
                  style={styles.subtaskItem}
                >
                  <MaterialCommunityIcons
                    name={sub.done ? 'check-circle' : 'circle-outline'}
                    size={20}
                    color={sub.done ? '#16A34A' : '#94A3B8'}
                  />
                  <Text
                    style={[
                      styles.subtaskText,
                      !sub.done && styles.subtaskTextPending,
                    ]}
                  >
                    {sub.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              onPress={handleUpdateProgress}
              style={styles.primaryButton}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#FF7A00', '#FF9640']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.buttonGradient}
              >
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={20}
                  color="#FFFFFF"
                />
                <Text style={styles.buttonText}>Update Progress (+15%)</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleAddComment}
              style={styles.secondaryButton}
              activeOpacity={0.75}
            >
              <MaterialCommunityIcons
                name="message-text-outline"
                size={20}
                color="#2563EB"
              />
              <Text style={styles.secondaryButtonText}>Add Comment</Text>
            </TouchableOpacity>

            {status !== 'Completed' && (
              <TouchableOpacity
                onPress={handleMarkComplete}
                style={styles.secondaryButton}
                activeOpacity={0.75}
              >
                <MaterialCommunityIcons
                  name="check-circle-outline"
                  size={20}
                  color="#16A34A"
                />
                <Text
                  style={[styles.secondaryButtonText, { color: '#16A34A' }]}
                >
                  Mark Complete
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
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
    paddingVertical: 14,
    paddingBottom: 24,
  },
  headerCard: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
  },
  iconBg: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  companyTag: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    fontWeight: '700',
    color: '#EA580C',
    marginBottom: 2,
  },
  title: {
    fontSize: FontSize.lg || 18,
    fontFamily: FontFamily.bold,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  dueDate: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  progressContainer: {
    gap: 8,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: 10,
    borderRadius: 5,
  },
  progressText: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.semiBold,
    fontWeight: '700',
    color: '#FF7A00',
    textAlign: 'right',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  statusText: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
  },
  priorityBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  priorityText: {
    fontSize: FontSize.sm || 13,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FontSize.xs || 12,
    fontFamily: FontFamily.regular,
    color: '#64748B',
  },
  infoValue: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 10,
  },
  descriptionText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#475569',
    lineHeight: 21,
  },
  subtaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  subtaskText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.regular,
    color: '#0F172A',
    flex: 1,
  },
  subtaskTextPending: {
    color: '#64748B',
  },
  actionContainer: {
    gap: 10,
    marginTop: 4,
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#FF7A00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  buttonText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.bold,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secondaryButtonText: {
    fontSize: FontSize.sm || 14,
    fontFamily: FontFamily.semiBold,
    fontWeight: '600',
    color: '#2563EB',
  },
});

export default WorkDetails;

// Terms & Conditions – usage terms and privacy for app users.
// Opened from: More → Terms & Conditions, Settings → Terms & Conditions, About → Legal.
// To change the text, edit SECTIONS below (and TERMS_UPDATED_ON in utils/appInfo.js).
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import Colors from '../../themes/colors';
import { SubShell } from '../../components/Workflow/Shells';
import { APP_NAME, COMPANY_NAME, TERMS_UPDATED_ON } from '../../utils/appInfo';

const SECTIONS = [
  {
    title: '1. Who can use the app',
    points: [
      `${APP_NAME} is for employees, drivers and transporters authorised by ${COMPANY_NAME}.`,
      'Your account and role (Gate, Transport Manager, Dispatch, Accounts, Driver, Admin) are created by the admin.',
      'Use the app only for company work.',
    ],
  },
  {
    title: '2. Your account',
    points: [
      'Keep your password and OTP private. Do not share your login.',
      'You are responsible for all actions done from your account.',
      'Log out on shared devices and tell the admin at once if your account is misused.',
    ],
  },
  {
    title: '3. Correct data',
    points: [
      'Enter true details for vehicle number, material, quantity, bill number and delay reasons.',
      'Every trip step is saved with your name and time in the trip log (audit trail).',
      'Do not upload fake or someone else’s photos.',
    ],
  },
  {
    title: '4. Data we collect',
    points: [
      'Profile: name, phone, email, role, department and profile photo.',
      'Trip data: vehicle, driver, customer, material, status times, bills and expenses.',
      'Photos you upload: gate, loading, bill and unloading photos.',
      'Device token, only to send you app notifications.',
    ],
  },
  {
    title: '5. How data is used',
    points: [
      'To run the trip workflow and show the right tasks to each role.',
      'To make reports for Admin and Director.',
      'Data is shared only inside the company and with service providers needed to run the app (for example photo storage and notifications).',
    ],
  },
  {
    title: '6. Permissions',
    points: [
      'Camera and gallery: to take or attach trip photos.',
      'Notifications: to alert you about new tasks and delays.',
      'You can turn permissions off in phone settings, but some features will not work.',
    ],
  },
  {
    title: '7. Not allowed',
    points: [
      'Trying to access data or screens of another role.',
      'Changing, copying or reverse engineering the app.',
      'Using the app in a way that harms company systems or other users.',
    ],
  },
  {
    title: '8. Account suspension',
    points: [
      'The admin can deactivate an account that breaks these terms or when a person leaves the company.',
    ],
  },
  {
    title: '9. Changes to these terms',
    points: [
      'These terms may be updated. The date on top shows the latest version.',
      'Using the app after an update means you accept the new terms.',
    ],
  },
  {
    title: '10. Contact',
    points: ['For any question about these terms or your data, contact your admin.'],
  },
];

const TermsScreen = ({ navigation }) => (
  <SubShell navigation={navigation} title="Terms & Conditions">
    <View style={styles.metaBlock}>
      <Text style={styles.metaText}>
        Last updated: {TERMS_UPDATED_ON}. By using {APP_NAME} you agree to these terms.
      </Text>
    </View>

    {SECTIONS.map((section, index) => (
      <View
        key={section.title}
        style={[
          styles.sectionBlock,
          index < SECTIONS.length - 1 && styles.sectionDivider,
        ]}
      >
        <Text style={styles.sectionTitle}>{section.title}</Text>
        {section.points.map(point => (
          <View key={point} style={styles.pointRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.pointText}>{point}</Text>
          </View>
        ))}
      </View>
    ))}

    <Text style={styles.poweredBy}>
      Powered by <Text style={styles.poweredByBrand}>corecace</Text>
    </Text>
  </SubShell>
);

const styles = StyleSheet.create({
  metaBlock: {
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral?.border || '#E2E8F0',
  },
  metaText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600',
    color: Colors.textSecondary || '#64748B',
  },
  sectionBlock: {
    paddingVertical: 12,
  },
  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral?.border || '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    color: Colors.TitleColor || '#111A3A',
    marginBottom: 6,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 3,
  },
  bullet: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    color: Colors.accent || Colors.primary,
  },
  pointText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 21,
    color: Colors.SecondTitleColor || Colors.textSecondary,
  },
  poweredBy: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSecondary || '#64748B',
    marginTop: 18,
  },
  poweredByBrand: {
    fontWeight: '700',
    color: Colors.accent || Colors.primary,
  },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
    marginBottom: 8,
  },
});

export default TermsScreen;
// About – app info, what the app does, trip workflow and version.
// Opened from: More → About, Settings → About.
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import Colors from '../../themes/colors';
import { SubShell } from '../../components/Workflow/Shells';
import {
  APP_NAME,
  APP_VERSION,
  APP_BUILD,
  COMPANY_NAME,
} from '../../utils/appInfo';

const logo = require('../../assets/logo.png');

const FEATURES = [
  { icon: 'gate', text: 'Gate entry and exit with photos' },
  {
    icon: 'account-arrow-right-outline',
    text: 'Trip assignment by Transport Manager',
  },
  { icon: 'package-variant-closed', text: 'Material loading by Dispatch' },
  {
    icon: 'file-document-edit-outline',
    text: 'Billing and invoice by Accounts',
  },
  { icon: 'map-marker-path', text: 'Live trip tracking and driver updates' },
  { icon: 'clock-alert-outline', text: 'SLA alerts and delay reasons' },
  { icon: 'chart-box-outline', text: 'Reports for Admin and Director' },
];

const FLOW = [
  'Arrived at Factory',
  'Gate In',
  'Trip Assigned',
  'Loading Complete',
  'Bill Generated',
  'Gate Out',
  'In Transit',
  'At Customer',
  'Unloading Complete',
  'Return to Factory',
  'Trip Complete',
];

const AboutScreen = ({ navigation }) => (
  <SubShell navigation={navigation} title="About">
    <View style={styles.container}>
      <View style={styles.hero}>
        {/* <Image source={logo} style={styles.logo} resizeMode="contain" /> */}
        <Text style={styles.appName}>{APP_NAME}</Text>
        {/* <Text style={styles.tagline}>Factory vehicle and trip workflow</Text> */}
        {/* <View style={styles.versionBadge}>
          <Text style={styles.versionText}>
            Version {APP_VERSION} • Build {APP_BUILD}
          </Text>
        </View> */}
      </View>

      <View style={[styles.sectionBlock, styles.sectionDivider]}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons
            name="information-outline"
            size={18}
            color={Colors.accent}
          />
          <Text style={styles.sectionTitle}>What this app does</Text>
        </View>
        {FEATURES.map((f, idx) => (
          <View key={`${f.icon}-${idx}`} style={styles.featureRow}>
            <MaterialCommunityIcons
              name={f.icon}
              size={18}
              color={Colors.accent}
              style={styles.featureIcon}
            />
            <Text style={styles.featureText}>{f.text}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.sectionBlock, styles.sectionDivider]}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons
            name="transit-connection-variant"
            size={18}
            color={Colors.success ?? Colors.accent}
          />
          <Text style={styles.sectionTitle}>Trip workflow</Text>
        </View>
        {FLOW.map((step, i) => (
          <View key={`${step}-${i}`} style={styles.stepRow}>
            <View style={styles.stepDot}>
              <Text style={styles.stepNo}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons
            name="shield-check-outline"
            size={18}
            color={Colors.accent}
          />
          <Text style={styles.sectionTitle}>Legal</Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.linkRow}
          onPress={() => navigation?.navigate?.('Terms')}
        >
          <Text style={styles.linkText}>Terms & Conditions</Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={20}
            color={Colors.textMuted}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>
        © {new Date().getFullYear()} {COMPANY_NAME}
      </Text>
    </View>
  </SubShell>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border ?? '#E5E7EB',
  },
  logo: { width: 84, height: 84, marginBottom: 10 },
  appName: { fontSize: 22, fontWeight: '800', color: Colors.TitleColor },
  tagline: { fontSize: 13, color: Colors.SecondTitleColor, marginTop: 4 },
  versionBadge: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: Colors.primaryBg,
  },
  versionText: { fontSize: 12, fontWeight: '700', color: Colors.accent },
  sectionBlock: {
    paddingVertical: 16,
  },
  sectionDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border ?? '#E5E7EB',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.TitleColor ?? Colors.text,
    marginLeft: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  featureIcon: {
    marginRight: 10,
  },
  featureText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.SecondTitleColor,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stepNo: { fontSize: 11, fontWeight: '800', color: Colors.success },
  stepText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.SecondTitleColor,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  linkText: { fontSize: 14, fontWeight: '600', color: Colors.TitleColor },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 20,
  },
});

export default AboutScreen;

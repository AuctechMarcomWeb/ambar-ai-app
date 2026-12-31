import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from './navigationRef';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { setToken, setUser } from '../redux/slice/userSlice';
import { preloadToken } from '../api/apiConfig';
import { getProfile } from '../api/auth';
import usePushNotifications from '../hooks/usePushNotifications';
import { useSlaTimesSync } from '../utils/slaTimes';
import InAppNotificationBanner from '../components/InAppNotification/InAppNotificationBanner';
import UnauthNavigation from './UnauthNavigation';
import Sidebar from '../components/Sidebar/Sidebar';

// SCREENS

import VehicleEntryScreen from '../Screens/Transport/GateMan/VehicleEntry/VehicleEntryScreen';
import EntryConfirmationScreen from '../Screens/Transport/GateMan/VehicleEntry/EntryConfirmationScreen';
import OtherVehicleEntryScreen from '../Screens/Transport/GateMan/OtherVehicleEntry/OtherVehicleEntryScreen';
import VehicleRegistrationScreen from '../Screens/Transport/GateMan/VehicleRegistration/VehicleRegistrationScreen';
import PartyMasterScreen from '../Screens/Transport/GateMan/PartyMaster/PartyMasterScreen';
import VehicleExitScreen from '../Screens/Transport/GateMan/VehicleExit/VehicleExitScreen';
import ExitConfirmationScreen from '../Screens/Transport/GateMan/VehicleExit/ExitConfirmationScreen';
import TodaysEntriesScreen from '../Screens/Transport/GateMan/TodaysEntries/TodaysEntriesScreen';
import TodaysEntriesDetailsScreen from '../Screens/Transport/GateMan/TodaysEntries/TodaysEntriesDetailsScreen';
import InsideFactoryScreen from '../Screens/Transport/GateMan/InsideFactory/InsideFactoryScreen';
import InsideFactoryDetailsScreen from '../Screens/Transport/GateMan/InsideFactory/InsideFactoryDetailsScreen';
import VehicleAssignmentScreen from '../Screens/Transport/TransportManager/VehicleAssignment/VehicleAssignmentScreen';
import MaterialLoadingScreen from '../Screens/Transport/DispatchManager/MaterialLoading/MaterialLoadingScreen';
import BillingInvoiceScreen from '../Screens/Transport/AccountsManager/BillingInvoice/BillingInvoiceScreen';
import UnitMasterScreen from '../Screens/Masters/UnitMaster/UnitMasterScreen';
import DriverDashboardScreen from '../Screens/Dashboard/DriverDashboardScreen/DriverDashboardScreen';
import UnloadingCompletedScreen from '../Screens/Transport/Driver/UnloadingCompleted/UnloadingCompletedScreen';
import ReturningToFactoryScreen from '../Screens/Transport/Driver/ReturningToFactory/ReturningToFactoryScreen';
import WorkManagementScreen from '../Screens/WorkManagement/WorkManagementScreen';
import WorkDetails from '../Screens/WorkManagement/WorkDetails';
import ReportsScreen from '../Screens/Reports/ReportsScreen';
import ExpenseReportScreen from '../Screens/Reports/TripReports/ExpenseReportScreen';
import MonthlyExpenseReportScreen from '../Screens/Reports/TripReports/MonthlyExpenseReportScreen';
import DelayedTripsReportScreen from '../Screens/Reports/TripReports/DelayedTripsReportScreen';
import TripPerformanceReportScreen from '../Screens/Reports/TripReports/TripPerformanceReportScreen';
import DirectorAIScreen from '../Screens/Director/DirectorAI/DirectorAIScreen';
import ReportDetails from '../Screens/Reports/ReportDetails';
import MoreScreen from '../Screens/More/MoreScreen';
import ComplianceScreen from '../Screens/Compliance/ComplianceScreen';
import ComplianceDetails from '../Screens/Compliance/ComplianceDetails';
import AlertsScreen from '../Screens/Alerts/AlertsScreen';
import AlertDetails from '../Screens/Alerts/AlertDetails';
import MaintenanceScreen from '../Screens/Maintenance/MaintenanceScreen';
import MaintenanceDetails from '../Screens/Maintenance/MaintenanceDetails';
import SettingsScreen from '../Screens/Settings/SettingsScreen';
import AboutScreen from '../Screens/About/AboutScreen';
import DirectorDashboard from '../Screens/Dashboard/DirectorDashboard/DirectorDashboard';
import FleetDashboard from '../Screens/Dashboard/FleetDashboard/FleetDashboard';
import MyTripsScreen from '../Screens/Transport/Driver/MyTrips/MyTripsScreen';
import MyTripDetailsScreen from '../Screens/Transport/Driver/MyTrips/MyTripDetailsScreen';
import TermsScreen from '../Screens/Terms/TermsScreen';
import AIAssistantScreen from '../Screens/AI/AIAssistantScreen';
import ProfileScreen from '../Screens/ProfileScreen/ProfileScreen';
import EditProfileScreen from '../Screens/ProfileScreen/EditProfileScreen';
import NotificationsScreen from '../Screens/Notifications/NotificationsScreen';
import AdminDashboard from '../Screens/Dashboard/AdminDashboard/AdminDashboard';
import TransportManagerDashboard from '../Screens/Dashboard/TransportManagerDashboard/TransportManagerDashboard';
import DispatchManagerDashboard from '../Screens/Dashboard/DispatchManagerDashboard/DispatchManagerDashboard';
import GateDashboard from '../Screens/Dashboard/GateDashboard/GateDashboard';
import AccountsDashboard from '../Screens/Dashboard/AccountsDashboard/AccountsDashboard';
import VehicleWorkflowScreen from '../Screens/Transport/Workflow/VehicleWorkflowScreen';
import BillPendingScreen from '../Screens/Transport/AccountsManager/BillPending/BillPendingScreen';
import BillHistoryScreen from '../Screens/Transport/AccountsManager/BillHistory/BillHistoryScreen';
import PendingAssignmentScreen from '../Screens/Transport/TransportManager/PendingAssignment/PendingAssignmentScreen';
import RecentMovementScreen from '../Screens/Transport/TransportManager/RecentMovement/RecentMovementScreen';
import LoadingChecksScreen from '../Screens/Transport/DispatchManager/LoadingChecks/LoadingChecksScreen';
import RecentlyLoadedScreen from '../Screens/Transport/DispatchManager/RecentlyLoaded/RecentlyLoadedScreen';
import GateChecksScreen from '../Screens/Transport/GateMan/GateChecks/GateChecksScreen';
import ArrivedAtFactoryScreen from '../Screens/Transport/GateMan/ArrivedAtFactory/ArrivedAtFactoryScreen';
import VisitorLogScreen from '../Screens/Transport/GateMan/VisitorLog/VisitorLogScreen';
import LiveTripsScreen from '../Screens/Transport/LiveTrips/LiveTripsScreen';
// Form screens (were big modals / sheets)
import GateInFormScreen from '../Screens/Transport/GateMan/GateInForm/GateInFormScreen';
import RegisterVisitorScreen from '../Screens/Transport/GateMan/VisitorLog/RegisterVisitor/RegisterVisitorScreen';
import RecordInvoiceScreen from '../Screens/Transport/AccountsManager/RecordInvoice/RecordInvoiceScreen';
import AssignDispatchScreen from '../Screens/Transport/TransportManager/AssignDispatch/AssignDispatchScreen';
import LoadingDetailsScreen from '../Screens/Transport/DispatchManager/LoadingDetails/LoadingDetailsScreen';
import LoadingViewScreen from '../Screens/Transport/TransportManager/LoadingView/LoadingViewScreen';
import UnitFormScreen from '../Screens/Masters/UnitMaster/UnitForm/UnitFormScreen';
import TripTimelineScreen from '../Screens/Transport/Driver/TripTimeline/TripTimelineScreen';
import AddExpenseScreen from '../Screens/Transport/Driver/AddExpense/AddExpenseScreen';
import { WorkflowTicker } from '../components/Workflow/Shells';
import { HOME_ROUTE, normalizeRole } from '../utils/workflow';
import { getPrimaryRole } from '../config/roles';
import colors from '../themes/colors';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// Transport Stack
const TransportStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}></Stack.Navigator>
);

// Work Management Stack
const WorkManagementStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="WorkList" component={WorkManagementScreen} />
    <Stack.Screen name="WorkDetails" component={WorkDetails} />
  </Stack.Navigator>
);

// Reports Stack
const ReportsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ReportsList" component={ReportsScreen} />
    <Stack.Screen name="ReportDetails" component={ReportDetails} />
  </Stack.Navigator>
);

// Compliance Stack
const ComplianceStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ComplianceList" component={ComplianceScreen} />
    <Stack.Screen name="ComplianceDetails" component={ComplianceDetails} />
  </Stack.Navigator>
);

// Alerts Stack
const AlertsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AlertsList" component={AlertsScreen} />
    <Stack.Screen name="AlertDetails" component={AlertDetails} />
  </Stack.Navigator>
);

// Maintenance Stack
const MaintenanceStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MaintenanceList" component={MaintenanceScreen} />
    <Stack.Screen name="MaintenanceDetails" component={MaintenanceDetails} />
  </Stack.Navigator>
);

// More Stack
const MoreStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MoreMenu" component={MoreScreen} />
    <Stack.Screen name="Compliance" component={ComplianceStack} />
    <Stack.Screen name="Alerts" component={AlertsStack} />
    <Stack.Screen name="Maintenance" component={MaintenanceStack} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="AIAssistant" component={AIAssistantScreen} />
  </Stack.Navigator>
);

// Auth Navigation Stack
const AuthStack = ({ route }) => {
  const userRole = route?.params?.userRole || '';

  // Role → home dashboard (handles both backend enum values and old aliases)
  const getInitialRoute = role =>
    HOME_ROUTE[normalizeRole(role)] || 'Dashboard';

  return (
    <Stack.Navigator
      initialRouteName={getInitialRoute(userRole)}
      screenOptions={{
        headerShown: false,
      }}
    >
      {/* Dashboard Screens - Role Based */}
      <Stack.Screen name="Dashboard" component={AdminDashboard} />
      <Stack.Screen
        name="TransportManagerDashboard"
        component={TransportManagerDashboard}
      />
      <Stack.Screen
        name="DispatchManagerDashboard"
        component={DispatchManagerDashboard}
      />
      <Stack.Screen name="GateDashboard" component={GateDashboard} />
      <Stack.Screen name="DirectorDashboard" component={DirectorDashboard} />
      <Stack.Screen name="FleetDashboard" component={FleetDashboard} />
      <Stack.Screen name="AccountsDashboard" component={AccountsDashboard} />
      <Stack.Screen name="VehicleWorkflow" component={VehicleWorkflowScreen} />
      <Stack.Screen name="VisitorLog" component={VisitorLogScreen} />
      <Stack.Screen
        name="ArrivedAtFactory"
        component={ArrivedAtFactoryScreen}
      />
      <Stack.Screen name="LiveTrips" component={LiveTripsScreen} />
      <Stack.Screen name="VehicleEntry" component={VehicleEntryScreen} />
      <Stack.Screen
        name="OtherVehicleEntry"
        component={OtherVehicleEntryScreen}
      />
      <Stack.Screen
        name="VehicleRegistration"
        component={VehicleRegistrationScreen}
      />
      <Stack.Screen name="PartyMaster" component={PartyMasterScreen} />
      <Stack.Screen
        name="EntryConfirmation"
        component={EntryConfirmationScreen}
      />
      <Stack.Screen name="VehicleExit" component={VehicleExitScreen} />
      <Stack.Screen
        name="ExitConfirmation"
        component={ExitConfirmationScreen}
      />
      <Stack.Screen name="TodaysEntries" component={TodaysEntriesScreen} />
      <Stack.Screen
        name="TodaysEntriesDetails"
        component={TodaysEntriesDetailsScreen}
      />
      <Stack.Screen name="InsideFactory" component={InsideFactoryScreen} />
      <Stack.Screen
        name="InsideFactoryDetails"
        component={InsideFactoryDetailsScreen}
      />
      <Stack.Screen
        name="VehicleAssignment"
        component={VehicleAssignmentScreen}
      />
      <Stack.Screen name="MaterialLoading" component={MaterialLoadingScreen} />
      <Stack.Screen name="BillingInvoice" component={BillingInvoiceScreen} />
      <Stack.Screen name="UnitMaster" component={UnitMasterScreen} />

      {/* Form screens (were big modals / sheets) */}
      <Stack.Screen name="GateInForm" component={GateInFormScreen} />
      <Stack.Screen name="RegisterVisitor" component={RegisterVisitorScreen} />
      <Stack.Screen name="RecordInvoice" component={RecordInvoiceScreen} />
      <Stack.Screen name="AssignDispatch" component={AssignDispatchScreen} />
      <Stack.Screen name="LoadingDetails" component={LoadingDetailsScreen} />
      <Stack.Screen name="TMLoadingView" component={LoadingViewScreen} />
      <Stack.Screen name="UnitForm" component={UnitFormScreen} />
      <Stack.Screen name="DriverTripTimeline" component={TripTimelineScreen} />
      <Stack.Screen name="DriverAddExpense" component={AddExpenseScreen} />
      <Stack.Screen name="AccountsBillPending" component={BillPendingScreen} />
      <Stack.Screen name="AccountsBillHistory" component={BillHistoryScreen} />
      <Stack.Screen
        name="TMPendingAssignment"
        component={PendingAssignmentScreen}
      />
      <Stack.Screen name="TMRecentMovement" component={RecentMovementScreen} />
      <Stack.Screen name="DMLoadingChecks" component={LoadingChecksScreen} />
      <Stack.Screen name="DMRecentlyLoaded" component={RecentlyLoadedScreen} />
      <Stack.Screen name="GateChecks" component={GateChecksScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="DriverMyTrips" component={MyTripsScreen} />
      <Stack.Screen
        name="DriverMyTripDetails"
        component={MyTripDetailsScreen}
      />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="DriverDashboard" component={DriverDashboardScreen} />
      <Stack.Screen
        name="UnloadingCompleted"
        component={UnloadingCompletedScreen}
      />
      <Stack.Screen
        name="ReturningToFactory"
        component={ReturningToFactoryScreen}
      />

      {/* Common Screens */}
      <Stack.Screen name="Vehicles" component={TransportStack} />
      <Stack.Screen
        name="Tasks"
        component={WorkManagementScreen}
        options={{
          animationEnabled: false,
        }}
      />
      <Stack.Screen
        name="WorkDetails"
        component={WorkDetails}
        options={{
          animationEnabled: true,
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          animationEnabled: true,
        }}
      />

      <Stack.Screen name="Reports" component={ReportsStack} />
      <Stack.Screen name="More" component={MoreStack} />
      {/* AI Assistant - Root Navigation */}
      <Stack.Screen
        name="AIAssistant"
        component={AIAssistantScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ProfileScreen"
        component={ProfileScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen name="ReportsList" component={ReportsScreen} />
      <Stack.Screen name="ReportDetails" component={ReportDetails} />
      {/* Director trip reports */}
      <Stack.Screen name="ExpenseReport" component={ExpenseReportScreen} />
      <Stack.Screen name="MonthlyExpenseReport" component={MonthlyExpenseReportScreen} />
      <Stack.Screen name="DelayedTripsReport" component={DelayedTripsReportScreen} />
      <Stack.Screen name="TripPerformanceReport" component={TripPerformanceReportScreen} />
      <Stack.Screen name="DirectorAI" component={DirectorAIScreen} />
    </Stack.Navigator>
  );
};

// Drawer Navigation with Sidebar
const AuthNavigation = ({ userRole }) => {
  return (
    <>
      <WorkflowTicker />
      <Drawer.Navigator
        screenOptions={{
          headerShown: false,
          drawerType: 'slide',
          drawerStyle: {
            width: '80%',
            backgroundColor: colors.background,
          },
          overlayColor: 'rgba(7, 20, 71, 0.55)',
          swipeEnabled: true,
        }}
        drawerContent={props => <Sidebar navigation={props.navigation} />}
      >
        <Drawer.Screen
          name="AuthStack"
          component={AuthStack}
          options={{
            drawerLabel: 'Home',
          }}
          initialParams={{ userRole }}
        />
      </Drawer.Navigator>
    </>
  );
};

const RootNavigation = () => {
  const dispatch = useDispatch();
  const { token, isAuthenticated, user } = useSelector(state => state.user);
  const [isLoading, setIsLoading] = useState(true);

  // Backend user.roles[] is an array; pick the primary role and route on it
  const userRole = getPrimaryRole(user);

  // Push notifications: token sync + listeners only while logged in
  usePushNotifications(!isLoading && !!token && isAuthenticated);
  // Acknowledgement (SLA) minutes from the admin master
  useSlaTimesSync(!isLoading && !!token && isAuthenticated);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        // Pre-warm token cache for faster API calls
        await preloadToken();

        // Restore from AsyncStorage
        const savedToken = await AsyncStorage.getItem('authToken');
        const savedUser = await AsyncStorage.getItem('userData');

        if (savedToken) {
          dispatch(setToken(savedToken));
        }

        if (savedUser) {
          dispatch(setUser(JSON.parse(savedUser)));
        }

        // Fetch fresh profile with permissions after token is set
        if (savedToken) {
          try {
            console.log('📡 Fetching profile with permissions...');
            const profileResult = await getProfile();

            if (profileResult.success && profileResult.user) {
              console.log('✅ Profile fetched successfully');
              // Update user with fresh permissions
              dispatch(
                setUser({
                  ...profileResult.user,
                  permissions: profileResult.permissions || [],
                  role: profileResult.role,
                }),
              );

              // Save updated user data
              await AsyncStorage.setItem(
                'userData',
                JSON.stringify(profileResult.user),
              );
            } else {
              console.warn('⚠️ Profile fetch failed:', profileResult.message);
            }
          } catch (profileError) {
            console.error('❌ Error fetching profile:', profileError.message);
            // Don't fail the bootstrap - user can still navigate
          }
        }
      } catch (e) {
        console.error('❌ Error in bootstrap:', e.message);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrap();
  }, [dispatch]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // Check both token and isAuthenticated flag
  const isUserAuthenticated = token && isAuthenticated;

  return (
    <>
      <NavigationContainer ref={navigationRef}>
        {isUserAuthenticated ? (
          <AuthNavigation userRole={userRole} />
        ) : (
          <UnauthNavigation />
        )}
      </NavigationContainer>
      {/* Top banner for pushes received while the app is open */}
      {isUserAuthenticated && <InAppNotificationBanner />}
    </>
  );
};

export default RootNavigation;

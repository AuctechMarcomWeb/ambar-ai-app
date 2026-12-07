import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AppLayout from '../components/AppLayout/AppLayout';

// DASHBOARD

// SIDEBAR - Custom drawer UI
import Sidebar from '../components/Sidebar/Sidebar';


// COMPLIANCE SCREENS
import ComplianceScreen from '../Screens/Compliance/ComplianceScreen';
import ComplianceDetails from '../Screens/Compliance/ComplianceDetails';

// ALERTS SCREENS
import AlertsScreen from '../Screens/Alerts/AlertsScreen';
import AlertDetails from '../Screens/Alerts/AlertDetails';

// REPORTS SCREENS
import ReportsScreen from '../Screens/Reports/ReportsScreen';
import ReportDetails from '../Screens/Reports/ReportDetails';

// MAINTENANCE SCREENS
import MaintenanceScreen from '../Screens/Maintenance/MaintenanceScreen';
import MaintenanceDetails from '../Screens/Maintenance/MaintenanceDetails';

// SETTINGS SCREENS
import SettingsScreen from '../Screens/Settings/SettingsScreen';

// WORK MANAGEMENT SCREENS
import WorkManagementScreen from '../Screens/WorkManagement/WorkManagementScreen';
import WorkDetails from '../Screens/WorkManagement/WorkDetails';

// MORE SCREEN
import MoreScreen from '../Screens/More/MoreScreen';

/// PACKAGING SCREENS
import OrdersScreen from '../Screens/Packaging/Orders/OrdersScreen';
import OrderDetails from '../Screens/Packaging/Orders/OrderDetails';
import CreateOrder from '../Screens/Packaging/Orders/CreateOrder';
import ProductionScreen from '../Screens/Packaging/Production/ProductionScreen';
import ProductionDetails from '../Screens/Packaging/Production/ProductionDetails';
import MachineScreen from '../Screens/Packaging/Machine/MachineScreen';
import MachineDetails from '../Screens/Packaging/Machine/MachineDetails';
import QualityScreen from '../Screens/Packaging/Quality/QualityScreen';
import QualityDetails from '../Screens/Packaging/Quality/QualityDetails';
import WastageScreen from '../Screens/Packaging/Wastage/WastageScreen';
import WastageDetails from '../Screens/Packaging/Wastage/WastageDetails';

// PRINTING PRESS SCREENS
import PrintOrdersScreen from '../Screens/PrintingPress/PrintOrders/PrintOrdersScreen';
import PrintOrderDetails from '../Screens/PrintingPress/PrintOrders/PrintOrderDetails';
import DesignScreen from '../Screens/PrintingPress/Design/DesignScreen';
import DesignDetails from '../Screens/PrintingPress/Design/DesignDetails';
import ArtworkScreen from '../Screens/PrintingPress/Artwork/ArtworkScreen';
import ArtworkDetails from '../Screens/PrintingPress/Artwork/ArtworkDetails';
import PrintingScreen from '../Screens/PrintingPress/Printing/PrintingScreen';
import PrintingDetails from '../Screens/PrintingPress/Printing/PrintingDetails';
import FinishingScreen from '../Screens/PrintingPress/Finishing/FinishingScreen';
import FinishingDetails from '../Screens/PrintingPress/Finishing/FinishingDetails';

// CONSTRUCTION SCREENS
import ProjectsScreen from '../Screens/Construction/Projects/ProjectsScreen';
import ProjectDetails from '../Screens/Construction/Projects/ProjectDetails';
import SitesScreen from '../Screens/Construction/Sites/SitesScreen';
import SiteDetails from '../Screens/Construction/Sites/SiteDetails';
import LabourScreen from '../Screens/Construction/Labour/LabourScreen';
import LabourDetails from '../Screens/Construction/Labour/LabourDetails';
import SiteProgressScreen from '../Screens/Construction/SiteProgress/SiteProgressScreen';
import ProgressDetails from '../Screens/Construction/SiteProgress/ProgressDetails';
import MaterialRequestScreen from '../Screens/Construction/MaterialRequest/MaterialRequestScreen';
import MaterialRequestDetails from '../Screens/Construction/MaterialRequest/MaterialRequestDetails';
import SiteExpensesScreen from '../Screens/Construction/SiteExpenses/SiteExpensesScreen';
import ExpenseDetails from '../Screens/Construction/SiteExpenses/ExpenseDetails';

const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

// Packaging Stack
const PackagingStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="OrdersList" component={OrdersScreen} />
    <Stack.Screen name="OrderDetails" component={OrderDetails} />
    <Stack.Screen name="CreateOrder" component={CreateOrder} />
    <Stack.Screen name="ProductionScreen" component={ProductionScreen} />
    <Stack.Screen name="ProductionDetails" component={ProductionDetails} />
    <Stack.Screen name="MachineScreen" component={MachineScreen} />
    <Stack.Screen name="MachineDetails" component={MachineDetails} />
    <Stack.Screen name="QualityScreen" component={QualityScreen} />
    <Stack.Screen name="QualityDetails" component={QualityDetails} />
    <Stack.Screen name="WastageScreen" component={WastageScreen} />
    <Stack.Screen name="WastageDetails" component={WastageDetails} />
  </Stack.Navigator>
);

// Printing Press Stack
const PrintingPressStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="PrintOrdersList" component={PrintOrdersScreen} />
    <Stack.Screen name="PrintOrderDetails" component={PrintOrderDetails} />
    <Stack.Screen name="DesignScreen" component={DesignScreen} />
    <Stack.Screen name="DesignDetails" component={DesignDetails} />
    <Stack.Screen name="ArtworkScreen" component={ArtworkScreen} />
    <Stack.Screen name="ArtworkDetails" component={ArtworkDetails} />
    <Stack.Screen name="PrintingScreen" component={PrintingScreen} />
    <Stack.Screen name="PrintingDetails" component={PrintingDetails} />
    <Stack.Screen name="FinishingScreen" component={FinishingScreen} />
    <Stack.Screen name="FinishingDetails" component={FinishingDetails} />
  </Stack.Navigator>
);

// Construction Stack
const ConstructionStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ProjectsList" component={ProjectsScreen} />
    <Stack.Screen name="ProjectDetails" component={ProjectDetails} />
    <Stack.Screen name="SitesScreen" component={SitesScreen} />
    <Stack.Screen name="SiteDetails" component={SiteDetails} />
    <Stack.Screen name="LabourScreen" component={LabourScreen} />
    <Stack.Screen name="LabourDetails" component={LabourDetails} />
    <Stack.Screen name="SiteProgressScreen" component={SiteProgressScreen} />
    <Stack.Screen name="ProgressDetails" component={ProgressDetails} />
    <Stack.Screen
      name="MaterialRequestScreen"
      component={MaterialRequestScreen}
    />
    <Stack.Screen
      name="MaterialRequestDetails"
      component={MaterialRequestDetails}
    />
    <Stack.Screen name="SiteExpensesScreen" component={SiteExpensesScreen} />
    <Stack.Screen name="ExpenseDetails" component={ExpenseDetails} />
  </Stack.Navigator>
);

// Transport Stack
const TransportStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
  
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

// Reports Stack
const ReportsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ReportsList" component={ReportsScreen} />
    <Stack.Screen name="ReportDetails" component={ReportDetails} />
  </Stack.Navigator>
);

// Maintenance Stack
const MaintenanceStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MaintenanceList" component={MaintenanceScreen} />
    <Stack.Screen name="MaintenanceDetails" component={MaintenanceDetails} />
  </Stack.Navigator>
);

// Work Management Stack
const WorkManagementStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="WorkList" component={WorkManagementScreen} />
    <Stack.Screen name="WorkDetails" component={WorkDetails} />
  </Stack.Navigator>
);

// Main Drawer Navigator wrapped with AppLayout
// eslint-disable-next-line react/no-unstable-nested-components
const MainDrawer = () => {
  return (
    // <AppLayout>
      <Drawer.Navigator
        screenOptions={{
          headerShown: false,
          drawerActiveTintColor: '#FF7A00',
          drawerInactiveTintColor: '#64748B',
          drawerLabelStyle: {
            marginLeft: -16,
            fontSize: 14,
            fontWeight: '600',
          },
          swipeEnabled: false,
        }}
        drawerContent={props => <Sidebar {...props} />}
      >

        <Drawer.Screen
          name="Packaging"
          component={PackagingStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons
                name="package-variant"
                size={22}
                color={color}
              />
            ),
          }}
        />
        <Drawer.Screen
          name="PrintingPress"
          component={PrintingPressStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons name="printer" size={22} color={color} />
            ),
          }}
        />
        <Drawer.Screen
          name="Construction"
          component={ConstructionStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons name="hard-hat" size={22} color={color} />
            ),
          }}
        />
        <Drawer.Screen
          name="Transport"
          component={TransportStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons name="truck" size={22} color={color} />
            ),
          }}
        />
        <Drawer.Screen
          name="Compliance"
          component={ComplianceStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons
                name="file-check"
                size={22}
                color={color}
              />
            ),
          }}
        />
        <Drawer.Screen
          name="Alerts"
          component={AlertsStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons
                name="bell-alert"
                size={22}
                color={color}
              />
            ),
          }}
        />
        <Drawer.Screen
          name="Reports"
          component={ReportsStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons
                name="chart-line"
                size={22}
                color={color}
              />
            ),
          }}
        />
        <Drawer.Screen
          name="Maintenance"
          component={MaintenanceStack}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons name="wrench" size={22} color={color} />
            ),
          }}
        />
        <Drawer.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            drawerIcon: ({ color }) => (
              <MaterialCommunityIcons name="cog" size={22} color={color} />
            ),
          }}
        />
      </Drawer.Navigator>
    // </AppLayout>
  );
};

// Main Auth Navigation
const AuthNavigation = () => {
  return (
    <Stack.Navigator
      initialRouteName="MainDrawer"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="MainDrawer" component={MainDrawer} />
    </Stack.Navigator>
  );
};

export default AuthNavigation;

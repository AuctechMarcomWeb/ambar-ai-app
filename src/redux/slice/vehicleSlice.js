import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  // All vehicles in the system
  vehicles: [],
  // Filtered views
  gateEntryVehicles: [],
  transportAssignmentVehicles: [],
  dispatchLoadingVehicles: [],
  accountsBillingVehicles: [],
  gateExitVehicles: [],
  driverTripVehicles: [],
  // Currently selected vehicle for details
  selectedVehicle: null,
  loading: false,
  error: null,
};

const vehicleSlice = createSlice({
  name: 'vehicle',
  initialState,
  reducers: {
    setVehicles: (state, action) => {
      state.vehicles = action.payload;
    },
    addVehicle: (state, action) => {
      state.vehicles.push(action.payload);
    },
    updateVehicle: (state, action) => {
      const index = state.vehicles.findIndex(v => v.id === action.payload.id);
      if (index !== -1) {
        state.vehicles[index] = { ...state.vehicles[index], ...action.payload };
      }
    },
    deleteVehicle: (state, action) => {
      state.vehicles = state.vehicles.filter(v => v.id !== action.payload);
    },
    // Set filtered lists by status
    setGateEntryVehicles: (state, action) => {
      state.gateEntryVehicles = action.payload;
    },
    setTransportAssignmentVehicles: (state, action) => {
      state.transportAssignmentVehicles = action.payload;
    },
    setDispatchLoadingVehicles: (state, action) => {
      state.dispatchLoadingVehicles = action.payload;
    },
    setAccountsBillingVehicles: (state, action) => {
      state.accountsBillingVehicles = action.payload;
    },
    setGateExitVehicles: (state, action) => {
      state.gateExitVehicles = action.payload;
    },
    setDriverTripVehicles: (state, action) => {
      state.driverTripVehicles = action.payload;
    },
    setSelectedVehicle: (state, action) => {
      state.selectedVehicle = action.payload;
    },
    clearSelectedVehicle: state => {
      state.selectedVehicle = null;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: state => {
      state.error = null;
    },
    resetVehicleState: () => initialState,
  },
});

export const {
  setVehicles,
  addVehicle,
  updateVehicle,
  deleteVehicle,
  setGateEntryVehicles,
  setTransportAssignmentVehicles,
  setDispatchLoadingVehicles,
  setAccountsBillingVehicles,
  setGateExitVehicles,
  setDriverTripVehicles,
  setSelectedVehicle,
  clearSelectedVehicle,
  setLoading,
  setError,
  clearError,
  resetVehicleState,
} = vehicleSlice.actions;

export default vehicleSlice.reducer;

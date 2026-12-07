import { configureStore } from '@reduxjs/toolkit';
import userReducer from './slice/userSlice';
import vehicleReducer from './slice/vehicleSlice';
import workflowReducer from './slice/workflowSlice';

const store = configureStore({
  reducer: {
    user: userReducer,
    vehicle: vehicleReducer,
    workflow: workflowReducer,
  },
});

export default store;

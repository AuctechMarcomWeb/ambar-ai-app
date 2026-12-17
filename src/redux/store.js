import { configureStore } from '@reduxjs/toolkit';
import userReducer from './slice/userSlice';
import vehicleReducer from './slice/vehicleSlice';
import workflowReducer from './slice/workflowSlice';
import notificationReducer from './slice/notificationSlice';

const store = configureStore({
  reducer: {
    user: userReducer,
    vehicle: vehicleReducer,
    workflow: workflowReducer,
    notifications: notificationReducer,
  },
});

export default store;

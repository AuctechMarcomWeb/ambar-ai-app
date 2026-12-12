# Trip Routes & Driver Profile Integration Guide

## Overview

यह document trip.routes.js से APIs को ambar-ai-app में integrate करने की पूरी प्रक्रिया बताता है, साथ ही ड्राइवर profile में vehicle image upload functionality भी शामिल है।

## Files Created/Modified

### 1. API Services

#### `/src/api/tripApi.js` (NEW)
Trip management के लिए सभी API endpoints को handle करता है:

**Driver Endpoints:**
- `getMyActiveTrip()` - ड्राइवर का current active trip fetch करता है
- `arrivedAtFactory(tripId)` - Factory में arrival को mark करता है
- `updateDriverStatus(tripId, status, location)` - Driver status update करता है
- `addExpense(tripId, expenseData)` - Trip से संबंधित expense add करता है

**Other Roles:**
- Gate In/Out endpoints
- Transport Manager endpoints
- Dispatch Manager endpoints
- Bill generation
- General trip queries

#### `/src/api/userApi.js` (NEW)
User profile और vehicle image upload के लिए:

**Main Functions:**
- `uploadVehicleImages(vehicleImages)` - Vehicle images को FormData में upload करता है
- `updateUserProfile(userId, profileData)` - User profile को update करता है
- `getUserById(userId)` - User details fetch करता है
- `updateUserStatus(userId, status)` - User status update करता है

### 2. UI Screens

#### `/src/Screens/Profile/DriverProfileScreen.jsx` (NEW)
Driver profile management screen जहां:
- Driver की personal information display होती है
- Vehicle images को select और upload किया जा सकता है
- Multiple images का support है
- Profile information को update किया जा सकता है

**Key Features:**
- Image picker integration (`react-native-image-picker`)
- Batch image upload
- Image preview with remove button
- Profile update functionality

#### `/src/Screens/Driver/DriverTripScreen.jsx` (NEW)
Active trip management screen:
- Current active trip details
- Route information (pickup/delivery)
- Contact person information
- Trip statistics (items count, weight, delivery date)
- Action buttons:
  - Mark Arrived at Factory
  - Update Status (In Transit)
  - Add Expense

### 3. Navigation Updates

#### `/src/navigation/RootNavigation.js` (MODIFIED)
- `DriverProfileScreen` को import और register किया
- `DriverTripScreen` को import और register किया
- दोनों screens main Stack navigator में add किए गए

#### `/src/Screens/Settings/SettingsScreen.jsx` (MODIFIED)
- Driver role के लिए नया "Vehicle Details" option add किया
- यह option only DRIVER_TRANSPORTER role के लिए visible है
- DriverProfileScreen के लिए navigation link add किया

## Implementation Steps

### Step 1: Backend Routes Integration

Backend में सुनिश्चित करें कि:
1. `/api/v1/trips/*` सभी endpoints properly configured हैं
2. `/api/v1/users/upload-vehicle-images` multipart file upload को handle करता है
3. Authentication middleware सभी requests पर लगा है

### Step 2: Dependencies

निम्नलिखित packages की जांच करें:

```bash
npm list react-native-image-picker
npm list react-native-maps  # (DriverTripScreen के लिए)
npm list axios
npm list @react-native-async-storage/async-storage
```

### Step 3: Image Picker Configuration

**iOS (Info.plist) के लिए:**
```xml
<key>NSPhotoLibraryUsageDescription</key>
<string>Your App needs access to your photos</string>
<key>NSCameraUsageDescription</key>
<string>Your App needs access to your camera</string>
```

**Android (AndroidManifest.xml) के लिए:**
```xml
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.CAMERA" />
```

### Step 4: Redux Store

User slice में vehicle images को store करने के लिए update करें:

```javascript
// In user reducer
state.userData = {
  ...state.userData,
  vehicleImages: action.payload.vehicleImages
}
```

## Usage Examples

### 1. Driver Trip Status Update

```javascript
import { updateDriverStatus } from '../api/tripApi';

// Driver trip status को update करने के लिए
await updateDriverStatus(tripId, 'IN_TRANSIT', {
  lat: 28.123,
  lng: 77.456
});
```

### 2. Vehicle Image Upload

```javascript
import { uploadVehicleImages } from '../api/userApi';

const images = [
  {
    uri: 'file:///path/to/image1.jpg',
    type: 'image/jpeg',
    name: 'vehicle-front.jpg'
  },
  {
    uri: 'file:///path/to/image2.jpg',
    type: 'image/jpeg',
    name: 'vehicle-side.jpg'
  }
];

await uploadVehicleImages(images);
```

### 3. Get Active Trip

```javascript
import { getMyActiveTrip } from '../api/tripApi';

const trip = await getMyActiveTrip();
console.log(trip.pickupLocation, trip.deliveryLocation);
```

## Screen Navigation

### SettingsScreen से DriverProfileScreen:
```
Settings → Vehicle Details (for DRIVER role) → DriverProfileScreen
```

### DriverProfileScreen से Trip:
```
DriverProfileScreen → View Active Trip (DriverTripScreen)
```

## API Response Structure

### Trip Object
```javascript
{
  id: "trip-123",
  status: "ACTIVE",
  pickupLocation: "Factory A",
  deliveryLocation: "Warehouse B",
  contactPerson: {
    name: "John Doe",
    phone: "+91-9876543210"
  },
  itemsCount: 50,
  totalWeight: 1200,
  estimatedDelivery: "2024-12-15"
}
```

### User with Vehicle Images
```javascript
{
  id: "user-123",
  name: "Driver Name",
  email: "driver@example.com",
  phoneNumber: "+91-9876543210",
  licenseNumber: "DL0001",
  vehicleNumber: "UP01AB1234",
  vehicleImages: [
    "https://api.example.com/images/vehicle-1.jpg",
    "https://api.example.com/images/vehicle-2.jpg"
  ]
}
```

## Error Handling

सभी API calls में proper error handling है:

```javascript
try {
  const response = await uploadVehicleImages(images);
  Alert.alert('Success', 'Images uploaded successfully');
} catch (error) {
  Alert.alert('Error', error?.message || 'Failed to upload images');
}
```

## Testing Checklist

- [ ] ड्राइवर Settings में Vehicle Details option दिख रहा है
- [ ] DriverProfileScreen में personal info display हो रहा है
- [ ] Image picker काम कर रहा है
- [ ] Multiple images select हो सकती हैं
- [ ] Upload button काम कर रहा है
- [ ] Active trip details दिख रहा है
- [ ] Trip status update हो रहा है
- [ ] Expense add हो सकता है
- [ ] Contact person को call कर सकते हैं

## Troubleshooting

### Image Upload Error
1. Network connection check करें
2. Backend endpoint सही है या नहीं verify करें
3. Token authorization check करें
4. FormData format सही है या नहीं check करें

### Trip Not Loading
1. `getMyActiveTrip()` के लिए active trip है या नहीं check करें
2. API base URL सही है या नहीं check करें
3. Authentication token valid है या नहीं check करें

### Navigation Error
1. Screen name spelling match कर रहा है या नहीं
2. Navigation stack में screen registered है या नहीं
3. Import paths सही हैं या नहीं

## Future Enhancements

1. **GPS Tracking**: Real-time location tracking add करें
2. **Photo Validation**: Image validation rules add करें
3. **Document Upload**: Other documents (license, RC, etc.) upload करें
4. **Trip History**: Previous trips का history view करें
5. **Notifications**: Trip status updates के लिए notifications
6. **Offline Support**: Offline mode में data cache करें

## Support

किसी भी issue के लिए contact करें या logs को check करें।

# Phase 2 Setup Notes

## 1. Supabase

1. Run [supabase/sql/tracking_setup.sql](/Users/vijaychouhan-m4/Work/RealTimeDeliveryTracking/supabase/sql/tracking_setup.sql) in the Supabase SQL editor.
2. Create or identify authenticated customer and delivery users.
3. Insert one assignment row before tracking starts:

```sql
insert into public.order_assignments (order_id, customer_user_id, delivery_user_id)
values ('order-demo-1001', 'CUSTOMER_AUTH_UID', 'DELIVERY_AUTH_UID');
```

## 2. App Config

Update [src/config/appConfig.ts](/Users/vijaychouhan-m4/Work/RealTimeDeliveryTracking/src/config/appConfig.ts) with:

- `supabaseUrl`
- `supabaseAnonKey`
- `googleMapsApiKey`

## 3. Native Google Maps Keys

- Android: replace the placeholder value in [android/app/src/main/res/values/google_maps_api.xml](/Users/vijaychouhan-m4/Work/RealTimeDeliveryTracking/android/app/src/main/res/values/google_maps_api.xml)
- iOS: replace the placeholder `GoogleMapsApiKey` value in [ios/RealTimeDeliveryTracking/Info.plist](/Users/vijaychouhan-m4/Work/RealTimeDeliveryTracking/ios/RealTimeDeliveryTracking/Info.plist)

## 4. iOS Pods

After updating native dependencies, run:

```sh
cd ios
bundle exec pod install
```

## 5. Running the Demo

1. Open the app on the rider device and customer device.
2. Use the same order ID on both devices.
3. On the rider device, open the Delivery App mode and tap `Start Tracking`.
4. On the customer device, open the Customer App mode to watch realtime updates.

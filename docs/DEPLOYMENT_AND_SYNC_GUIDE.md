# DaVinci Dental — Deployment & Two-Way Synchronization Guide

## 1. Architecture Overview
- **Mobile App (`/Users/muneeb/Desktop/Davinci_PMS_APP`)**: React Native + Expo SDK 58 + Expo Router + TypeScript + TanStack Query ([GitHub Repo](https://github.com/RaoMuneebUrRahmanKhan/-PMSPortalAPP)).
- **Central Backend & Portal (`/Users/muneeb/Desktop/PMS-PORTAL-DAVINCI`)**: Next.js 15 App Router deployed at `https://pmsportal-seven.vercel.app` ([GitHub Repo](https://github.com/DaniyalFarrukh/PMS-PORTAL-DAVINCI)).
- **Central Database**: Supabase PostgreSQL (`https://supabase.com/dashboard/project/hkmqwlagjrpyzirzfwql`).

Both the Staff/Doctor Portal and the Patient Mobile App read and write to the exact same PostgreSQL tables (`patients`, `appointments`, `prescriptions`, `consultations`, `treatment_plans`, `invoices`, `payments`, `patient_documents`) via `PMS-PORTAL-DAVINCI`.

---

## 2. Backend Activation Steps (Required Once)

1. **Apply Database Migration `0005_patient_mobile_portal.sql`**:
   - Open `https://supabase.com/dashboard/project/hkmqwlagjrpyzirzfwql/sql/new`
   - Paste the contents of `PMS-PORTAL-DAVINCI/supabase/migrations/0005_patient_mobile_portal.sql` and click **Run**.
   - This adds `patient_accounts`, `patient_sessions`, `patient_otp_verifications`, `patient_push_tokens`, `patient_notifications`, `patient_feedback`, `mobile_idempotency_keys`, and `patient_visible` flags without affecting any existing staff tables.

2. **Deploy `PMS-PORTAL-DAVINCI` to Vercel**:
   - Push the updated `PMS-PORTAL-DAVINCI` code (`src/lib/mobile-auth.ts`, `src/modules/mobile-portal/*`, `src/app/api/mobile/v1/*`) to the GitHub repository connected to `pmsportal-seven.vercel.app`.
   - Ensure `AUTH_SECRET` (or `MOBILE_JWT_SECRET`) and `SUPABASE_SERVICE_ROLE_KEY` are set in Vercel Environment Variables.

---

## 3. Environment Variables

### Mobile App (`Davinci_PMS_APP`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_API_BASE_URL` | Base URL of the DaVinci PMS Next.js backend | `https://pmsportal-seven.vercel.app` |

### Backend (`PMS-PORTAL-DAVINCI`)
| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (`https://hkmqwlagjrpyzirzfwql.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service role key (never exposed to mobile) |
| `AUTH_SECRET` | Auth.js + Mobile JWT signing secret (min 16 chars) |
| `MOBILE_JWT_SECRET` | Optional dedicated HS256 secret for mobile patient tokens |

---

## 4. Production Builds (EAS)

```bash
cd /Users/muneeb/Desktop/Davinci_PMS_APP

# Preview Android APK for QA testing
npx eas-cli@latest build --platform android --profile preview

# Production Android AAB (Google Play Store)
npx eas-cli@latest build --platform android --profile production

# Production iOS IPA (Apple App Store)
npx eas-cli@latest build --platform ios --profile production
```

---

## 5. Mandatory Two-Way Synchronization Verification Checklist

Run these 10 checks once `0005_patient_mobile_portal.sql` is applied and `PMS-PORTAL-DAVINCI` is deployed:
1. Register or link a patient in the mobile app → verify the patient appears in `/patients` on `pmsportal-seven.vercel.app`.
2. Book an appointment in the mobile app → verify it appears in `/appointments` in the admin portal.
3. Reschedule an appointment in the admin portal → pull-to-refresh in the mobile app and verify the new time.
4. Cancel an appointment in the mobile app → verify `CANCELLED` status and reason in the admin portal.
5. Create a prescription in `/dental-records` → verify it appears read-only under **Records → Rx** in the mobile app.
6. Upload a dental X-ray/report in `/patients/[id]` → verify the patient can open it via signed URL in **Records → Files**.
7. Update patient phone/address in the mobile app **Profile** → verify the update in `/patients/[id]` in the admin portal.
8. Create an invoice in `/billing` → verify it appears under **Payments** in the mobile app.
9. Record a payment in `/billing` → verify the updated `PAID` / `PARTIALLY_PAID` status and balance in the mobile app.
10. Attempt simultaneous booking of the same doctor/slot from two devices → verify `book_appointment_atomic` rejects the second with `409 CONFLICT` and prevents double-booking.

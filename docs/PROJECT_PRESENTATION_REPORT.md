# DaVinci Dental — Cross-Platform Patient Mobile Application
## Executive Project & Technical Presentation Report

### 1. Project Overview
The **DaVinci Dental Patient Mobile Application** (`Davinci_PMS_APP`) is a cross-platform iOS & Android application built with **React Native, Expo (SDK 58), TypeScript, and Expo Router**. It operates as a connected patient-facing extension of the **DaVinci Dental Doctor/Admin Management Portal** (`PMS-PORTAL-DAVINCI`), sharing the **same central Supabase PostgreSQL database** (`gordhtvjoxsvxepvnqzx`) with two-way data synchronization.

- **Mobile App Repository**: `https://github.com/RaoMuneebUrRahmanKhan/-PMSPortalAPP`
- **Backend & Web Portal Repository**: `https://github.com/RaoMuneebUrRahmanKhan/PMS-PORTAL-BACKEND`
- **Web Admin Portal**: `https://pmsportal-seven.vercel.app`
- **Central Database**: Supabase PostgreSQL (`gordhtvjoxsvxepvnqzx`)

### 2. Implemented Features & Architecture
- **Shared Central Database**: Reads and writes directly to `patients`, `appointments`, `prescriptions`, `consultations`, `treatment_plans`, `invoices`, `payments`, and `patient_documents`.
- **Concurrency & Security**: Reuses `book_appointment_atomic` (`pg_advisory_xact_lock`), `Idempotency-Key` headers, HMAC-SHA256 Bearer JWTs + refresh tokens (`expo-secure-store`), OTP-verified existing-patient account linking (`PAT-XXXXXX`), and signed private document URLs.
- **5-Tab Mobile UI**: Home Dashboard, Appointments (Book/Reschedule/Cancel), Records (Rx, Treatment Plans, EMR, X-Rays/PDFs), Payments (PKR invoices & history), and Profile (Branches, Doctors, Feedback & Support).

### 3. Verification Results
- `npx expo-doctor`: **20/20 passed**
- `npx tsc --noEmit` & `npx expo lint` (Mobile): **0 errors, 0 warnings**
- `node --test scripts/mobile-unit.test.mjs`: **2/2 passed**
- `npm run typecheck`, `npm run lint`, `npm run test:unit` (Backend): **0 errors, 24/24 unit tests passed**
- Live E2E Sync (`scripts/verify-sync.mjs`): **9/9 scenarios passed**
- iOS Simulator: **Verified live**

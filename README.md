# HealthSphere Mobile (React Native / Expo)

Cross-platform **iOS, Android & Tablet** mobile application for **HealthSphere** — Unified AI Health Intelligence, Longitudinal EHR, Smart Doctor Matching & Clinical Commission Platform (UBIT, University of Karachi — BSCS FYP 2026).

Connected live out-of-the-box to the deployed **Railway NestJS API** (`https://healthsphere-api-production.up.railway.app/api/v1`) and **Neon PostgreSQL 16** database.

## Features
- **Adaptive Responsive UI:** Scales seamlessly across small phones (360px), flagship phones (430px), foldables, and tablets (768px–1024px+) using `SafeAreaProvider` and `useResponsive()`.
- **Role-Based Portals:**
  - **Patient Portal:** Live KPIs, Vitals Logger, 12-Month Lab Results, Timeline, Medication Reminders + Drug Interaction Checker, Symptom Triage, Smart Doctor Matching & Booking (with real Pakistani doctors from AKUH, LNH, Shaukat Khanum, Shifa), Bilingual EN/UR AI Chat, Hospital Data-Sharing Consents & Notifications.
  - **Clinician Portal:** Practice KPIs, Earnings & Commission Payouts (85%), Consultation Queue with 1-tap Confirm/Complete, AI Clinical Assistant.
  - **Admin Portal:** Live Platform Metrics, 15% Commission Settings, and Commission Ledger Settlement.
- **Secure Auth:** JWT Bearer auth with automatic refresh-token rotation stored in `expo-secure-store`.

## Run Locally
```bash
npm install --legacy-peer-deps
npm run typecheck
npx expo start
```
Scan the QR code with **Expo Go** on Android or iOS, or press `w` for Web preview.

## Live Demo Accounts
- **Patient:** `patient@demo.com` / `demo123` (or `hamza.qureshi@healthsphere.pk` / `HealthSphere@2026`)
- **AKUH Cardiologist:** `dr.abdul.baqi@healthsphere.pk` / `HealthSphere@2026`
- **Ops Admin:** `ops.admin@healthsphere.pk` / `HealthSphere@2026`

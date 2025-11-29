# Privacy Booking App: Test Guide & Security Analysis

This document provides a comprehensive guide to testing the application's features and explains how the core security requirements are implemented.

---

## Part 1: Security Requirements Analysis

### SEC-REQ-01 — Minimal-Use Address Sharing
**Requirement:** Reveal exact address ONLY to the assigned provider after acceptance.
**Implementation:**
-   **Data Structure:** The full address is stored in a **private subcollection** (`bookings/{id}/private/details`), separate from the public booking document.
-   **Security Rules:** Firestore Security Rules (`firestore.rules`) strictly enforce that only the **assigned provider** (where `resource.data.providerId == request.auth.uid`) AND only when the status is **"accepted"** can read this subcollection.
-   **UI:** The Provider UI (`app/provider/job/[id]/page.tsx`) displays a blurred placeholder ("123 Hidden Street") until the booking status changes to "accepted".

### SEC-REQ-02 — Encrypted Encounter Tokens
**Requirement:** Generate unique, encrypted tokens for contact tracing.
**Implementation:**
-   **Generation:** When a booking is created, the client calls `/api/generateToken`.
-   **Encryption:** The server generates a random UUID and encrypts it using `AES-256-CBC` with a server-side secret key (`ENCRYPTION_KEY`).
-   **Storage:** The **encrypted** token is stored in the Firestore `bookings` and `encounters` collections. The plain token is returned *once* to the User (and later to the Provider upon acceptance) to be stored locally. The database never sees the plain token in a readable format without the key.

### SEC-REQ-03 — Local Device-Based Risk Check
**Requirement:** User devices maintain a local list of tokens and check for exposure locally.
**Implementation:**
-   **Local Storage:** Both Users (upon creation) and Providers (upon acceptance) save the plain encounter token to their browser's `localStorage` (`encounterTokens` key).
-   **Exposure List:** When a positive case is reported, the server decrypts the relevant tokens and publishes them to the `exposureTokens` collection.
-   **Local Check:** The `ExposureStatus` component fetches this public list and compares it against the `localStorage` tokens **on the client side**. The user's history is never uploaded for checking.

### SEC-REQ-04 — Basic Role-Based Access Control (RBAC)
**Requirement:** Enforce roles (User vs. Provider) for data access.
**Implementation:**
-   **Profile:** Users have a `role` field in their profile (`user` or `provider`).
-   **Route Protection:** The `ProtectedRoute` component checks this role and redirects unauthorized users (e.g., a Provider cannot access `/user/create-booking`).
-   **Data Access:** Firestore Rules allow Providers to read `bookings` but not write to them (except specific status updates). Users can only read their own bookings.

### SEC-REQ-05 — Coarse Availability Windows
**Requirement:** Use "Morning/Afternoon" instead of exact times.
**Implementation:**
-   **Data Model:** The `timeWindow` field in the booking is a string enum ("morning", "afternoon", "evening"), not a timestamp.
-   **UI:** The `TimeWindowSelector` component restricts input to these coarse options.
-   **Privacy:** This prevents inferring a user's exact daily schedule from the booking data.

---

## Part 2: Test Guide

Follow these steps to verify all features and security requirements.

### Prerequisites
1.  Open two different browsers (e.g., Chrome and Edge) or use Incognito mode to simulate two different users.
2.  Ensure the development server is running (`npm run dev`).

### Scenario 1: The "Happy Path" Booking Flow

#### Step 1: Create a User Account (Browser A)
1.  Navigate to `http://localhost:3000`.
2.  Click "Get Started" -> "Sign Up".
3.  Select **Customer** role.
4.  Enter Email: `user@test.com`, Password: `password123`, Phone: `+15550001111`.
5.  Click "Sign Up".
6.  **Verify:** You are redirected to `/user/home`.

#### Step 2: Create a Booking (Browser A)
1.  Click "Request Service".
2.  Select "Cleaning", Suburb "Downtown", Time "Morning".
3.  Enter Full Address: **"42 Wallaby Way, Sydney"**.
4.  Click "Submit Request".
5.  **Verify:**
    -   Toast appears: "Booking created successfully!".
    -   You are redirected to Dashboard.
    -   The new booking appears in "Your Requests".

#### Step 3: Create a Provider Account (Browser B)
1.  Navigate to `http://localhost:3000`.
2.  Click "Get Started" -> "Sign Up".
3.  Select **Provider** role.
4.  Enter Email: `provider@test.com`, Password: `password123`, Phone: `+15559998888`.
5.  Click "Sign Up".
6.  **Verify:** You are redirected to `/provider/home`.

#### Step 4: View Job Opportunity (Browser B)
1.  You should see the booking created by User A in "Available Jobs".
2.  Click "View Details".
3.  **Verify (SEC-REQ-01):**
    -   Address shows as **"123 Hidden Street, Secret Location"** (Blurred).
    -   Suburb "Downtown" is visible.
    -   "Accept Job Now" button is visible.

#### Step 5: Accept Job (Browser B)
1.  Click "Accept Job Now".
2.  **Verify:**
    -   Toast appears: "Job accepted! Address unlocked.".
    -   Status changes to "Accepted".
    -   **Address now shows: "42 Wallaby Way, Sydney"**.
    -   (Internal): The encounter token is saved to Provider's `localStorage`.

#### Step 6: Verify User View (Browser A)
1.  Refresh the User Dashboard.
2.  Click "View Details" on the booking.
3.  **Verify:**
    -   Status is "Accepted".
    -   Provider details (Name/Phone) are visible.

---

### Scenario 2: Privacy & Contact Tracing Flow

#### Step 1: Simulate a Positive Report (Browser A - User)
1.  Go to Dashboard.
2.  Click "Report Positive Test".
3.  Select a date (e.g., today).
4.  Check the confirmation box.
5.  Click "Submit Anonymous Report".
6.  **Verify:** Toast "Report submitted...".

#### Step 2: Verify Exposure Alert (Browser B - Provider)
1.  Go to Provider Dashboard (`/provider/home`).
2.  **Verify (SEC-REQ-03):**
    -   The "Exposure Status" card (top right) should change from "Safe" (Green) to **"Possible Exposure" (Red)**.
    -   It should say "1 potential exposure(s) detected".
    -   *Note: This works because Provider B saved the token when they accepted the job, and User A just reported that same token.*

---

### Scenario 3: Security & RBAC Tests

#### Test 1: Provider accessing User Page
1.  In Browser B (Provider), try to navigate to `/user/create-booking`.
2.  **Verify:** You are redirected to `/provider/home` (or login).

#### Test 2: User accessing Provider Page
1.  In Browser A (User), try to navigate to `/provider/jobs`.
2.  **Verify:** You are redirected to `/user/home` (or login).

#### Test 3: Address Privacy (Console Check)
1.  In Browser B (Provider), *before* accepting a job, open Developer Tools -> Network.
2.  Look for the Firestore request for the booking.
3.  **Verify:** The `private/details` subcollection fetch should fail or not be attempted, or return "Permission Denied" if forced. The UI handles this gracefully.

---

## Part 3: Resetting the Environment

To run a fresh test, you need to clear data from both the Cloud Database (Firestore) and your Local Browser.

### 1. Clear Cloud Data (Firebase Console)
Since this is a secure production-like environment, the app prevents users from deleting their own history. You must use the Firebase Console:
1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Select your project.
3.  **Firestore Database:** Delete the following collections:
    -   `bookings`
    -   `users`
    -   `encounters`
    -   `exposureTokens`
4.  **Authentication:** Go to the "Authentication" tab and delete all users.

### 2. Clear Local Data (Browser)
1.  **Chrome/Edge:** Press `F12` to open Developer Tools.
2.  Go to the **Application** tab.
3.  Under **Local Storage**, right-click your URL (e.g., `http://localhost:3000`) and select **Clear**.
4.  Refresh the page.

### 3. Restart Server (Optional)
If you made code changes or want a clean terminal:
1.  Press `Ctrl + C` in your terminal to stop the server.
2.  Run `npm run dev` to start it again.

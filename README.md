PrivacyBook – Privacy-by-Design Home Services Platform

PrivacyBook is a secure home-services platform built using a Privacy-by-Design architecture. It solves the conflict between required service utility (sharing location for bookings) and user privacy (preventing profiling or surveillance).
The system integrates an anonymous Zero-Knowledge Contact Tracing protocol and strict Role-Based Access Control (RBAC) to protect user data end-to-end.

🛡️ Core Security & Privacy Features

PrivacyBook is engineered around five major security pillars:

🙈 Minimal-Use Address Sharing

Full home addresses are encrypted at rest and never shown to providers until they accept a booking. Before acceptance, providers only see the suburb.

🔐 Decentralized Contact Tracing (Zero-Knowledge)

An encounter-token exchange protocol inspired by DP-3T is used.
Only encrypted tokens are stored in Firestore — the server never sees raw encounter identifiers.

📱 Client-Side Exposure Analysis (Edge Computing)

All exposure matching is performed locally on the device.
This ensures the server cannot infer user movements or interactions.

👤 Strict RBAC (Role-Based Access Control)

Server and database rules enforce role separation and visibility:

Users can see their own bookings only.

Providers can view sensitive fields only after accepting a job.

🕒 Coarse Time Windows

Booking times are stored as generalized ranges (e.g., Morning/Afternoon) to prevent behavioural profiling based on exact timestamps.

🛠️ Tech Stack
Layer	Technology
Frontend	Next.js 16 (React 19)
Styling	Tailwind CSS
Backend	Firebase Authentication + Firestore
Cryptography	Node.js crypto (AES-256-CBC)
Language	TypeScript
🚀 Getting Started
📌 Prerequisites

Node.js 18+

Firebase project (created from Firebase Console)

1. Clone the Repository
git clone https://github.com/yourusername/privacybook.git
cd privacybook

2. Install Dependencies
npm install
# or
yarn install

3. Configure Environment Variables

Create a file named .env.local in the project root:

# Public Firebase Config (Browser Safe)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Server-Side Secret Key (NEVER expose this)
# Must be exactly 32 characters for AES-256
ENCRYPTION_KEY=12345678901234567890123456789012

4. Set Firestore Security Rules

Go to Firebase Console → Firestore Database → Rules
Paste the rules from your firestore.rules file.

Example enforcement rule (address protection):

// Providers can only view a booking if they are assigned to it.
allow read: if request.auth != null &&
  get(/databases/$(database)/documents/bookings/$(bookingId))
    .data.providerId == request.auth.uid;


This prevents enumeration attacks and unauthorized reads.

5. Start the Development Server
npm run dev


Visit:
👉 http://localhost:3000

🧪 Testing the Privacy Flow
1. User Booking

Log in as a User

Create a new booking (suburb = public, full address = private/encrypted)

2. Provider View (Before Acceptance)

In an incognito window:

Log in as a Provider

See only the suburb
→ Address remains hidden ("Encrypted")

3. Provider View (After Acceptance)

Accept the booking

Full address unlocks and decrypts client-side

4. Exposure Token Exchange

Users and providers exchange encounter tokens locally (anonymous UUIDs)

Only encrypted tokens go to Firestore

5. Perform Exposure Check

User → press Report Positive Test

Provider → dashboard shows “Exposure Detected” if tokens match locally

No identities are exposed in the process.

📂 Project Structure
privacybook/
 ├── app/                 # Next.js App Router pages
 ├── components/          # UI Components
 ├── lib/                 # Crypto, Firebase, Helpers
 ├── public/              # Static assets
 ├── firestore.rules      # Firestore security rules
 ├── package.json
 └── README.md
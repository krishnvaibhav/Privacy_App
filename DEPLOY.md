# Deployment Guide

The application has been successfully built locally. To deploy it to the web, we recommend using **Vercel**, the creators of Next.js, for the best compatibility.

## Option 1: Deploy with Vercel (Recommended)

1.  **Run the deployment command:**
    Run the following command in your terminal:
    ```bash
    npx vercel
    ```

2.  **Follow the prompts:**
    -   **Set up and deploy?** [Y]
    -   **Which scope?** [Select your account]
    -   **Link to existing project?** [N]
    -   **Project Name:** privacy-booking-app (or your preference)
    -   **Directory:** ./ (default)
    -   **Want to modify settings?** [N] (default settings work for Next.js)

3.  **Wait for deployment:**
    Vercel will upload your code, build it in the cloud, and provide you with a production URL.

## Option 2: Deploy to Firebase Hosting

If you prefer to keep everything in Firebase:

1.  **Install Firebase Tools:**
    ```bash
    npm install -g firebase-tools
    ```

2.  **Login:**
    ```bash
    firebase login
    ```

3.  **Initialize Hosting:**
    ```bash
    firebase init hosting
    ```
    -   Select "Use an existing project".
    -   Detected Next.js codebase? **Yes**.
    -   Set up automatic builds? **No** (unless you use GitHub).

4.  **Deploy:**
    ```bash
    firebase deploy --only hosting
    ```

## Environment Variables

**Important:** You must add your environment variables to your deployment platform.

**For Vercel:**
Go to your Project Settings -> Environment Variables and add:
-   `NEXT_PUBLIC_FIREBASE_API_KEY`
-   `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
-   `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
-   `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
-   `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
-   `NEXT_PUBLIC_FIREBASE_APP_ID`
-   `ENCRYPTION_KEY` (For the server-side token encryption)

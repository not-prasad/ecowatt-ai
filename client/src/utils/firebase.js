import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, deleteToken } from 'firebase/messaging';

// 7. Environment Variable Validation
const requiredEnvVars = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_VAPID_KEY'
];

const missingVars = requiredEnvVars.filter((v) => !import.meta.env[v]);
if (missingVars.length > 0) {
  console.error('[FCM ERROR] Missing required Firebase environment variables:', missingVars);
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let app;
export let messaging;

// 1. Add Browser Compatibility Detection
export const isPushSupported = () => {
  const isSupported =
    'serviceWorker' in navigator &&
    'Notification' in window &&
    'PushManager' in window;
  
  if (!isSupported) {
    console.warn('[FCM FALLBACK] Browser does not support Push API. WebSocket fallback will be used.');
  }
  return isSupported;
};

// 2. Add HTTPS Environment Validation
export const isSecureContext = () => {
  const isSecure = window.isSecureContext || window.location.hostname === 'localhost';
  if (!isSecure) {
    console.warn('[FCM FALLBACK] Insecure context detected (HTTP). Push messaging requires HTTPS. WebSocket fallback will be used.');
  }
  return isSecure;
};

try {
  if (missingVars.length === 0 && isPushSupported() && isSecureContext()) {
    app = initializeApp(firebaseConfig);
    messaging = getMessaging(app);
    console.log('[FCM INIT] Firebase Messaging initialized successfully.');
  }
} catch (error) {
  console.error('[FCM ERROR] Firebase initialization failed:', error.message);
}

async function getOrRegisterSW() {
  try {
    const existing = await navigator.serviceWorker.getRegistrations();
    const fcmSW = existing.find(r =>
      r.active?.scriptURL?.includes('firebase-messaging-sw.js') ||
      r.waiting?.scriptURL?.includes('firebase-messaging-sw.js') ||
      r.installing?.scriptURL?.includes('firebase-messaging-sw.js')
    );

    if (fcmSW) {
      if (fcmSW.waiting) {
        console.log('[FCM SW] New service worker is waiting — activating it now...');
        fcmSW.waiting.postMessage({ type: 'SKIP_WAITING' });
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      console.log('[FCM SW] Reusing existing service worker:', fcmSW.scope);
      return fcmSW;
    }

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    console.log('[FCM SW] Service worker registered:', registration.scope);
    return registration;
  } catch (swErr) {
    console.error('[FCM ERROR] Service worker setup failed:', swErr.message);
    return null;
  }
}

export const requestForToken = async () => {
  try {
    if (!messaging) {
      console.warn('[FCM FALLBACK] Messaging not initialized. Cannot request token.');
      return null;
    }

    const permission = await window.Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('[FCM TOKEN] Notification permission denied by user.');
      return null;
    }

    const registration = await getOrRegisterSW();
    if (!registration) return null;

    const currentToken = await getToken(messaging, {
      serviceWorkerRegistration: registration,
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY
    });

    if (currentToken) {
      console.log('[FCM TOKEN] Token obtained successfully.');
      return currentToken;
    } else {
      console.warn('[FCM FALLBACK] No token received — push service may be unavailable. WebSocket fallback active.');
      return null;
    }
  } catch (error) {
    if (error.name === 'AbortError' || (error.message && error.message.includes('push service'))) {
      console.warn('[FCM FALLBACK] Push service unavailable on this network. WebSocket fallback active.');
    } else if (error.message && error.message.includes('permission denied')) {
      console.warn('[FCM ERROR] Token generation failed: permission denied. Please allow notifications.');
    } else {
      console.error('[FCM ERROR] Token retrieval failed:', error.message);
    }
    return null;
  }
};

export const removeToken = async () => {
  if (!messaging) return false;
  try {
    const success = await deleteToken(messaging);
    if (success) {
      console.log('[FCM TOKEN] Token deleted successfully.');
    } else {
      console.warn('[FCM ERROR] Token deletion failed.');
    }
    return success;
  } catch (err) {
    console.error('[FCM ERROR] Error deleting token:', err.message);
    return false;
  }
};

export const onMessageListener = () => {
  if (!messaging) return Promise.resolve(null);
  return new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      console.log('[FCM TOKEN] Foreground message received:', payload);
      resolve(payload);
    });
  });
};

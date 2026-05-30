importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

// Firebase config (must match the React app config)
const firebaseConfig = {
  apiKey: "AIzaSyCKhNh-RVTrlmPpCowbfr4FXzkOUkSW-Ls",
  authDomain: "ecowatt-3474e.firebaseapp.com",
  projectId: "ecowatt-3474e",
  storageBucket: "ecowatt-3474e.firebasestorage.app",
  messagingSenderId: "641240016834",
  appId: "1:641240016834:web:7c69c8261dae1feaa5185b"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

// ✅ Immediately take control when a new version is deployed
// This prevents the "waiting to activate" deadlock seen in DevTools
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// ✅ Allow the React app to programmatically trigger skipWaiting
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[FCM SW] Received background message ', payload);

  const notificationTitle = payload.notification?.title || 'EcoWatt Alert';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new energy alert.',
    icon: '/vite.svg',
    badge: '/vite.svg',
    data: {
      url: '/iot-dashboard' // 6. Redirect to dashboard
    }
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// 6. Add Background Notification Click Actions
self.addEventListener('notificationclick', (event) => {
  console.log('[FCM SW] Notification clicked', event);
  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/iot-dashboard';

  // This looks to see if the current is already open and
  // focuses if it is
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Check if there is already a window/tab open with the target URL
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(urlToOpen) && 'focus' in client) {
          return client.focus();
        }
      }
      // If not, open a new window/tab
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

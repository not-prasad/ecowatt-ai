const axios = require('axios');
const twilio = require('twilio');

/**
 * Sends a mobile notification warning to the user
 * Supports Twilio SMS and Telegram Bot API
 * 
 * @param {Object} options
 * @param {string} options.userPhone - The user's phone number (for Twilio)
 * @param {string} options.title - The title of the alert
 * @param {string} options.message - The detailed alert message
 * @param {string} options.severity - Low, Medium, High, or Critical
 */
exports.sendMobileNotification = async ({ userPhone, fcmToken, title, message, severity }) => {
  const logPrefix = `[Mobile Alert - ${severity.toUpperCase()}]`;
  const fullText = `${logPrefix} ${title}: ${message}`;

  // 1. Terminal Console Fallback (Always Log)
  console.log('\n' + '='.repeat(60));
  console.log(`📱 ${logPrefix}`);
  console.log(`Title:    ${title}`);
  console.log(`Message:  ${message}`);
  console.log('='.repeat(60) + '\n');

  let sentSMS = false;
  let sentTelegram = false;

  // 2. Twilio SMS / WhatsApp Dispatch
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, TWILIO_USE_WHATSAPP } = process.env;
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER && userPhone) {
    try {
      const isWhatsApp = TWILIO_USE_WHATSAPP === 'true';
      const prefix = isWhatsApp ? 'whatsapp:' : '';
      
      // Ensure userPhone has country code if using WhatsApp (e.g., +91 for India)
      let formattedPhone = userPhone;
      if (isWhatsApp && !formattedPhone.startsWith('+')) {
        // Fallback to India +91 if country code isn't provided (adjust if needed)
        formattedPhone = '+91' + formattedPhone;
      }

      const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
      await client.messages.create({
        body: `⚡ EcoWatt AI [${severity.toUpperCase()}]: *${title}*\n${message}`,
        from: `${prefix}${TWILIO_PHONE_NUMBER}`,
        to: `${prefix}${formattedPhone}`
      });
      console.log(`✅ ${isWhatsApp ? 'WhatsApp message' : 'SMS'} successfully sent to ${formattedPhone} via Twilio.`);
      sentSMS = true;
    } catch (err) {
      console.error(`❌ Twilio delivery failed: ${err.message}`);
    }
  } else {
    console.log(`ℹ️ Twilio alert skipped: Credentials or phone number not set in server/.env`);
  }

  // 3. Telegram Bot API Dispatch (FREE & highly recommended for project demos!)
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    try {
      const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
      const markdownMessage = `⚡ *EcoWatt AI Warning* [${severity.toUpperCase()}]\n\n*${title}*\n${message}`;
      
      await axios.post(telegramUrl, {
        chat_id: TELEGRAM_CHAT_ID,
        text: markdownMessage,
        parse_mode: 'Markdown'
      });
      console.log(`✅ Telegram alert successfully pushed to Chat ID ${TELEGRAM_CHAT_ID}.`);
      sentTelegram = true;
    } catch (err) {
      console.error(`❌ Telegram delivery failed: ${err.message}`);
    }
  } else {
    console.log(`ℹ️ Telegram alert skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set in server/.env`);
  }

  // 4. Firebase Cloud Messaging (FCM) Dispatch
  let sentFCM = false;
  if (fcmToken) {
    try {
      const admin = require('firebase-admin');
      // Initialize only once using the explicit service account JSON
      if (!admin.apps.length) {
        const serviceAccount = require('../ecowatt-3474e-firebase-adminsdk-fbsvc-bf9fac4635.json');
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
        });
      }
      
      const fcmMessage = {
        notification: {
          title: `⚡ EcoWatt AI [${severity.toUpperCase()}]: ${title}`,
          body: message,
        },
        token: fcmToken,
      };
      
      await admin.messaging().send(fcmMessage);
      console.log(`✅ FCM Push Notification successfully sent to device.`);
      sentFCM = true;
    } catch (err) {
      console.error(`❌ FCM delivery failed: ${err.message}`);
    }
  } else {
    console.log(`ℹ️ FCM alert skipped: No FCM token registered for this user.`);
  }

  return {
    success: sentSMS || sentTelegram || sentFCM || true, // True because console fallback always succeeds
    channels: {
      sms: sentSMS,
      telegram: sentTelegram,
      fcm: sentFCM,
      console: true
    }
  };
};

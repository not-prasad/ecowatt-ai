# Gmail Email Setup Guide

## Error: "535-5.7.8 Username and Password not accepted"

This error means Gmail is rejecting your credentials. You **MUST** use a Gmail App Password, not your regular Gmail password.

## Step-by-Step Setup:

### 1. Enable 2-Step Verification
1. Go to: https://myaccount.google.com/security
2. Find "2-Step Verification" section
3. Click "Get started" or "Turn on"
4. Follow the prompts to enable it

### 2. Generate App Password
1. Go to: https://myaccount.google.com/apppasswords
   - Or: Google Account → Security → App Passwords
2. Select app: Choose "Mail"
3. Select device: Choose "Other (Custom name)"
   - Enter: "Electricity Bill App"
4. Click "Generate"
5. Copy the 16-character password (looks like: `abcd efgh ijkl mnop`)

### 3. Update server/.env file
Open `server/.env` and update these lines:

```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=abcdefghijklmnop
EMAIL_SERVICE=gmail
```

**Important:**
- Use your full Gmail address (e.g., `prasad@gmail.com`)
- Use the 16-character App Password (remove spaces if any)
- Do NOT use your regular Gmail password

### 4. Restart Server
After updating `.env`, restart your backend server:
```bash
cd server
npm start
```

## Troubleshooting:

### Still getting error?
1. **Check if 2-Step Verification is enabled**
   - Go to: https://myaccount.google.com/security
   - Make sure "2-Step Verification" shows "On"

2. **Verify App Password**
   - Make sure you copied the entire 16-character password
   - No spaces in the password
   - Password should look like: `abcdefghijklmnop`

3. **Check .env file**
   - Make sure there are no quotes around values
   - No extra spaces
   - Correct format:
     ```
     EMAIL_USER=your-email@gmail.com
     EMAIL_PASSWORD=your16charapppassword
     EMAIL_SERVICE=gmail
     ```

4. **Restart server**
   - Stop the server (Ctrl+C)
   - Start again: `npm start`

## Alternative: Use Different Email Service

If Gmail doesn't work, you can use other services:

### Outlook/Hotmail:
```env
EMAIL_SERVICE=hotmail
EMAIL_USER=your-email@outlook.com
EMAIL_PASSWORD=your-password
```

### Custom SMTP:
```env
EMAIL_SERVICE=custom
EMAIL_HOST=smtp.yourdomain.com
EMAIL_PORT=587
EMAIL_USER=your-email@yourdomain.com
EMAIL_PASSWORD=your-password
```

## Need Help?
Check the server terminal for detailed error messages. The error will show exactly what's wrong with the email configuration.


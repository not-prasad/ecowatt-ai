# Email Setup Instructions

## Current Issue
Your `server/.env` file still has **placeholder values** that need to be replaced with your actual Gmail credentials.

## Step-by-Step Fix

### 1. Check Current Configuration
Open `server/.env` and verify you see:
```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

If you see these placeholder values, you need to replace them!

### 2. Enable 2-Step Verification
1. Go to: https://myaccount.google.com/security
2. Find "2-Step Verification"
3. Click "Get started" or "Turn on"
4. Follow the prompts to enable it

### 3. Generate Gmail App Password
1. Go to: https://myaccount.google.com/apppasswords
   - Or navigate: Google Account → Security → App Passwords
2. Select:
   - **App**: Mail
   - **Device**: Other (Custom name)
   - Enter name: "Electricity Bill App"
3. Click **Generate**
4. Copy the **16-character password** (looks like: `abcd efgh ijkl mnop`)

### 4. Update server/.env File
Open `server/.env` and replace the placeholder values:

**Before (WRONG):**
```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

**After (CORRECT):**
```env
EMAIL_USER=prasad@gmail.com
EMAIL_PASSWORD=abcdefghijklmnop
```

**Important:**
- Replace `prasad@gmail.com` with YOUR actual Gmail address
- Replace `abcdefghijklmnop` with YOUR 16-character App Password
- Remove ALL spaces from the App Password
- No quotes needed around values
- No extra spaces before/after values

### 5. Restart Server
After updating `.env`:
1. Stop the server (press `Ctrl+C` in the terminal)
2. Start again: `npm start`
3. Try downloading the bill again

## Verification Checklist

✅ 2-Step Verification is enabled  
✅ App Password generated (16 characters)  
✅ EMAIL_USER updated with your Gmail address  
✅ EMAIL_PASSWORD updated with App Password (no spaces)  
✅ Server restarted after updating .env  

## Common Mistakes

❌ Using regular Gmail password instead of App Password  
❌ Not enabling 2-Step Verification first  
❌ Leaving spaces in the App Password  
❌ Using placeholder values  
❌ Not restarting server after updating .env  

## Still Not Working?

1. **Check server terminal** for detailed error messages
2. **Verify .env file** - make sure values are correct (no quotes, no spaces)
3. **Test App Password** - try generating a new one
4. **Check Gmail account** - make sure it's not locked or restricted

## Need Help?

Check the server terminal output - it will show the exact error message from Gmail.


# CAPTCHA Workaround for uARO Scraper

## The Problem

uARO has Google reCAPTCHA v2 protection on their login page. This means automated scripts cannot login directly without solving the CAPTCHA.

**Error you'll see:**
```
Login failed: CAPTCHA required. Please login manually through browser first.
```

## Solutions

### Option 1: Browser Cookie Export (Recommended)

The easiest solution is to login manually through your browser, then export your session cookies for the scraper to use.

#### Step 1: Login Manually

1. Open your browser
2. Go to https://uaro.net/cp/
3. Login with your credentials (solve the CAPTCHA)
4. You should now be logged into the control panel

#### Step 2: Export Cookies

**Using Browser DevTools:**

1. Press F12 to open DevTools
2. Go to "Application" or "Storage" tab
3. Click "Cookies" → "https://uaro.net"
4. Look for cookie(s) that start with "flux" or contain "sess"
5. Copy the cookie name and value

**Cookie Format:**
```
flux_cp_session=abc123xyz...
```

#### Step 3: Create Cookie File

Create a file `.uaro-cookies` in your project root:

```
flux_cp_session=YOUR_SESSION_COOKIE_VALUE_HERE
```

#### Step 4: Update Scraper to Use Cookies

We'll need to modify the scraper to read cookies from this file instead of logging in.

---

### Option 2: Manual Login Once Per Session

Since browser sessions can last for days/weeks, you could:

1. Login manually through browser once
2. Keep that browser tab open
3. Run scraper while logged in
4. Session will stay active for a long time

---

### Option 3: CAPTCHA Solving Service (Not Recommended)

Services like 2captcha can solve reCAPTCHA programmatically, but:
- Costs money ($1-3 per 1000 solves)
- Takes 10-30 seconds per solve
- Against most sites' ToS
- Overkill for a friends-only scraper

---

## Recommended Approach

For your use case (friends-only price tracker), **Option 1** is best:

1. Login manually once per day/week
2. Export session cookie
3. Scraper uses that cookie
4. When cookie expires (days/weeks later), repeat

This is:
- ✅ Simple and free
- ✅ Respectful of uARO's security
- ✅ No ongoing maintenance
- ✅ Works reliably

---

## Implementation Guide

Let me create a cookie-based authentication module for you.

### 1. Create Cookie Storage

Create `.uaro-cookies` file (gitignored):
```bash
echo "*.uaro-cookies" >> .gitignore
```

### 2. Cookie File Format

```env
# .uaro-cookies
# Export your session cookie from browser after logging in manually
# Format: cookie_name=cookie_value
flux_cp_session=YOUR_SESSION_COOKIE_HERE
```

### 3. Update Scraper

The scraper will:
1. Check if `.uaro-cookies` exists
2. If yes, use those cookies (skip login)
3. If no, try to login (will fail with CAPTCHA error)
4. If cookies invalid, show helpful error message

---

## Automatic Cookie Refresh

For advanced users, you could:
- Login manually once
- Save cookies with expiry time
- Scraper checks if cookies are about to expire
- Show reminder to refresh cookies

This would allow scraping to run for weeks/months before needing manual refresh.

---

## Questions?

**Q: How long do cookies last?**
A: Typically 7-30 days, depending on the site's session timeout.

**Q: Is this against uARO's ToS?**
A: You're logging in with your own account and accessing data you'd normally see. This is like using a browser automation tool. Check with uARO if concerned.

**Q: What if my IP changes?**
A: Most session cookies aren't tied to IP, so they'll still work.

**Q: Can I share cookies with friends?**
A: Technically yes, but better for each person to export their own. Session sharing can cause issues.

---

## Next Steps

Would you like me to implement the cookie-based authentication system? It would:
1. Read cookies from `.uaro-cookies` file
2. Use them for all requests
3. Fall back to login if file doesn't exist
4. Show clear error messages when cookies expire

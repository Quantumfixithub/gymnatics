# Ironhouse Fitness: Gym Website & Management System (Demo)

A clickable preview of a complete gym website and admin system, built for gyms in Nigeria and beyond.
Everything here is **sample data** for a fictional gym. Nothing is saved.

**Live demo:** `https://YOUR-USERNAME.github.io/YOUR-REPO/`
**Admin panel preview:** open the demo, click **Open the admin panel preview**, or go to `/login.html` and press **Sign in** (login is pre-filled).

![Homepage](screenshots/01-homepage.jpg)

## What the system does

**Public website**
- Hero with video, services, facilities, trainers, membership plans and prices, testimonials, FAQ, contact page
- Online **Join** form: applications go to the team for review
- Free BMI calculator, WhatsApp button, sticky Join/Call bar on phones
- Website content (text, plans, trainers, photos, sections) is edited by the owner from the admin panel, no developer needed

**Admin panel**
- Members: profiles, renewals, membership cards with QR codes, suspend/reactivate
- Registrations: review, approve, reject or request more information
- Plans & pricing, payments (cash, transfer, POS, Paystack), receipts, daily cash-up, outstanding balances
- Check-in / check-out by member ID or QR code, today's attendance and history
- Reports: membership, attendance, revenue, registrations
- Staff, staff attendance, roles & permissions, activity log, notifications
- Backups, system check, email (SMTP) reminders

| Admin dashboard | Members |
|---|---|
| ![Dashboard](screenshots/04-admin-dashboard.jpg) | ![Members](screenshots/05-admin-members.jpg) |

| Revenue report | Attendance |
|---|---|
| ![Revenue](screenshots/06-admin-revenue-report.jpg) | ![Attendance](screenshots/07-admin-attendance.jpg) |

## About this demo

This is a **static snapshot** of the real PHP/MySQL system, captured with sample data so it can be hosted free on GitHub Pages (which cannot run PHP).
That means in this demo:

- Forms (Join, Contact, admin edits) show a "demo only" message instead of saving.
- The admin panel is read-only. Some deeper pages are not included and show a notice.
- The hero video and starter photos load from Mixkit and Unsplash (free for commercial use). They need an internet connection.

In the full system everything is live and saved to the database.

## Publish this demo on GitHub Pages

1. Create a new repository on GitHub (for example `gym-demo`).
2. Upload **everything in this folder** (including the hidden `.nojekyll` file) to the repository root.
3. Go to **Settings, then Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then **Save**.
4. After about a minute your demo is live at `https://YOUR-USERNAME.github.io/gym-demo/`.

All links are relative, so it works under any repository name. Pages are marked `noindex`, so search engines will not list the demo.

## Credits

- Fonts: Inter and Barlow Condensed (SIL Open Font License, see `assets/fonts`)
- QR libraries: qrcode and jsQR (licences in `assets/js/vendor`)
- Demo video: Mixkit. Demo photos: Unsplash photographers.

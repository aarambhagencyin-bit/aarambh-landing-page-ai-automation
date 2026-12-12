# Aarambh Agency — High-Conversion Landing Page

A fast, mobile-first, conversion-focused landing page for **Aarambh Agency**, a digital marketing agency in Ahmedabad, India. Built specifically as the destination for Meta (Facebook & Instagram) ads to generate high-intent business inquiries via a **step-by-step audit form** or **direct WhatsApp chat**.

Built with **plain HTML5, CSS3, and vanilla JavaScript** (Zero frameworks, zero dependencies, strictly under 15KB JS, sub-second 4G load time).

---

## 🚀 Quick Deployment Guide

### Option 1: Netlify (Recommended — Drag & Drop in 60s)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag and drop this entire project folder (`aarambh landing page`) into your browser.
3. Your site is instantly live with free global CDN and HTTPS!
4. *(Optional)* Connect your custom domain (e.g. `aarambhagency.com`) under **Domain Management**.

### Option 2: Vercel (Static Zero-Config)
1. Install Vercel CLI: `npm i -g vercel` (or link your repository via [vercel.com](https://vercel.com)).
2. In this project folder, run:
   ```bash
   vercel --prod
   ```
3. Follow the terminal prompts. Your landing page is live in seconds.

### Option 3: GitHub Pages
1. Create a repository on GitHub (e.g. `aarambh-landing-page`).
2. Run in terminal:
   ```bash
   git init
   git add .
   git commit -m "Deploy Aarambh Agency landing page"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/aarambh-landing-page.git
   git push -u origin main
   ```
3. In GitHub repo settings: Navigate to **Settings > Pages > Branch: main > Save**.

---

## 🔑 The 9 Placeholders to Replace Before Running Ads

Before turning on your Meta Ads budget, update these 9 placeholders:

| # | Placeholder | Location | What to Replace |
|---|---|---|---|
| **1** | **WhatsApp Number** | `script.js` (line 10) & `thank-you.html` (line 28) | Set `WHATSAPP_NUMBER = "917016160667"` (country code `91` followed by 10 digits without spaces or `+`). |
| **2** | **Form Endpoint** | `script.js` (line 11) | Replace `FORM_ENDPOINT` with your Formspree endpoint, Web3Forms access key, or Google Apps Script Web App URL. |
| **3** | **Meta Pixel ID** | `script.js` (line 12) & `thank-you.html` (line 27) | Replace `YOUR_META_PIXEL_ID_HERE` with your 15–16 digit Meta Dataset / Pixel ID. |
| **4** | **Logo** | `assets/logo.png` & `index.html` (line 62) | Place your transparent PNG/SVG logo in `assets/logo.png` or edit the brand name text. |
| **5** | **Hero Media** | `assets/hero.mp4` / `assets/hero.webp` | Replace the CSS phone screen mock or place your 9:16 looping vertical video in `assets/hero.mp4`. |
| **6** | **Work Items** | `script.js` (`WORK_ITEMS` array) | Update client niches, campaign descriptions, and bold result metrics for Reels, Websites, and Social tabs. |
| **7** | **Case Study (Numbers & Screenshot)** | `index.html` (lines 200–265) & `assets/case-study.webp` | Replace client name, problem, solution, bold results metrics, client quote, and add a real Meta Ads Manager screenshot in `assets/case-study.webp`. |
| **8** | **Founder Name & Photo** | `index.html` (lines 280–310) & `assets/founder.webp` | Replace `"Hardik Dave"` with your name, and update the founder photo frame. |
| **9** | **Portfolio & Privacy Policy Links** | `script.js` (line 13) & `privacy.html` | Update `PORTFOLIO_URL` to your Instagram / Notion portfolio, and customize the address and contact details in `privacy.html`. |

---

## ⚙️ How Form Routing & Lead Scoring Works

- **Step-by-Step Flow**: The 6-step form asks: Business Type → Primary Need → Ad Budget → Decision Maker → Timeline → Contact Info.
- **Auto-Advance**: Choice questions advance automatically on tap (180ms tactile delay).
- **Automated Lead Priority**: The script automatically scores leads:
  - `lead_priority: "high"` if budget is `₹15k–30k` or `₹30k+` **AND** start timeline is `This week` or `This month`.
  - `lead_priority: "low"` otherwise.
  - This is included invisibly in the JSON payload sent to your `FORM_ENDPOINT`.
- **Meta Pixel Tracking**:
  - Automatically tracks standard `Lead` events on form submission and on WhatsApp button clicks.
  - Tracks `Lead` on `thank-you.html` only if direct arrival (deduplicated with `sessionStorage` so form submissions aren't double-counted).
- **Network Fallback**: If the visitor's internet fails or the form endpoint encounters an error, a friendly WhatsApp button appears prefilled with all their answers so you never lose an enquiry.

---

## 🎨 Design System Tokens (`style.css`)
- **Typography**:
  - **Display (Headings & Numbers)**: `Cormorant Garamond` (400, 600, 700)
  - **Functional (Body, Buttons & Inputs)**: `Montserrat` (400, 500, 600, 700, 800)
- **Color Palette**:
  - **Main Background**: `#FFFFFF` (`--bg-primary`)
  - **Alternate Section Background**: `#F5F5F5` (`--bg-secondary`)
  - **Card Background**: `#FFFFFF` (`--bg-card`)
  - **Primary Text**: `#1A1A1A` (`--text-primary`)
  - **Secondary Text**: `#555555` (`--text-secondary`)
  - **Muted Text**: `#737373` (`--text-muted`)
  - **Primary Red (CTA & Highlights)**: `#D62828` (`--primary-red`)
  - **Darker Red (Hover & Active)**: `#B91F24` (`--red-hover`)
  - **Burnt Orange Accent**: `#E86F30` (`--accent-orange`)
  - **Subtle Red Highlight**: `#FDECEC` (`--bg-subtle-red`)
  - **Borders & Dividers**: `#E5E5E5` (`--border-color`)
  - **Footer Background**: `#1A1A1A` (`--bg-footer`)

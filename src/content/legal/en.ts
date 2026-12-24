import type { LegalSet } from './index'

// The binding versions. Converted verbatim from the original page components
// (src/app/<doc>/page.tsx before 2026-11-04) — wording unchanged.

const privacy = `# Privacy Policy

Last updated: 17 December 2026 · Effective: 17 December 2026

> **The short version**
>
> - ✅ We collect only what we need to give you a personalised wellness plan.
> - ✅ We never sell your data. Ever.
> - ✅ Your health information is treated as sensitive and stored securely.
> - ✅ You can request, correct, or delete your data at any time.
> - ✅ We use a small number of trusted third-party services — listed below.

## 1. Who we are

Aunty Mel is a digital wellness platform designed to support women through perimenopause and menopause. The app is built and operated by **Velanium Holdings Ltd** (company number 17285945), a company registered in England and Wales with its registered office at 3rd Floor, 86-90 Paul St, London, United Kingdom, EC2A 4NE.

Your personal data is managed on our behalf by **THEOKELLOGROUP.COM LTD**, which acts as the data controller for Aunty Mel and is registered with the UK Information Commissioner’s Office (ICO registration reference: **ZB547251**).

**Data controller:** THEOKELLOGROUP.COM LTD\\
**Data Protection Officer:** Allan Okello\\
**Contact:** [privacy@auntymel.app](mailto:privacy@auntymel.app)

References to “we”, “us”, or “our” in this policy mean THEOKELLOGROUP.COM LTD, unless the context clearly refers to Velanium Holdings Ltd as the app operator.

## 2. What data we collect

### Account information

When you register, we collect your name and email address. If you sign in with Google, we receive your name, email address, and profile picture from Google.

### Health and wellness data

To personalise your wellness plan, we collect information you voluntarily provide, including:

- Menopause stage (e.g. perimenopause, postmenopause)
- Symptoms you experience (e.g. hot flushes, sleep problems, mood changes)
- Lifestyle information (diet, exercise level, sleep quality, stress level)
- Cultural and heritage background (used to make recommendations culturally relevant)
- Daily symptom check-ins and journal entries

**Important:** Health information is a “special category” of personal data under UK GDPR. We process it only with your explicit consent, given during sign-up. You can withdraw this consent at any time by deleting your account.

### Payment information

Payments are handled by Stripe. We never see or store your full card number. We receive a payment reference and subscription status from Stripe so we know whether your subscription is active.

### Referral program data

If you use our referral program, we collect and store your personal referral code, the link between you and anyone who signs up using it, and whether that referral has qualified for a reward. We use this only to credit free months to the correct accounts and to detect abuse of the program (e.g. duplicate or fake accounts). It is not shared with the friends you refer beyond confirming that a referral was made.

### Points, streaks and badges

If you use the rewards features, we record what earns them: for example that you completed a check-in or read an article on a given day, which items in your plan you ticked off, and the points (“petals”), badges, streaks and weekly challenges that result, plus the look of the avatar you choose. This record is linked to your account. Because it is built from your check-ins and plan activity, it can show how you use the app, so we protect it with the same care as your wellness data. Points are given for taking part, never for what you report, and we do not use them to judge your health.

### The leaderboard (optional)

The leaderboard is off unless you turn it on from your progress page. If you do, other users who have also joined can see your chosen nickname and your total points, and nothing else: not your name, email address, avatar, check-ins or any health information. Please choose a nickname that does not identify you. You can leave at any time, and you are removed from the leaderboard straight away.

### Usage data

We collect basic usage information — pages visited, features used, and error logs — to improve the app. This data is anonymised where possible.

### Communications

If you contact us by email or through the app, we keep a record of that correspondence to help us respond and improve our support.

## 3. Why we collect your data (lawful basis)

We process your data for the following purposes and on the following legal bases:

| Purpose | Lawful basis |
| --- | --- |
| Creating and managing your account | Contract |
| Personalising your wellness plan | Explicit consent (health data) |
| Processing your subscription payment | Contract |
| Running the referral program (crediting free months, preventing abuse) | Contract / Legitimate interests |
| Running the rewards features you use (points, streaks, badges, avatar) | Contract |
| Showing your nickname and points on the leaderboard (optional) | Consent |
| Sending transactional emails (magic links, receipts) | Contract |
| Sending wellness tips and updates (if opted in) | Consent |
| Improving the app and fixing bugs | Legitimate interests |
| Complying with legal obligations | Legal obligation |

## 4. Who we share your data with

We do not sell, rent, or trade your personal data. We share data only with the following trusted service providers who help us run the platform:

- **Supabase** — Database and authentication · EU (Ireland) · [Privacy policy](https://supabase.com/privacy)
- **Stripe** — Payment processing · USA (Standard Contractual Clauses) · [Privacy policy](https://stripe.com/gb/privacy)
- **Resend** — Transactional emails (magic links, receipts) · USA (Standard Contractual Clauses) · [Privacy policy](https://resend.com/legal/privacy-policy)
- **Brevo** — Email marketing (if you opted in) · EU (France) · [Privacy policy](https://www.brevo.com/legal/privacypolicy/)
- **Vercel** — App hosting and edge infrastructure · USA (Standard Contractual Clauses) · [Privacy policy](https://vercel.com/legal/privacy-policy)

We may also disclose your data if required by law, or to protect the safety and rights of our users or the public.

If you join the leaderboard, other users who have also joined can see your nickname and total points, as described under “What data we collect” above. We share nothing else about you with other users.

## 5. How long we keep your data

We keep your account and wellness data for as long as your account is active. If you delete your account, we will delete or anonymise your personal data within **30 days**, except where we are required to retain it for legal reasons (e.g. financial records, which we keep for 7 years in line with UK tax law). Your points, streaks, badges, avatar and leaderboard details are deleted with your account.

Anonymised, aggregated usage data (which cannot identify you) may be kept indefinitely to help us improve the service.

## 6. Your rights

Under UK GDPR, you have the following rights regarding your personal data:

- **Right of access:** Request a copy of the personal data we hold about you.
- **Right to rectification:** Ask us to correct inaccurate or incomplete data.
- **Right to erasure:** Ask us to delete your data (“right to be forgotten”).
- **Right to restriction:** Ask us to limit how we use your data in certain circumstances.
- **Right to data portability:** Receive your data in a structured, machine-readable format.
- **Right to object:** Object to processing based on legitimate interests or for direct marketing.
- **Right to withdraw consent:** Where processing is based on consent, withdraw it at any time without affecting prior processing.

To exercise any of these rights, email us at [privacy@auntymel.app](mailto:privacy@auntymel.app). We will respond within **30 days**. There is no charge for most requests.

If you are unhappy with how we handle your request, you have the right to lodge a complaint with the [Information Commissioner’s Office (ICO)](https://ico.org.uk), the UK’s data protection authority.

## 7. How we protect your data

We take security seriously. Measures we use include:

- All data is encrypted in transit (TLS) and at rest
- Authentication is handled by Supabase Auth — we never store passwords
- Database access is protected by row-level security policies
- We conduct regular reviews of third-party service security
- We limit employee access to personal data on a need-to-know basis

No system is 100% secure. If we become aware of a data breach that affects your rights, we will notify you and the ICO in accordance with our legal obligations.

## 8. Cookies and tracking

We use a small number of essential cookies required for the app to function — specifically, a session cookie to keep you logged in. We do not use advertising cookies or third-party tracking pixels.

You can control cookies through your browser settings, but disabling essential cookies will prevent you from staying logged in.

## 9. Children’s privacy

Aunty Mel is designed for adults. We do not knowingly collect personal data from anyone under the age of 18. If you believe a child has provided us with personal data, please contact us immediately at [privacy@auntymel.app](mailto:privacy@auntymel.app) and we will delete it promptly.

## 10. Changes to this policy

We may update this policy from time to time. If we make significant changes, we will notify you by email or with a notice in the app before the changes take effect. The “last updated” date at the top of this page always reflects the current version.

## 11. Contact us

Questions, requests, or concerns about your privacy? We’d love to hear from you:

**THEOKELLOGROUP.COM LTD**\\
Data Protection Officer: Allan Okello\\
Email: [privacy@auntymel.app](mailto:privacy@auntymel.app)
`

const terms = `# Terms of Service & Refund Policy

Last updated: 17 December 2026 · Effective: 17 December 2026

> ### 💛 Our Refund Promise
>
> We built Aunty Mel to give real value to real women going through something genuinely hard. If at any point you feel you haven’t received that value, we want to make it right — no hoops, no guilt, no small print.
>
> **30-day money-back guarantee**
>
> If you subscribe and decide within **30 days** that Aunty Mel isn’t right for you — for any reason, or no reason at all — email us and we’ll refund you in full. No questions asked. You don’t even need to explain why.
>
> **Beyond 30 days**
>
> We still want to help. If you’re outside the 30-day window but something went wrong — a technical issue, a billing error, a period where life got in the way — get in touch. We’ll look at it as a person, not a policy. We’d rather lose the revenue than have you feel you lost out.
>
> **How to claim your refund**
>
> Email [hello@auntymel.app](mailto:hello@auntymel.app) with the subject line **“Refund request”** and the email address on your account. That’s it. We’ll process it within 5 business days and you’ll see it in your account within 5–10 business days depending on your bank.
>
> **Cancellations**
>
> You can cancel your subscription at any time from your account settings. Cancelling stops your next payment — you keep access until the end of your current billing period. We don’t charge cancellation fees.

## 1. About Aunty Mel

Aunty Mel is a digital wellness platform operated by **Velanium Holdings Ltd** (company number 17285945), a company registered in England and Wales with its registered office at 3rd Floor, 86-90 Paul St, London, United Kingdom, EC2A 4NE. Our platform provides personalised wellness guidance for women navigating perimenopause and menopause, based on information you provide and content curated by our specialist team.

By creating an account or using our service, you agree to these terms. If you don’t agree, please don’t use the service — and if something feels unfair, please tell us at [hello@auntymel.app](mailto:hello@auntymel.app). We want these terms to be fair.

## 2. Not medical advice

**Aunty Mel provides general wellness information, not medical advice.**

The content, recommendations, and guidance on Aunty Mel are for informational and educational purposes only. They are not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider — your GP, a menopause specialist, or another registered clinician — for any medical concerns.

If you are experiencing a medical emergency, call 999 or go to your nearest A&E.

## 3. Your account

You must be 18 or older to use Aunty Mel. You are responsible for keeping your login credentials secure and for all activity on your account. Please let us know immediately at [hello@auntymel.app](mailto:hello@auntymel.app) if you suspect unauthorised access.

You may only create one account per person. We reserve the right to merge or remove duplicate accounts.

## 4. Subscription and payment

Aunty Mel is available on a free plan and a paid premium subscription (currently **£7.99/month**). Prices are displayed in GBP and include VAT.

Your subscription renews automatically each month until you cancel it. Payments are processed by Stripe and are subject to [Stripe’s terms](https://stripe.com/gb/legal/ssa). We may change our prices in the future — if we do, we will give you at least 30 days’ notice before any change affects your subscription.

## 5. Referral program

From your account, you can generate a personal referral link (Invite friends). The following terms apply to referral rewards:

- When a friend creates an account using your link and completes their **first successful subscription payment**, you and your friend each receive **one month free** on the Premium plan.
- Your free month is applied automatically: if you already have an active subscription, it extends your current billing period by one month, whatever point you’re currently at in your billing cycle; if you don’t yet have a subscription, it’s applied as a free trial period the next time you subscribe.
- Each person may only ever be credited as someone else’s referred friend once, for the lifetime of their account — regardless of how many referral links they click or accounts they attempt to create. You cannot refer yourself or a second account you control.
- Referral rewards **stack**: you can earn a free month for each of up to **6 qualifying referrals**, for a maximum of **6 free months** in total. You’re welcome to refer more than 6 friends, but reward stacking is capped at 6 months.
- We may withhold, delay, or reverse referral rewards where we reasonably suspect fraud, abuse, fake or duplicate accounts, or attempts to circumvent the one-referral-per-person rule. See section 4 (“one account per person”), which also applies to the referral program.
- We may change or end the referral program at any time, but changes won’t affect rewards you’ve already qualified for.

## 6. What you can and can’t do

You are welcome to:

- Use Aunty Mel for your own personal, non-commercial wellness purposes
- Share your referral link to bring friends to the platform
- Provide us with feedback so we can improve

Please don’t:

- Share your login credentials with others
- Attempt to scrape, reverse-engineer, or copy our content or wellness frameworks
- Use the platform to provide or resell wellness advice to third parties
- Post content that is harmful, abusive, or illegal
- Create multiple or fake accounts to generate referral rewards
- Use automated tools or other tricks to earn points, badges or leaderboard places
- Choose a leaderboard nickname that impersonates someone else, identifies another person, or is offensive

### Points, levels and badges

Points (“petals”), streaks, levels, badges and challenges are there to make using Aunty Mel more enjoyable. They have no cash value, cannot be exchanged or transferred, and are not a measure of your health or a form of medical advice. They are earned by taking part, not by any particular result. We may change, reset or retire them, and may remove points, badges or leaderboard entries earned through misuse. We may also remove a nickname that breaks these terms and ask you to choose another.

## 7. Our content

The wellness frameworks, articles, recommendations, and other content on Aunty Mel are owned by Velanium Holdings Ltd or our content partners. You may use them for your own personal reference but may not copy, redistribute, or publish them without our written permission.

## 8. Your content

Content you create in Aunty Mel — journal entries, check-ins, notes — belongs to you. We use it only to provide and improve your personalised experience. We do not publish or share your personal content without your consent.

## 9. Service availability

We aim for Aunty Mel to be available 24/7 but we can’t guarantee it. We may occasionally need to take the service offline for maintenance or updates. We’ll give advance notice for planned downtime wherever possible.

## 10. Limitation of liability

To the maximum extent permitted by UK law, Velanium Holdings Ltd is not liable for indirect, incidental, or consequential losses arising from your use of the platform. Our liability for direct losses is limited to the amount you paid us in the 12 months prior to the event giving rise to the claim.

Nothing in these terms excludes liability for death or personal injury caused by our negligence, or for fraud or fraudulent misrepresentation.

## 11. Governing law

These terms are governed by the laws of England and Wales. Any disputes will be subject to the exclusive jurisdiction of the courts of England and Wales.

If you’re based in another country and a local law gives you additional rights, nothing in these terms overrides those rights.

## 12. Changes to these terms

We may update these terms from time to time. For material changes, we’ll give you at least 30 days’ notice by email before they take effect. Continuing to use Aunty Mel after the effective date means you accept the updated terms.

## 13. Contact

Questions about these terms? We’re a small team and we’re happy to chat:

**Velanium Holdings Ltd**\\
Company number: 17285945\\
Registered office: 3rd Floor, 86-90 Paul St, London, United Kingdom, EC2A 4NE\\
Email: [hello@auntymel.app](mailto:hello@auntymel.app)
`

const cookies = `# Cookie Policy

Last updated: 12 May 2026

> **The short version**
>
> We use only essential cookies required to keep you logged in. We do not use advertising cookies, tracking pixels, or sell data to ad networks.

## What are cookies?

Cookies are small text files stored on your device by your browser when you visit a website. They help sites remember information about your visit — such as whether you are logged in — so you don’t have to re-enter it every time.

## Cookies we use

### Essential cookies — always active

These are required for the app to function. They cannot be disabled.

| Cookie | Purpose | Duration | Type |
| --- | --- | --- | --- |
| sb-[project]-auth-token | Keeps you logged in to Aunty Mel. Set by Supabase Auth. | Session / up to 1 week | First-party |
| __stripe_mid / __stripe_sid | Fraud prevention during payment processing. Set by Stripe. | 1 year / session | Third-party (Stripe) |

### Analytics & advertising cookies — not used

We do not use Google Analytics, Facebook Pixel, or any advertising cookies.

## Local storage

In addition to cookies, we use your browser’s local storage to save app preferences (such as your last viewed page) and to enable offline functionality as a Progressive Web App (PWA). This data stays on your device and is not transmitted to our servers.

## How to control cookies

You can control cookies through your browser settings. Note that disabling the essential session cookie will prevent you from staying logged in.

- [→ Manage cookies in Chrome](https://support.google.com/chrome/answer/95647)
- [→ Manage cookies in Safari (iOS)](https://support.apple.com/en-gb/guide/iphone/iphb01fc3c85/ios)
- [→ Manage cookies in Firefox](https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer)
- [→ Manage cookies in Edge](https://support.microsoft.com/en-us/windows/microsoft-edge-browsing-data-and-privacy)

## Changes to this policy

If we ever introduce new cookies, we will update this page and notify you in the app before doing so.

## Questions?

Email us at [privacy@auntymel.app](mailto:privacy@auntymel.app).
`

const dataDeletion = `# Delete My Data

You have the right to have your data deleted. We make this as straightforward as possible.

## What we’ll delete

- ✓ Your account and login credentials
- ✓ Your name and email address
- ✓ All health and wellness data (symptoms, check-ins, journal entries)
- ✓ Your onboarding answers and wellness plan
- ✓ Your preferences and settings
- ✓ Any communications you have sent us (except where legally required to retain)

## What we are legally required to keep

- → Financial records (invoices, payment history) — kept for 7 years as required by UK tax law
- → Records of any legal disputes or complaints — kept for the duration required by law

These records are kept in minimal form and are not used for any marketing or profiling purposes.

## How to request deletion

### Option 1 — Email us

Send an email from the address associated with your account:

[✉️ Email privacy@auntymel.app](mailto:privacy@auntymel.app?subject=Data%20deletion%20request&body=Please%20delete%20my%20account%20and%20all%20associated%20data.%20My%20email%20address%20is%3A%20%5Byour%20email%20address%5D)

Subject: **Data deletion request** · Include the email address on your account

### Option 2 — From your account (immediate)

Sign in to Aunty Mel, go to **Profile** and tap **Delete my account** at the bottom of the page. Your account and data are deleted from the app straight away, and any subscription is cancelled so you won’t be charged again. Any remaining copies, for example in backups, are gone within 30 days.

## If you email us: what happens next

1. **Within 48 hours** — We confirm receipt of your request by email
2. **Within 30 days** — Your account is deactivated and all personal data is deleted from our systems and those of our processors
3. **After deletion** — We send a confirmation email to confirm everything has been removed

Data deletion is your right under UK GDPR. You can also exercise your rights to **access**, **rectify**, or **port** your data by emailing [privacy@auntymel.app](mailto:privacy@auntymel.app). If you are unhappy with our response, you can complain to the [Information Commissioner’s Office (ICO)](https://ico.org.uk/make-a-complaint).
`

const accessibility = `# Accessibility Statement

Last updated: 12 May 2026

Aunty Mel is committed to making our app accessible to everyone, including people with disabilities. We believe that women navigating menopause deserve support regardless of how they access the web, and we work to meet the **Web Content Accessibility Guidelines (WCAG) 2.1 Level AA** standard.

## What we’re doing

- ✓ Using semantic HTML to support screen readers and assistive technologies
- ✓ Providing sufficient colour contrast across text and UI elements
- ✓ Making all interactive elements keyboard-navigable
- ✓ Using descriptive labels on form inputs and buttons
- ✓ Providing alt text for images and icons
- ✓ Avoiding content that flashes or rapidly changes (seizure risk)
- ✓ Supporting text resizing up to 200% without loss of functionality
- ✓ Testing with screen reader software on iOS (VoiceOver) and Android (TalkBack)

## Known limitations

We are a small team and Aunty Mel is in active development. Some areas may not yet meet full WCAG 2.1 AA compliance, including:

- → Some complex data visualisations (symptom charts) may not have full screen-reader equivalents — we are working on text alternatives
- → The onboarding questionnaire may not be fully optimised for switch access devices — we are reviewing this

## Feedback and contact

If you experience an accessibility barrier on Aunty Mel — or if you need information in an alternative format — please contact us. We take all accessibility feedback seriously and will respond within 5 business days.

[✉️ Email hello@auntymel.app](mailto:hello@auntymel.app?subject=Accessibility%20feedback)

## Enforcement and escalation

If you are not satisfied with our response to an accessibility complaint, you can contact the [Equality Advisory and Support Service (EASS)](https://www.equalityadvisoryservice.com), which provides free advice and support on discrimination and equality issues in the UK.
`

const en: LegalSet = { privacy, terms, cookies, dataDeletion, accessibility }
export default en

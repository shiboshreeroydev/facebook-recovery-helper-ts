# Facebook Account Recovery Helper (TypeScript)

![Facebook Account Recovery Helper poster](docs/poster.png)

A real-world TypeScript CLI that helps you recover an old Facebook account
through **official Meta routes only**. Lost your SIM? No email access? No
emergency/trusted contact? It checks what you still have — email, SIM,
a logged-in device, backup codes, or a government ID — and picks the
correct recovery route: SIM replacement, identity verification,
`facebook.com/hacked`, email/SMS code reset, or backup-code login.
It then saves a step-by-step checklist so repeated attempts don't lock
the account further.

> **Not a hacking tool.** No brute force, no OTP bypass, no password
> guessing. It never asks for your password or OTP, makes no network
> requests, and submits nothing to Facebook. Only Meta can restore an
> account after verifying you. Anyone charging money to "recover" your
> account is running a scam. Not affiliated with Meta/Facebook.

## Quick start

Requires Node.js 22.6+ / 24 (runs TypeScript directly), or double-click
`run.bat` on Windows.

```bash
node src/recover.ts              # interactive route check
node src/recover.ts --lost-sim   # Lost SIM Emergency Mode
node src/recover.ts --emergency-kit
node src/recover.ts --demo
node src/recover.ts --self-test  # 16/16 tests
```

To compile TypeScript instead: `npm install`, then `npm run build`
(output: `dist/recover.js`).

## What it does

1. Asks what you still have: email access, SIM, a logged-in device,
   backup/recovery codes, emergency/trusted contact, government ID.
2. Picks the correct official Meta route for your situation:
   - Still logged in somewhere → change password and secure it from there
   - Hacked → `facebook.com/hacked`
   - Email access → email code reset
   - SIM access → SMS code reset (builds the 3 Bangladeshi number
     formats: `+8801...`, `01...`, `8801...`)
   - Password + backup code → login without the SIM
   - Lost SIM registered to your own national ID → SIM replacement first
   - No email/SIM, ID available → `facebook.com/login/identify` →
     **"No longer have access to these?"** → new email → identity
     verification
   - ID name does not match the profile → SIM replacement or email
     provider recovery first
3. Opens the official page in your browser (only with your permission).
4. Saves a `recovery-plan.md` checklist (phone/email masked) so you don't
   repeat attempts and lock the account further.

## Lost SIM, no email, no emergency contact (v1.1)

Run `node src/recover.ts --lost-sim` — Lost SIM Emergency Mode:

- **SIM registered to your own national ID:** get a same-number SIM
  replacement from your operator's customer care with fingerprint
  verification, then use the SMS code route. Faster than identity review.
- **Password + backup/recovery code saved:** log in without the SIM.
- **SIM in someone else's name or unknown, no email/emergency/backup,
  ID name doesn't match:** the tool tells you the truth — Facebook's old
  trusted/emergency contact feature no longer exists, so friends can't
  unlock your account with codes. Remaining options: check the SIM
  registration with your operator using your ID, recover the old email
  through its provider, find an old device that is still logged in, or
  use identity verification if your ID matches. If none of these apply,
  the account may not be recoverable — only Meta can restore it.
- **Recycled number warning:** a number left inactive for a long time may
  be reissued to someone else, so SMS codes would go to a stranger. Don't
  keep sending codes; use the "No longer have access to these?" route.

After recovery, run `node src/recover.ts --emergency-kit` to build a
checklist — authenticator 2FA, printed recovery codes, updated
email/phone — so a lost SIM never locks you out again.

## Example case: no SIM, ID available

1. If another account is signed in in your browser, do not log it out.
   Open an **incognito/private window** (Ctrl+Shift+N), ideally on a
   device and network you used for the account before.
2. Go to `facebook.com/login/identify` and find the account with the old
   phone number, email, or username.
3. When offered a code, choose **"No longer have access to these?"**
   (sometimes labelled "Forgot account?" or "Recover").
4. Give a new contact email that has never been used on any Facebook
   account.
5. If Meta asks you to confirm your identity, upload your ID or record a
   video selfie **only** on facebook.com / meta.com pages.
6. Submit once and wait — repeated submissions slow the review down.
7. If the SIM was registered to your national ID, a SIM replacement from
   your operator also reopens the SMS route, which is often faster.

## Safety

- Never give your OTP, password, or ID photo to any person, page, or
  "recovery service". Upload ID only on facebook.com/meta.com.
- If you see "too many attempts", wait 24 hours before trying again.
- Don't use a VPN to keep changing location while recovering.
- As soon as you get back in: new password + two-factor authentication
  (authenticator app) + updated email and phone number.

## Poster

Regenerate the README poster with `python3 docs/make_poster.py`
(requires Pillow).

---

Built by Qodora Software Solution Service Ltd.

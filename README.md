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
> guessing. It never asks for your password or OTP and submits nothing
> to Facebook. Only Meta can restore an account after verifying you.
> Not affiliated with Meta/Facebook.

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

---

## Bangla guide

Real-world official-route helper. **Eta hack/brute-force/OTP-bypass script na** —
emon script legit vabe account ferot dite pare na, sudhu Meta identity verify
kore account ferot dite pare. Keu taka niye "recover kore dibo" bolle seta scam.

## Eta ja kore

1. Jiggasha kore tomar kache ki ache: email access / SIM / login device / NID.
2. Situation onujayi sothik official Meta route choose kore:
   - Kothao login ache → sekhan theke password change + secure
   - Hacked → `facebook.com/hacked`
   - Email access → email code
   - SIM access → SMS code (BD number-er 3 format sajiye dey)
   - Email/SIM nai, NID ache → `facebook.com/login/identify` →
     **"No longer have access to these?"** → notun email → identity verification
   - ID naam mile na → SIM replacement / email provider recovery age
3. Official page browser-e khulte pare (tomar permission niye).
4. `recovery-plan.md` checklist save kore — jate bar bar try kore account
   aro lock na hoy.

Password/OTP chaay na, kono network request pathay na, Facebook-e kichu
submit kore na.

## Chalano (Windows)

Node.js 22.6+ / 24 lagbe (nodejs.org theke LTS). Tarpor:

- `run.bat` double-click, **ba**
- Terminal-e: `node src/recover.ts`

Demo dekhte: `node src/recover.ts --demo`
Test: `node src/recover.ts --self-test`

## SIM hariye gele, email/emergency na thakle (v1.1)

`node src/recover.ts --lost-sim` — Lost SIM Emergency Mode:

- **SIM nijer NID-te registered thakle:** operator customer care theke
  fingerprint diye ek-i number-er SIM replacement age — tarpor SMS code
  route. Identity review-r cheye fast.
- **Password + backup/recovery code thakle:** SIM charai login.
- **SIM onner naam-e / jana nai, email/emergency/backup kichui nai,
  ID naam-o mile na:** script sotti kotha bole dey — Facebook-er purono
  trusted/emergency contact feature ekhon ar nai, bondhu diye code ene
  account khola jay na. Baki option: operator-e NID diye registration
  check, purono email ferot, purono device-e login khonja, ID mille
  identity verification. Kichui na mille account ferot nao paoya jete pare.
- **Recycled number sabdhan:** number onek din bondho thakle operator
  onno kauke diye dite pare — tokhon SMS code onno manusher kache jabe.
  Code bar bar pathio na, "No longer have access to these?" route nao.

Account ferot paoyar por `node src/recover.ts --emergency-kit` chaliye
checklist banao: authenticator 2FA, recovery code print, email/phone
update — jate SIM abar hariye geleo lock na hao.

TypeScript compile korte chaile: `npm install` tarpor `npm run build`
(output `dist/recover.js`).

## Tomar case (SIM nai, NID ache)

1. Chrome-er normal window-e je account login ache seta **logout koro na**.
   **Incognito window** (Ctrl+Shift+N) kholo — porichito device/network thekei.
2. `facebook.com/login/identify` → purono number/username diye account khujo.
3. Code-er option ele **"No longer have access to these?"** choose koro.
4. New contact: emon email dao jeta kokhono Facebook-e use hoy ni.
5. Meta chaile sudhu facebook.com/meta.com page-e NID upload / video selfie.
6. Submit kore wait koro, bar bar submit koro na.
7. SIM tomar NID diye registered thakle operator customer care theke SIM
   replacement nile SMS route-o khule jabe — onek somoy eta fast.

## Safety

- OTP/password/NID-r chobi kono manush ba "recovery service" ke dio na.
- "Too many attempts" ele 24 ghonta wait koro.
- Account ferot pele sathe sathe: new password + 2FA + email/phone update.

/**
 * Facebook Old Account Recovery Helper (TypeScript)
 * ---------------------------------------------------
 * Real-world, official-route helper. It does NOT hack, brute-force,
 * guess passwords, bypass OTP/2FA, or submit anything to Facebook.
 * No script can do that legitimately — only Meta can restore an account
 * after it verifies you.
 *
 * What this script really does:
 *  1. Asks what you still have (email / SIM / logged-in device / ID).
 *  2. Picks the correct official Meta recovery route for your situation.
 *  3. Builds the exact identifier formats to try (e.g. BD phone variants).
 *  4. Opens the official facebook.com page in your browser (your choice).
 *  5. Saves a local checklist (recovery-plan.md) so you don't repeat
 *     attempts and lock the account further.
 *
 * It never asks for your password or OTP, and makes no network requests.
 * Run:  node src/recover.ts            (Node 22.6+ / 24 runs .ts directly)
 *       node src/recover.ts --lost-sim (SIM hariye geche, email/emergency nai)
 *       node src/recover.ts --emergency-kit
 *       node src/recover.ts --demo     (sample run, fake data)
 *       node src/recover.ts --self-test
 */

import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { platform } from "node:os";

// ---------------------------------------------------------------- types

type RouteId =
  | "logged-in"
  | "email-access"
  | "phone-access"
  | "hacked"
  | "identity-verification"
  | "sim-replacement"
  | "backup-codes"
  | "lost-sim-no-access"
  | "sim-or-email-provider";

interface CaseInfo {
  profileName: string;
  username: string; // facebook.com/<username> if known, else ""
  oldEmail: string;
  oldPhone: string;
  hasEmailAccess: boolean;
  hasPhoneAccess: boolean;
  loggedInSomewhere: boolean;
  hacked: boolean;
  hasId: boolean; // NID / passport / driving licence
  idNameMatchesProfile: boolean;
  hasNewEmail: boolean; // an email never used on any Facebook account
  simLost: boolean;
  simRegisteredToMe: "ha" | "na" | "jani-na"; // SIM on own NID?
  knowsPassword: boolean;
  hasBackupCodes: boolean; // 2FA recovery codes saved earlier
  hasEmergencyContact: boolean; // old trusted/emergency contact setup
}

interface Route {
  id: RouteId;
  titleBn: string;
  url: string;
  stepsBn: string[];
}

// Official Meta pages only. Never add third-party "recovery" sites here.
const OFFICIAL = {
  identify: "https://www.facebook.com/login/identify",
  hacked: "https://www.facebook.com/hacked",
  help: "https://www.facebook.com/help",
} as const;

// ------------------------------------------------------- phone formats

/** Normalise a Bangladeshi number to +8801XXXXXXXXX, or return null. */
export function normalizeBdPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const m = digits.match(/^(?:\+?880|0)?(1[3-9]\d{8})$/);
  return m ? `+880${m[1]}` : null;
}

/** The formats Facebook's Find-your-account box accepts. Try in order. */
export function phoneVariants(raw: string): string[] {
  const intl = normalizeBdPhone(raw);
  if (!intl) return raw.trim() ? [raw.trim()] : [];
  const local = "0" + intl.slice(4); // 01XXXXXXXXX
  return [intl, local, intl.slice(1)]; // +8801..., 01..., 8801...
}

export function mask(value: string): string {
  if (!value) return "(deya hoy ni)";
  if (value.includes("@")) {
    const [name, domain] = value.split("@");
    return `${name.slice(0, 2)}***@${domain}`;
  }
  const d = value.replace(/\D/g, "");
  if (d.length <= 4) return "***";
  const prefix = value.startsWith("+880") ? "+880" : d.startsWith("880") ? "880" : d.startsWith("0") ? "0" : "";
  return `${prefix}***${d.slice(-4)}`;
}

// ------------------------------------------------------- route engine

export function chooseRoute(c: CaseInfo): Route {
  if (c.loggedInSomewhere) {
    return {
      id: "logged-in",
      titleBn: "Kothao login ache — sekhan thekei secure koro (sobcheye fast)",
      url: OFFICIAL.help,
      stepsBn: [
        "Je phone/browser-e account login ache, sekhane Facebook kholo. Logout koro na.",
        "Settings > Accounts Centre > Password and security > Change password.",
        "Personal details-e nijer ekhonkar email + phone add kore verify koro.",
        "Two-factor authentication on koro (authenticator app best).",
        "Where you're logged in theke ochena device logout koro.",
      ],
    };
  }
  if (c.hacked) {
    return {
      id: "hacked",
      titleBn: "Hacked account route — facebook.com/hacked",
      url: OFFICIAL.hacked,
      stepsBn: [
        "Age je device/browser diye ei account-e login korte, seta diyei kholo — Meta porichito device beshi trust kore.",
        "facebook.com/hacked khule step gulo follow koro.",
        "Email change hoye thakle purono inbox-e Facebook-er mail khujo — sekhane change ultanor (reverse) link thake.",
        "Password reset hole sathe sathe email/phone update + 2FA on koro.",
      ],
    };
  }
  if (c.hasEmailAccess && c.oldEmail) {
    return {
      id: "email-access",
      titleBn: "Email access ache — email code diye reset",
      url: OFFICIAL.identify,
      stepsBn: [
        "Incognito/private window-e facebook.com/login/identify kholo (onno account login thakle seta logout koro na).",
        `Email dao: ${mask(c.oldEmail)} — account pele 'Send code via email' choose koro.`,
        "Code sudhu facebook.com page-ei bosao. Kauke code dio na, ami/script keo na.",
        "New password set kore 2FA on koro, phone number update koro.",
      ],
    };
  }
  if (c.hasPhoneAccess && c.oldPhone) {
    return {
      id: "phone-access",
      titleBn: "SIM access ache — SMS code diye reset",
      url: OFFICIAL.identify,
      stepsBn: [
        "Incognito/private window-e facebook.com/login/identify kholo.",
        `Number ei format gulo ekta ekta kore try koro: ${phoneVariants(c.oldPhone).join("  |  ")}`,
        "Account pele SMS code nao. Code na ele bar bar try koro na — koyek ghonta wait koro, nahole lock barbe.",
        "New password set kore email add + 2FA on koro.",
      ],
    };
  }
  if (c.knowsPassword && c.hasBackupCodes) {
    return {
      id: "backup-codes",
      titleBn: "Password + backup/recovery code ache — SIM charai login",
      url: OFFICIAL.help,
      stepsBn: [
        "Normal login-e password dao. 2FA code chaile 'Try another way' / recovery code option choose koro.",
        "Save kora backup code gulo theke ekta bosao — prottek code ekbar-i kaj kore.",
        "Login hole sathe sathe notun phone/email add koro, 2FA authenticator app-e nao, notun recovery code generate kore print/password manager-e rakho.",
        "Backup code kauke dio na, chobi tule Messenger-e pathio na.",
      ],
    };
  }
  if (c.simLost && c.simRegisteredToMe === "ha") {
    return {
      id: "sim-replacement",
      titleBn: "SIM hariye geche, kintu nijer NID-te registered — SIM replacement age",
      url: OFFICIAL.identify,
      stepsBn: [
        "Email/emergency contact na thakleo ei route khola: operator-er (GP/Banglalink/Robi/Teletalk) customer care-e NID niye jao, fingerprint diye ek-i number-er SIM replacement nao. Fee ar active hote kotokhon lagbe sekhanei jene nao.",
        "SIM active hole age nijer onno number theke SMS ashe kina test koro.",
        "Tarpor incognito window-e facebook.com/login/identify theke number diye account khuje SMS code-e password reset koro.",
        "Code na ele bar bar try koro na — notun SIM-e SMS aste deri hote pare, koyek ghonta wait kore abar ekbar try koro. Tao na ele operator-ke bolo.",
        "SIM replacement na hole tokhon identity verification route (NID upload) try koro — duto ek-i dine bar bar submit koro na.",
        "Account ferot pele: new password, email add, authenticator 2FA, recovery code save — emergency kit baniye rakho (--emergency-kit).",
      ],
    };
  }
  if (
    c.simLost &&
    !c.hasEmailAccess &&
    !c.hasEmergencyContact &&
    !c.hasBackupCodes &&
    !(c.hasId && c.idNameMatchesProfile)
  ) {
    return {
      id: "lost-sim-no-access",
      titleBn: "SIM nai, email/emergency/backup kichui nai — baki real option gulo",
      url: OFFICIAL.identify,
      stepsBn: [
        "Sotti kotha: Facebook-er purono trusted/emergency contact feature ekhon ar nai — bondhu diye code ene account khola jay na. Keu taka niye eta kore dibe bolle scam.",
        "Age operator customer care-e nijer NID diye check koro number-ta tomar naam-e registered kina. Thakle SIM replacement-ei sobcheye fast recovery hobe.",
        "Number onner naam-e thakle ba jana na thakle, sei manush chara SIM replacement legal vabe hobe na — duplicate/chorai SIM kinte jeyo na.",
        "Purono email ferot paoya jay kina dekho (Gmail/Yahoo account recovery), ba purono phone/browser-e kothao login ache kina khujo.",
        "Profile-er naam ar jonmo tarikh NID-r sathe mille identity verification route try kora jabe: facebook.com/login/identify > 'No longer have access to these?' > notun email > ID/video selfie.",
        "Er kichui na mille account ferot paoya nao jete pare — Meta chara keu dite parbe na. Tokhon notun account khule seta prothom din thekei secure koro (--emergency-kit diye checklist banao).",
        "Sabdhan: number onek din bondho thakle operator seta onno kauke diye dite pare (recycled number). Tokhon SMS code onno manusher kache jabe — tai code bar bar pathio na, 'No longer have access to these?' route use koro.",
      ],
    };
  }
  if (c.hasId && c.idNameMatchesProfile) {
    return {
      id: "identity-verification",
      titleBn: "Email/SIM nai, ID ache — identity verification route",
      url: OFFICIAL.identify,
      stepsBn: [
        "Porichito device + nijer bashar Wi-Fi/network theke incognito window-e facebook.com/login/identify kholo.",
        "Purono phone/email/username diye account khujo (username na janle bondhur account theke profile URL dekhe nao).",
        "Code pathanor option ele 'No longer have access to these?' choose koro (kokhono 'Forgot account?' / 'Recover' lekha thake).",
        c.hasNewEmail
          ? "New contact hishebe emon email dao jeta age kokhono kono Facebook account-e use hoy ni."
          : "Age ekta notun email kholo jeta kokhono Facebook-e use hoy ni — recovery-r new contact hishebe setai lagbe.",
        "Meta identity confirm korte chaile sudhu facebook.com / meta.com page-ei NID/passport upload koro ba video selfie dao. Onno kono site/manush ke ID dio na.",
        "Submit kore wait koro. Ekbar submit hole bar bar notun kore submit koro na — review slow hoye jay.",
        "SIM jodi tomar NID diye registered hoye thake, operator-er customer care theke SIM replacement neya aro fast hote pare — tahole SMS route khule jabe.",
      ],
    };
  }
  return {
    id: "sim-or-email-provider",
    titleBn: "Age SIM ba email ferot nao — tarpor Facebook reset",
    url: OFFICIAL.identify,
    stepsBn: [
      "ID-er naam profile-er naam-er sathe na mille identity verification pass kora kothin.",
      "SIM tomar NID diye registered thakle operator (GP/Banglalink/Robi/Teletalk) customer care theke NID diye SIM replacement nao — tarpor SMS code route kaj korbe.",
      "Email provider (Gmail/Yahoo) account recovery diye purono inbox ferot pele email code route kaj korbe.",
      "Erpor incognito window-e facebook.com/login/identify theke reset koro.",
      "Kono manush/site ke taka diye 'account recover' korte dio na — era OTP/ID niye account churi kore.",
    ],
  };
}

const DO_NOT_BN: string[] = [
  "Bar bar vul password/code try koro na — account aro lock hobe. 'Too many attempts' ele 24 ghonta wait koro.",
  "Chrome-e onno je account login ache (Page manage hoy jeta diye) seta logout koro na — incognito/private window use koro.",
  "OTP, password, NID-r chobi kono manush, page ba 'recovery service' ke dio na. ID upload sudhu facebook.com/meta.com-e.",
  "VPN diye bar bar location change kore try koro na — Meta suspicious mone kore.",
  "Ekta route-e submit kore thakle result na asha porjonto abar submit koro na.",
];

// ------------------------------------------------------------- output

export function buildPlan(c: CaseInfo, route: Route): string {
  const variants = c.oldPhone ? phoneVariants(c.oldPhone) : [];
  // Saved plan is masked; full formats are only shown in your terminal.
  const redact = (s: string): string =>
    variants.reduce((acc, v) => acc.split(v).join(mask(v)), s);
  return [
    `# Facebook Account Recovery Plan`,
    ``,
    `Date: ${new Date().toLocaleDateString("en-CA")}`,
    `Profile name: ${c.profileName || "(deya hoy ni)"}`,
    `Username: ${c.username || "(jana nai)"}`,
    `Old email: ${mask(c.oldEmail)}  | access: ${c.hasEmailAccess ? "ache" : "nai"}`,
    `Old phone: ${mask(c.oldPhone)}  | SIM access: ${c.hasPhoneAccess ? "ache" : "nai"}`,
    `Kothao login: ${c.loggedInSomewhere ? "ache" : "nai"}  | Hacked: ${c.hacked ? "ha" : "na"}`,
    `ID ache: ${c.hasId ? "ha" : "na"}  | ID naam = profile naam: ${c.idNameMatchesProfile ? "ha" : "na"}`,
    `SIM hariye geche: ${c.simLost ? "ha" : "na"}  | SIM nijer NID-te: ${c.simRegisteredToMe}`,
    `Emergency/trusted contact: ${c.hasEmergencyContact ? "ache" : "nai"}  | Backup code: ${c.hasBackupCodes ? "ache" : "nai"}  | Password mone ache: ${c.knowsPassword ? "ha" : "na"}`,
    ``,
    `## Tomar route: ${route.titleBn}`,
    `Official page: ${route.url}`,
    ``,
    ...route.stepsBn.map((s, i) => `${i + 1}. ${redact(s)}`),
    ...(variants.length
      ? ["", `Phone format gulo (ekta ekta kore): ${variants.map(mask).join("  |  ")}`]
      : []),
    ``,
    `## Ja korba na`,
    ...DO_NOT_BN.map((s) => `- ${s}`),
    ``,
    `Note: Ei file-e password/OTP nai. Tobuo file ta kauke pathio na.`,
    `Account ferot pele: new password + 2FA + email/phone update — 3 tai sathe sathe.`,
  ].join("\n");
}

/** Checklist to fill AFTER recovery, so a lost SIM never locks you out again. */
export function buildEmergencyKit(): string {
  return [
    `# Facebook Emergency Recovery Kit`,
    ``,
    `Date: ${new Date().toLocaleDateString("en-CA")}`,
    ``,
    `Account ferot paoyar sathe sathe egulo koro — SIM abar hariye geleo`,
    `jeno email/backup code diye dhukte paro:`,
    ``,
    `- [ ] New strong password (password manager-e save, ekhane likho na)`,
    `- [ ] Ekhnkar email add + verify (Accounts Centre > Personal details)`,
    `- [ ] Ekhnkar phone number add + verify, purono hariye jaoa number remove`,
    `- [ ] Two-factor authentication: authenticator app diye on (SMS-er cheye safe)`,
    `- [ ] Recovery/backup code generate kore print ba password manager-e rakho`,
    `- [ ] Login alert on koro, ochena device sob logout koro`,
    `- [ ] Profile-er naam + jonmo tarikh NID-r sathe miliye rakho`,
    `- [ ] SIM nijer NID diye registered kina operator theke confirm koro`,
    `- [ ] Biswasto ekjon manushke offline janiye rakho recovery email konta`,
    `      (Facebook-er trusted/emergency contact feature ekhon ar nai)`,
    ``,
    `Nijer tothyo (nije haate likhe safe jaygay rakho, kauke pathio na):`,
    `Profile URL: ____________________`,
    `Recovery email: ____________________`,
    `Phone (masked): ____________________`,
    `Backup code kothay rakha: ____________________`,
    ``,
    `Password/OTP/backup code ei file-e likho na.`,
  ].join("\n");
}

function openInBrowser(url: string): void {
  // url only ever comes from the OFFICIAL allowlist above.
  const p = platform();
  if (p === "win32") spawn("cmd", ["/c", "start", "", url], { detached: true });
  else if (p === "darwin") spawn("open", [url], { detached: true });
  else spawn("xdg-open", [url], { detached: true });
}

// ------------------------------------------------------------- prompts

type Ask = (q: string) => Promise<string>;

async function askYesNo(ask: Ask, q: string): Promise<boolean> {
  const a = (await ask(`${q} (ha/na): `)).trim().toLowerCase();
  return a === "ha" || a === "yes" || a === "y" || a === "h";
}

async function askSimRegistered(
  ask: Ask,
): Promise<"ha" | "na" | "jani-na"> {
  const a = (await ask("SIM ki tomar nijer NID diye registered? (ha/na/jani-na): "))
    .trim()
    .toLowerCase();
  if (a === "ha" || a === "yes" || a === "y") return "ha";
  if (a === "na" || a === "no" || a === "n") return "na";
  return "jani-na";
}

async function interactive(opts: { lostSim?: boolean } = {}): Promise<void> {
  const rl = createInterface({ input, terminal: false });
  const lines = rl[Symbol.asyncIterator]();
  // Line-queue ask: works in a real terminal and with piped input alike.
  const ask: Ask = async (q) => {
    output.write(q);
    const next = await lines.next();
    return next.done ? "" : next.value;
  };
  console.log("\n=== Facebook Old Account Recovery Helper ===");
  console.log("Password/OTP ekhane chaibo na — kauke dio na.\n");
  if (opts.lostSim) {
    console.log("LOST SIM EMERGENCY MODE: SIM hariye geche dhore niye route sajacchi.");
    console.log("Email/emergency contact na thakleo SIM replacement ba identity");
    console.log("verification diye ferot paoya jete pare — niche uttor dao.\n");
  }
  const c: CaseInfo = {
    profileName: (await ask("Profile-er naam: ")).trim(),
    username: (await ask("Username (facebook.com/___) jana thakle: ")).trim(),
    oldEmail: (await ask("Purono email (jana thakle): ")).trim(),
    oldPhone: (await ask("Purono phone number (jana thakle): ")).trim(),
    hasEmailAccess: await askYesNo(ask, "Oi email-e ekhon login korte paro?"),
    hasPhoneAccess: opts.lostSim
      ? false
      : await askYesNo(ask, "Oi SIM ekhon tomar kache ache / code ashe?"),
    simLost: opts.lostSim
      ? true
      : await askYesNo(ask, "SIM-ta ki hariye geche / bondho hoye geche?"),
    simRegisteredToMe: await askSimRegistered(ask),
    knowsPassword: await askYesNo(ask, "Account-er password mone ache?"),
    hasBackupCodes: await askYesNo(ask, "Age save kora backup/recovery code ache?"),
    hasEmergencyContact: await askYesNo(
      ask,
      "Emergency/trusted contact age theke set kora chilo?",
    ),
    loggedInSomewhere: await askYesNo(ask, "Kono phone/browser-e account-ta ekhono login ache?"),
    hacked: await askYesNo(ask, "Account hack hoyeche bole mone hoy?"),
    hasId: await askYesNo(ask, "NID/passport ache?"),
    idNameMatchesProfile: await askYesNo(ask, "ID-r naam ar profile-er naam ek?"),
    hasNewEmail: await askYesNo(ask, "Facebook-e kokhono use hoy ni emon notun email ache?"),
  };

  const route = chooseRoute(c);
  const plan = buildPlan(c, route);
  writeFileSync("recovery-plan.md", plan, "utf8");
  console.log(`\n--- Tomar route ---\n${route.titleBn}\nOfficial page: ${route.url}\n`);
  route.stepsBn.forEach((s, i) => console.log(`${i + 1}. ${s}`));
  console.log("\n--- Ja korba na ---");
  DO_NOT_BN.forEach((s) => console.log(`- ${s}`));
  console.log("\nChecklist save hoyeche: recovery-plan.md");

  const open = await askYesNo(ask, `\nEkhon official page khulbo? (${route.url})`);
  if (open) {
    console.log("Browser-e khulchi. Mone rekho: incognito/private window-e kaj koro, onno login account logout koro na.");
    openInBrowser(route.url);
  }
  rl.close();
}

// ------------------------------------------------------------- modes

function demo(): void {
  const sample: CaseInfo = {
    profileName: "Demo User",
    username: "",
    oldEmail: "",
    oldPhone: "01XXXXXXXXX".replace(/X/g, "7"),
    hasEmailAccess: false,
    hasPhoneAccess: false,
    loggedInSomewhere: false,
    hacked: false,
    hasId: true,
    idNameMatchesProfile: true,
    hasNewEmail: false,
    simLost: true,
    simRegisteredToMe: "jani-na",
    knowsPassword: false,
    hasBackupCodes: false,
    hasEmergencyContact: false,
  };
  const route = chooseRoute(sample);
  const plan = buildPlan(sample, route);
  writeFileSync("recovery-plan-demo.md", plan, "utf8");
  console.log(plan);
  console.log("\n[demo] Save hoyeche: recovery-plan-demo.md");
}

function selfTest(): void {
  const assert = (cond: boolean, msg: string) => {
    if (!cond) throw new Error(`FAIL: ${msg}`);
    console.log(`ok - ${msg}`);
  };
  assert(normalizeBdPhone("01712345678") === "+8801712345678", "local -> +880");
  assert(normalizeBdPhone("+880 1712-345678") === "+8801712345678", "spaced +880");
  assert(normalizeBdPhone("12345") === null, "invalid number rejected");
  assert(phoneVariants("01712345678").length === 3, "3 phone variants");

  const base: CaseInfo = {
    profileName: "T", username: "", oldEmail: "a@b.com", oldPhone: "01712345678",
    hasEmailAccess: false, hasPhoneAccess: false, loggedInSomewhere: false,
    hacked: false, hasId: false, idNameMatchesProfile: false, hasNewEmail: false,
    simLost: false, simRegisteredToMe: "jani-na", knowsPassword: false,
    hasBackupCodes: false, hasEmergencyContact: false,
  };
  assert(chooseRoute({ ...base, loggedInSomewhere: true }).id === "logged-in", "route: logged-in first");
  assert(chooseRoute({ ...base, hacked: true }).id === "hacked", "route: hacked");
  assert(chooseRoute({ ...base, hasEmailAccess: true }).id === "email-access", "route: email");
  assert(chooseRoute({ ...base, hasPhoneAccess: true }).id === "phone-access", "route: phone");
  assert(
    chooseRoute({ ...base, hasId: true, idNameMatchesProfile: true }).id === "identity-verification",
    "route: no SIM/email + ID -> identity verification",
  );
  assert(
    chooseRoute({ ...base, simLost: true, simRegisteredToMe: "ha", hasId: true, idNameMatchesProfile: true }).id === "sim-replacement",
    "route: lost SIM on own NID -> SIM replacement before identity",
  );
  assert(
    chooseRoute({ ...base, simLost: true, simRegisteredToMe: "na" }).id === "lost-sim-no-access",
    "route: lost SIM, no email/emergency/backup/ID match -> lost-sim-no-access",
  );
  assert(
    chooseRoute({ ...base, simLost: true, hasId: true, idNameMatchesProfile: true }).id === "identity-verification",
    "route: lost SIM, no emergency, ID matches -> identity verification",
  );
  assert(
    chooseRoute({ ...base, simLost: true, knowsPassword: true, hasBackupCodes: true }).id === "backup-codes",
    "route: password + backup code -> backup-codes",
  );
  assert(buildEmergencyKit().includes("Recovery/backup code"), "emergency kit has backup-code step");
  assert(chooseRoute(base).id === "sim-or-email-provider", "route: fallback SIM/email provider");
  assert(!buildPlan(base, chooseRoute(base)).includes("01712345678"), "plan masks phone");
  console.log("\nAll self-tests passed.");
}

const arg = process.argv[2];
if (arg === "--self-test") selfTest();
else if (arg === "--demo") demo();
else if (arg === "--emergency-kit") {
  const kit = buildEmergencyKit();
  writeFileSync("emergency-kit.md", kit, "utf8");
  console.log(kit);
  console.log("\nSave hoyeche: emergency-kit.md");
} else if (arg === "--help" || arg === "-h") {
  console.log("Usage: node src/recover.ts [--lost-sim|--emergency-kit|--demo|--self-test]");
  console.log("Interactive mode picks your official Meta recovery route and saves recovery-plan.md");
  console.log("--lost-sim: SIM hariye geche, email/emergency nai — sei case-er route");
} else {
  interactive({ lostSim: arg === "--lost-sim" }).catch((err: unknown) => {
    console.error("Error:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}

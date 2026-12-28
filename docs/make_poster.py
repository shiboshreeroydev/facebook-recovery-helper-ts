#!/usr/bin/env python3
"""Generate docs/poster.png (1280x720) for the GitHub README."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "poster.png"
LOGO = Path.home() / "workspace/your_files/qodora-email-branding/qodora-logo-signature.png"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"

W, H = 1280, 720
NAVY, NAVY2 = (5, 18, 43), (10, 48, 105)
CYAN, BLUE, WHITE = (56, 209, 255), (64, 140, 255), (255, 255, 255)
MUTED, GREEN = (176, 199, 232), (52, 224, 160)


def font(path, size):
    return ImageFont.truetype(path, size)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


img = Image.new("RGB", (W, H), NAVY)
px = img.load()
for y in range(H):
    for x in range(0, W, 4):
        c = lerp(NAVY, NAVY2, (x / W * 0.6 + y / H * 0.4))
        for dx in range(4):
            if x + dx < W:
                px[x + dx, y] = c

glow = Image.new("RGB", (W, H), (0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([880, -260, 1420, 280], fill=(0, 70, 130))
gd.ellipse([-220, 430, 320, 900], fill=(0, 45, 95))
img = Image.blend(img, Image.blend(img, glow.filter(ImageFilter.GaussianBlur(90)), 0.55), 0.8)
d = ImageDraw.Draw(img, "RGBA")

# dotted grid, right side
for gx in range(760, 1240, 34):
    for gy in range(40, 680, 34):
        d.ellipse([gx, gy, gx + 3, gy + 3], fill=(120, 180, 255, 42))

# logo card (top-left)
d.rounded_rectangle([56, 40, 268, 122], 16, fill=(255, 255, 255, 255))
if LOGO.exists():
    logo = Image.open(LOGO).convert("RGBA")
    logo.thumbnail((196, 70))
    img.paste(logo, (56 + (212 - logo.width) // 2, 40 + (82 - logo.height) // 2), logo)
    d = ImageDraw.Draw(img, "RGBA")

# version badge (top-right)
d.rounded_rectangle([1010, 52, 1224, 96], 22, outline=CYAN, width=2)
d.text((1117, 74), "TYPESCRIPT  v1.1.0", font=font(MONO, 19), fill=CYAN, anchor="mm")

# title block
d.text((60, 168), "FACEBOOK ACCOUNT", font=font(BOLD, 57), fill=WHITE)
d.text((60, 232), "RECOVERY HELPER", font=font(BOLD, 57), fill=CYAN)
d.rounded_rectangle([62, 312, 212, 320], 4, fill=GREEN)
d.text((60, 342), "Lost SIM? No email? No emergency contact?", font=font(BOLD, 27), fill=WHITE)
d.text((60, 384), "Find the right official Meta recovery route —", font=font(REG, 24), fill=MUTED)
d.text((60, 418), "step by step, without locking your account further.", font=font(REG, 24), fill=MUTED)

# feature chips
chips = ["Lost SIM Mode", "SIM Replacement", "Identity Verification", "Emergency Kit"]
x, y = 60, 478
for chip in chips:
    tw = d.textlength(chip, font=font(BOLD, 20))
    if x + tw + 36 > 720:
        x, y = 60, y + 56
    d.rounded_rectangle([x, y, x + tw + 36, y + 44], 22, fill=(18, 64, 128, 220), outline=(80, 160, 255, 160))
    d.text((x + 18, y + 22), chip, font=font(BOLD, 20), fill=WHITE, anchor="lm")
    x += tw + 50

# right route card
d.rounded_rectangle([772, 150, 1224, 566], 26, fill=(8, 30, 68, 235), outline=(80, 160, 255, 190), width=2)
# shield
cx, cy = 998, 252
shield = [(cx, cy - 74), (cx + 58, cy - 52), (cx + 58, cy + 8), (cx, cy + 76),
          (cx - 58, cy + 8), (cx - 58, cy - 52)]
d.polygon(shield, fill=(16, 92, 180, 255), outline=CYAN)
d.ellipse([cx - 17, cy - 34, cx + 17, cy], fill=WHITE)
d.polygon([(cx - 9, cy - 6), (cx + 9, cy - 6), (cx + 14, cy + 34), (cx - 14, cy + 34)], fill=WHITE)
d.text((cx, 362), "OFFICIAL ROUTE CHECK", font=font(MONO, 20), fill=CYAN, anchor="mm")
steps = ["1  Check what you still have", "2  Pick the official route",
         "3  Verify identity with Meta", "4  Secure it: password + 2FA"]
for i, s in enumerate(steps):
    d.text((824, 402 + i * 40), s, font=font(BOLD, 22), fill=WHITE)

# safety strip + footer
d.rounded_rectangle([56, 606, 1224, 656], 14, fill=(6, 60, 52, 235), outline=(52, 224, 160, 170))
d.text((640, 631), "Official Meta routes only  •  No hacking  •  No OTP bypass  •  Password never asked",
       font=font(BOLD, 21), fill=(190, 255, 228), anchor="mm")
d.text((60, 684), "Qodora Software Solution Service Ltd.", font=font(BOLD, 19), fill=MUTED)
d.text((1224, 684), "github.com/shiboshreeroydev/facebook-recovery-helper-ts",
       font=font(MONO, 18), fill=MUTED, anchor="rm")

img.save(OUT, optimize=True)
print(f"saved {OUT} {img.size}")

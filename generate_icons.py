import os
from PIL import Image, ImageDraw

MASTER_ARTWORK_PATH = (
    r"C:\Users\Dhruv\.gemini\antigravity\brain\2fa2b04c-66ac-43da-8525-9c0f0903b544"
    r"\livsync_app_icon_v2_1796795122121.jpg"
)


def create_fallback_square_icon(size=1024):
    """Fallback cobalt-to-sky gradient square if artwork file is absent."""
    img = Image.new("RGBA", (size, size))
    c1 = (29, 86, 252)   # #1D56FC
    c2 = (18, 181, 245)  # #12B5F5
    pixels = img.load()
    for y in range(size):
        ty = 1.0 - (y / (size - 1))
        for x in range(size):
            tx = x / (size - 1)
            t = max(0.0, min(1.0, (tx + ty) * 0.5))
            pixels[x, y] = (
                int(c1[0] * (1 - t) + c2[0] * t),
                int(c1[1] * (1 - t) + c2[1] * t),
                int(c1[2] * (1 - t) + c2[2] * t),
                255,
            )
    return img


def load_master_square(size=1024):
    """Load studio-grade LivSync artwork at high resolution."""
    if os.path.exists(MASTER_ARTWORK_PATH):
        art = Image.open(MASTER_ARTWORK_PATH).convert("RGBA")
        if art.size != (size, size):
            art = art.resize((size, size), Image.Resampling.LANCZOS)
        return art
    return create_fallback_square_icon(size)


def apply_squircle_mask(square_img, corner_ratio=0.24):
    """Apply smooth rounded-square mask matching iOS/Android icon silhouette."""
    size = square_img.size[0]
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    radius = int(size * corner_ratio)
    draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(square_img, (0, 0), mask)
    return out


def create_round_icon(square_img):
    """Circle masked version of master icon."""
    size = square_img.size[0]
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse([0, 0, size - 1, size - 1], fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(square_img, (0, 0), mask)
    return out


def extract_white_foreground(square_img, size=432):
    """Extract clean white emblem onto transparent canvas for adaptive icon foreground."""
    src = square_img.resize((size, size), Image.Resampling.LANCZOS)
    # Inset slightly (68% safe zone) for Android adaptive icon masking
    safe = int(size * 0.68)
    inner = src.resize((safe, safe), Image.Resampling.LANCZOS)
    inner_px = inner.load()

    fg_inner = Image.new("RGBA", (safe, safe), (0, 0, 0, 0))
    fg_px = fg_inner.load()

    for y in range(safe):
        for x in range(safe):
            r, g, b, _ = inner_px[x, y]
            # Background is blue (low R); emblem is pure white (high R & G & B)
            # Use red channel separation for crisp antialiased alpha
            if r > 120 and g > 170:
                alpha = int(max(0, min(255, (r - 120) * (255 / 115))))
                fg_px[x, y] = (255, 255, 255, alpha)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    offset = (size - safe) // 2
    canvas.paste(fg_inner, (offset, offset), fg_inner)
    return canvas


def create_splash(width, height, squircle_icon):
    """Generate clean light splash screen with centered LivSync squircle icon."""
    splash = Image.new("RGBA", (width, height), (244, 247, 250, 255))  # #F4F7FA
    icon_dim = max(110, int(min(width, height) * 0.25))
    icon_resized = squircle_icon.resize((icon_dim, icon_dim), Image.Resampling.LANCZOS)

    cx = width // 2
    cy = (height // 2) - int(icon_dim * 0.06)
    splash.paste(icon_resized, (cx - icon_dim // 2, cy - icon_dim // 2), icon_resized)
    return splash


def main():
    base_dir = r"c:\Users\Dhruv\OneDrive\Desktop\LivSync"
    res_dir = os.path.join(base_dir, "frontend", "android", "app", "src", "main", "res")
    public_dir = os.path.join(base_dir, "frontend", "public")

    print("Loading studio-grade LivSync master icon...")
    square_master = load_master_square(1024)
    squircle_master = apply_squircle_mask(square_master)
    round_master = create_round_icon(square_master)

    # 1. Public Web & PWA Icons
    squircle_master.resize((512, 512), Image.Resampling.LANCZOS).save(os.path.join(public_dir, "icon-512.png"))
    squircle_master.resize((192, 192), Image.Resampling.LANCZOS).save(os.path.join(public_dir, "icon-192.png"))
    # iOS Apple Touch Icon expects full-bleed square (OS applies squircle)
    square_master.resize((180, 180), Image.Resampling.LANCZOS).save(os.path.join(public_dir, "apple-touch-icon.png"))
    squircle_master.resize((32, 32), Image.Resampling.LANCZOS).save(os.path.join(public_dir, "favicon-32x32.png"))
    print("Saved public web icons (icon-512, icon-192, apple-touch-icon, favicon-32x32).")

    # 2. Android Mipmap Densities
    densities = {
        "mipmap-mdpi": (48, 108),
        "mipmap-hdpi": (72, 162),
        "mipmap-xhdpi": (96, 216),
        "mipmap-xxhdpi": (144, 324),
        "mipmap-xxxhdpi": (192, 432),
    }

    for folder, (ic_size, fg_size) in densities.items():
        target_dir = os.path.join(res_dir, folder)
        os.makedirs(target_dir, exist_ok=True)

        squircle_master.resize((ic_size, ic_size), Image.Resampling.LANCZOS).save(
            os.path.join(target_dir, "ic_launcher.png")
        )
        round_master.resize((ic_size, ic_size), Image.Resampling.LANCZOS).save(
            os.path.join(target_dir, "ic_launcher_round.png")
        )
        fg = extract_white_foreground(square_master, fg_size)
        fg.save(os.path.join(target_dir, "ic_launcher_foreground.png"))
        print(f"Updated {folder} ({ic_size}x{ic_size})")

    # 3. Android Splash Screens
    splash_dirs = {
        "drawable": (480, 800),
        "drawable-port-mdpi": (320, 480),
        "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280),
        "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920),
        "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1280),
    }

    for folder, (w, h) in splash_dirs.items():
        target_dir = os.path.join(res_dir, folder)
        os.makedirs(target_dir, exist_ok=True)
        splash_img = create_splash(w, h, squircle_master)
        splash_img.save(os.path.join(target_dir, "splash.png"))
        print(f"Updated {folder}/splash.png ({w}x{h})")

    print("All icons and splash assets successfully generated!")


if __name__ == "__main__":
    main()

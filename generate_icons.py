import os
from PIL import Image, ImageDraw

MASTER_ARTWORK_PATH = os.path.join(
    r"c:\Users\Dhruv\OneDrive\Desktop\LivSync",
    "frontend",
    "public",
    "livsync-logo.png",
)


def create_fallback_square_icon(size=1024):
    """Fallback warm cream architectural square if artwork file is absent."""
    return Image.new("RGBA", (size, size), (254, 251, 245, 255))


def load_master_square(size=1024):
    """Load studio-grade LivSync artwork centered on a warm cream #FEFBF5 square."""
    if os.path.exists(MASTER_ARTWORK_PATH):
        art = Image.open(MASTER_ARTWORK_PATH).convert("RGBA")
        # Crop tightly around the full architectural mark + wordmark if landscape
        canvas = Image.new("RGBA", (size, size), (254, 251, 245, 255))
        scale = min((size * 0.86) / art.width, (size * 0.86) / art.height)
        nw, nh = int(art.width * scale), int(art.height * scale)
        resized = art.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
        return canvas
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
    """Center emblem within the 68% safe zone on transparent canvas for adaptive icon foreground."""
    safe = int(size * 0.68)
    inner = square_img.resize((safe, safe), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    offset = (size - safe) // 2
    canvas.paste(inner, (offset, offset), inner)
    return canvas


def create_splash(width, height, squircle_icon):
    """Generate clean warm-cream #FEFBF5 splash screen with centered LivSync icon."""
    splash = Image.new("RGBA", (width, height), (254, 251, 245, 255))  # #FEFBF5
    icon_dim = max(120, int(min(width, height) * 0.28))
    icon_resized = squircle_icon.resize((icon_dim, icon_dim), Image.Resampling.LANCZOS)

    cx = width // 2
    cy = (height // 2) - int(icon_dim * 0.04)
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

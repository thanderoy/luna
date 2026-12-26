
# 🌙 Luna - Moon Phase Indicator

Luna is a GNOME Shell extension that displays the current moon phase directly in your top bar. Using astronomical calculations based on the Moon's actual orbit, Luna provides accurate lunar information without requiring an internet connection.

---

## ✨ Features

- **Panel Icon** - Shows current moon phase with beautiful custom icons
- **Detailed Popup** with:
  - Current phase name
  - Next phase
  - Illumination percentage
  - Distance from Earth (km)
  - Lunar age (days)
- **Hemisphere Support** - Toggle between Northern/Southern hemisphere (icons flip accordingly)
- **Configurable Panel Position** - Place Luna in the left, center, or right section of the top bar
- **Light and Dark Themes** - Icons and text stay readable on both, including Ubuntu and GNOME Classic
- **Works Offline** - Uses astronomical formulas, no internet required
- **Configurable** - Adjustable update interval (15 min - 24 hours)
- **Lightweight** - Minimal resource usage

---

## 📷 Screenshots

> Panel icon in top bar

![Top Bar](src/images/TopBar.png)

> Popup menu with lunar details

![Panel Menu](src/images/PanelMenu.png)

---

## 🛠 Installation

Supports GNOME Shell **46, 47, 48, 49, 50 and 51**.

### From GNOME Extensions Website

Install Luna from [extensions.gnome.org](https://extensions.gnome.org/extension/8069/luna-moon-phase-indicator/).

Make sure you have [GNOME Shell integration](https://gnome.pages.gitlab.gnome.org/gnome-browser-integration/) enabled for your browser.

### Manual Installation

```bash
# Clone the repository
git clone https://github.com/thanderoy/luna.git
cd luna

# Compile the settings schema
glib-compile-schemas luna@thanderoy.github.io/schemas/

# Copy to GNOME extensions directory
cp -r luna@thanderoy.github.io ~/.local/share/gnome-shell/extensions/

# Enable the extension
gnome-extensions enable luna@thanderoy.github.io
```

**Restart GNOME Shell:**

- **Wayland**: Log out and log back in (GNOME 50 and later are Wayland-only)
- **Xorg** (GNOME 46–48 only): Press `Alt+F2`, type `r`, press Enter

Manual installs don't update automatically. To update, run `git pull`, then repeat the compile, copy and restart steps.

---

## ⚙️ Configuration

Open extension preferences on your Extensions manager or run:

```bash
gnome-extensions prefs luna@thanderoy.github.io
```

**Available Settings:**

- **Panel Position** - Place Luna in the Left, Center, or Right section of the top bar
- **Hemisphere Selection** - Northern or Southern (moon phases appear mirrored in southern hemisphere)
- **Update Interval** - How often to recalculate moon phase (15 min - 24 hours). Luna also recalculates whenever you open the popup or the system wakes from sleep.

---

## 🔧 Troubleshooting

### Extension not appearing

1. Verify it's enabled: `gnome-extensions info luna@thanderoy.github.io`
   - `State: OUT OF DATE` means your GNOME Shell version isn't listed in `metadata.json`. Check `gnome-shell --version` and update Luna.
2. Check for errors: `journalctl -f -o cat /usr/bin/gnome-shell | grep Luna`
3. Restart GNOME Shell

### Schema compilation errors

Install glib2 development tools:

```bash
# Fedora/RHEL
sudo dnf install glib2-devel

# Ubuntu/Debian
sudo apt install libglib2.0-dev-bin

# Arch
sudo pacman -S glib2
```

---

## 🧮 How It Works

Luna calculates the Moon's position using the main terms from Jean Meeus' *Astronomical Algorithms*:

1. Converts current date to Julian Date
2. Calculates the Moon's angle from the Sun, and its distance from Earth
3. Maps that angle to one of 8 phases and to the illuminated percentage
4. Finds the last new moon to determine lunar age

This approach is:

- **Accurate** - Within about 250 km for distance, 0.25% for illumination and 10 minutes for age, checked against an astronomical ephemeris for 1970-2070
- **Offline** - No internet connection required
- **Fast** - Instant calculations, no network latency

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Test in a GNOME Shell environment. On GNOME 49+ you can run a nested shell in a window instead of logging out:
   `dbus-run-session gnome-shell --devkit --wayland` (needs Mutter's `mutter-devkit` viewer installed)
4. Commit: `git commit -m 'Add amazing feature'`
5. Push: `git push origin feature/amazing-feature`
6. Open a Pull Request

## 📄 License

GNU General Public License v2.0 - see [LICENSE](LICENSE)

---

## 💖 Support

If you like Luna useful, consider supporting development:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-thanderoy-yellow?style=flat-square&logo=buy-me-a-coffee)](https://buymeacoffee.com/thanderoy)

---

Made with ☕ by [thanderoy](https://github.com/thanderoy)

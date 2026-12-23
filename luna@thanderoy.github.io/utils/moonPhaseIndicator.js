/**
 * Moon Phase Indicator
 *
 * Main indicator component for the Luna extension.
 * Displays current moon phase in the GNOME panel with a popup menu
 * showing detailed lunar information.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import GObject from 'gi://GObject';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';

import * as LoginManager from 'resource:///org/gnome/shell/misc/loginManager.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { CustomPopupMenu } from '../ui/customPopupMenu.js';
import { calculateMoonData } from './moonCalculator.js';

// Constants
const DEFAULT_UPDATE_INTERVAL = 3600; // 1 hour (seconds)
const MIN_UPDATE_INTERVAL = 900;      // 15 minutes (seconds)
const MAX_UPDATE_INTERVAL = 86400;    // 24 hours (seconds)
const ICON_SIZE = 16;

// Moon phase definitions
const MOON_PHASES = Object.freeze({
    NEW_MOON: 'New Moon',
    WAXING_CRESCENT: 'Waxing Crescent',
    FIRST_QUARTER: 'First Quarter',
    WAXING_GIBBOUS: 'Waxing Gibbous',
    FULL_MOON: 'Full Moon',
    WANING_GIBBOUS: 'Waning Gibbous',
    LAST_QUARTER: 'Last Quarter',
    WANING_CRESCENT: 'Waning Crescent'
});

// Map phase names to icon filenames
const PHASE_ICONS = Object.freeze({
    [MOON_PHASES.NEW_MOON]: 'luna_nueva',
    [MOON_PHASES.WAXING_CRESCENT]: 'luna_creciente',
    [MOON_PHASES.FIRST_QUARTER]: 'luna_cuarto_creciente',
    [MOON_PHASES.WAXING_GIBBOUS]: 'luna_gibosa_creciente',
    [MOON_PHASES.FULL_MOON]: 'luna_llena',
    [MOON_PHASES.WANING_GIBBOUS]: 'luna_gibosa_menguante',
    [MOON_PHASES.LAST_QUARTER]: 'luna_cuarto_menguante',
    [MOON_PHASES.WANING_CRESCENT]: 'luna_menguante'
});

const PHASE_NAMES = Object.values(MOON_PHASES);


export const MoonPhaseIndicator = GObject.registerClass(
class MoonPhaseIndicator extends PanelMenu.Button {
    _init(extension) {
        super._init(0.0, 'Moon Phase Indicator');

        this._extension = extension;
        this._timerId = null;

        this._initSettings();
        this._buildUI();
        this._updateMoonPhase();
        this._startTimer();

        // The timer stands still while the system is suspended
        LoginManager.getLoginManager().connectObject(
            'prepare-for-sleep',
            (_manager, aboutToSuspend) => {
                if (!aboutToSuspend) this._updateMoonPhase();
            },
            this
        );
    }

    _initSettings() {
        this._settings = this._extension.getSettings();

        this._settingsChangedId = this._settings.connect(
            'changed::update-interval',
            () => {
                this._stopTimer();
                this._startTimer();
            }
        );

        this._hemisphereChangedId = this._settings.connect(
            'changed::hemisphere',
            () => this._updateMoonPhase()
        );
    }

    _getUpdateInterval() {
        const interval = this._settings.get_int('update-interval');
        return Math.max(MIN_UPDATE_INTERVAL, Math.min(MAX_UPDATE_INTERVAL, interval));
    }

    _buildUI() {
        // Panel icon
        this._icon = new St.Icon({
            icon_name: 'weather-clear-night-symbolic',
            style_class: 'system-status-icon luna-panel-icon',
            icon_size: ICON_SIZE,
            y_align: Clutter.ActorAlign.CENTER
        });
        this.add_child(this._icon);

        // Popup menu content (with integrated refresh button)
        this._menuContent = new CustomPopupMenu(() => this._updateMoonPhase());
        this.menu.addMenuItem(this._menuContent);

        // The popup shows values that change by the minute
        this.menu.connect('open-state-changed', (_menu, isOpen) => {
            if (isOpen) this._updateMoonPhase();
        });
    }

    _startTimer() {
        this._stopTimer();

        this._timerId = GLib.timeout_add_seconds(
            GLib.PRIORITY_DEFAULT,
            this._getUpdateInterval(),
            () => {
                this._updateMoonPhase();
                return GLib.SOURCE_CONTINUE;
            }
        );
    }

    _stopTimer() {
        if (this._timerId) {
            GLib.source_remove(this._timerId);
            this._timerId = null;
        }
    }

    _updateMoonPhase() {
        try {
            const moonData = calculateMoonData();
            this._displayMoonData(moonData);
        } catch (e) {
            console.error(`Luna: Calculation error: ${e.message}`);
            Main.notify('Luna', 'Error calculating moon phase');
        }
        return true;
    }

    _displayMoonData(moonData) {
        const { phase, illum, age, dist } = moonData;

        // Get phase name and icon
        const phaseName = PHASE_NAMES[phase] || MOON_PHASES.NEW_MOON;
        const iconName = PHASE_ICONS[phaseName] || PHASE_ICONS[MOON_PHASES.NEW_MOON];
        const iconPath = `${this._extension.path}/icons/${iconName}.svg`;

        const isSouthern = this._settings.get_string('hemisphere') === 'southern';

        // Update panel icon and popup icon
        if (GLib.file_test(iconPath, GLib.FileTest.EXISTS)) {
            const gicon = Gio.icon_new_for_string(iconPath);
            this._icon.gicon = gicon;

            // Apply horizontal flip for southern hemisphere
            this._icon.set_pivot_point(0.5, 0.5);
            this._icon.set_scale(isSouthern ? -1 : 1, 1);

            this._menuContent.setMoonIcon(gicon, isSouthern);
        } else {
            console.warn(`Luna: Icon not found: ${iconPath}`);
            this._icon.icon_name = 'weather-clear-night-symbolic';
        }

        // Update menu content
        const nextPhaseIndex = (phase + 1) % PHASE_NAMES.length;

        this._menuContent.updateData({
            phaseName: phaseName,
            illumination: Math.round(illum),
            nextPhase: PHASE_NAMES[nextPhaseIndex],
            distance: Math.round(dist).toLocaleString(),
            age: age.toFixed(2)
        });
    }

    destroy() {
        this._stopTimer();

        // Disconnect settings signals
        if (this._settings && this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        if (this._settings && this._hemisphereChangedId) {
            this._settings.disconnect(this._hemisphereChangedId);
            this._hemisphereChangedId = null;
        }

        this._settings = null;
        super.destroy();
    }
});

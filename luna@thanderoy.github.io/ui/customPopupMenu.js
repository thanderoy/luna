/**
 * Custom Popup Menu for Luna
 *
 * Displays moon phase information in a styled popup layout
 * with hero section and details grid.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import GObject from 'gi://GObject';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

// St.BoxLayout gained `orientation` in GNOME 48 and deprecated `vertical`.
// GNOME 46/47 only know `vertical`, and GJS throws on unknown properties.
const HAS_ORIENTATION = !!GObject.Object.find_property.call(St.BoxLayout, 'orientation');

// Secondary text is faded rather than given its own color, so that it stays
// readable on both light and dark shell themes.
const DIM_OPACITY = 166;

/**
 * Build the St.BoxLayout direction property for the running shell
 * @param {boolean} vertical - Stack children vertically
 * @returns {Object} Constructor params to spread into St.BoxLayout
 */
function boxDirection(vertical) {
    if (HAS_ORIENTATION) {
        return {
            orientation: vertical
                ? Clutter.Orientation.VERTICAL
                : Clutter.Orientation.HORIZONTAL
        };
    }
    return { vertical };
}

export const CustomPopupMenu = GObject.registerClass(
class CustomPopupMenu extends PopupMenu.PopupBaseMenuItem {
    _init(onRefresh) {
        // Not `reactive: false`: that is themed as disabled, greying out the text
        super._init({
            activate: false,
            hover: false,
            can_focus: false,
            style_class: 'luna-popup-container'
        });
        this.track_hover = false;

        this._onRefresh = onRefresh;
        this._buildLayout();
    }

    _buildLayout() {
        // Main container
        this._mainContainer = new St.BoxLayout({
            ...boxDirection(true),
            x_expand: true,
            style_class: 'luna-popup-content'
        });
        this.add_child(this._mainContainer);

        // =========================================
        // SECTION 1: Header (Refresh button)
        // =========================================
        const headerBox = new St.BoxLayout({
            ...boxDirection(false),
            x_align: Clutter.ActorAlign.END,
            x_expand: true
        });

        const refreshBtn = new St.Button({
            style_class: 'button icon-button luna-refresh-button',
            can_focus: true,
            accessible_name: 'Refresh'
        });
        const refreshIcon = new St.Icon({
            icon_name: 'view-refresh-symbolic',
            style_class: 'popup-menu-icon'
        });
        refreshBtn.set_child(refreshIcon);
        refreshBtn.connect('clicked', () => {
            if (this._onRefresh) this._onRefresh();
        });

        headerBox.add_child(refreshBtn);
        this._mainContainer.add_child(headerBox);

        // =========================================
        // SECTION 2: Hero Section (Icon & Main Info)
        // =========================================
        const heroBox = new St.BoxLayout({
            ...boxDirection(true),
            x_align: Clutter.ActorAlign.CENTER,
            x_expand: true,
            style_class: 'luna-hero-section'
        });

        // Moon icon (large)
        this._moonIcon = new St.Icon({
            icon_name: 'weather-clear-night-symbolic',
            icon_size: 80,
            style_class: 'luna-main-icon',
            x_align: Clutter.ActorAlign.CENTER
        });

        // Phase title
        this._phaseTitle = new St.Label({
            text: '',
            style_class: 'luna-phase-title',
            x_align: Clutter.ActorAlign.CENTER
        });

        // Illumination label
        this._illuminationLabel = new St.Label({
            text: '',
            style_class: 'luna-illumination-label',
            opacity: DIM_OPACITY,
            x_align: Clutter.ActorAlign.CENTER
        });

        heroBox.add_child(this._moonIcon);
        heroBox.add_child(this._phaseTitle);
        heroBox.add_child(this._illuminationLabel);
        this._mainContainer.add_child(heroBox);

        // =========================================
        // SECTION 3: Details Section
        // =========================================
        const detailsBox = new St.BoxLayout({
            ...boxDirection(true),
            x_expand: true,
            style_class: 'luna-details-section'
        });

        // Next Phase row (centered)
        const nextPhaseRow = new St.BoxLayout({
            ...boxDirection(false),
            x_align: Clutter.ActorAlign.CENTER,
            x_expand: true
        });
        nextPhaseRow.add_child(new St.Label({
            text: 'Next Phase: ',
            opacity: DIM_OPACITY
        }));
        this._nextPhaseValue = new St.Label({
            text: '',
            style_class: 'luna-value-label'
        });
        nextPhaseRow.add_child(this._nextPhaseValue);
        detailsBox.add_child(nextPhaseRow);

        // Two-column grid (Distance & Age)
        const columnsContainer = new St.BoxLayout({
            ...boxDirection(false),
            x_expand: true,
            style_class: 'luna-columns-container'
        });

        // Left column (Distance)
        const distCol = new St.BoxLayout({
            ...boxDirection(true),
            x_expand: true,
            x_align: Clutter.ActorAlign.CENTER
        });
        distCol.add_child(new St.Label({
            text: 'DISTANCE',
            style_class: 'luna-small-caps-label',
            opacity: DIM_OPACITY,
            x_align: Clutter.ActorAlign.CENTER,
            x_expand: true
        }));
        this._distanceValue = new St.Label({
            text: '',
            style_class: 'luna-value-label-large',
            x_align: Clutter.ActorAlign.CENTER
        });
        distCol.add_child(this._distanceValue);

        // Right column (Age)
        const ageCol = new St.BoxLayout({
            ...boxDirection(true),
            x_expand: true,
            x_align: Clutter.ActorAlign.CENTER
        });
        ageCol.add_child(new St.Label({
            text: 'AGE',
            style_class: 'luna-small-caps-label',
            opacity: DIM_OPACITY,
            x_align: Clutter.ActorAlign.CENTER,
            x_expand: true
        }));
        this._ageValue = new St.Label({
            text: '',
            style_class: 'luna-value-label-large',
            x_align: Clutter.ActorAlign.CENTER
        });
        ageCol.add_child(this._ageValue);

        columnsContainer.add_child(distCol);
        columnsContainer.add_child(ageCol);
        detailsBox.add_child(columnsContainer);

        this._mainContainer.add_child(detailsBox);
    }

    updateData(data) {
        if (!data) return;

        if (data.phaseName) this._phaseTitle.text = data.phaseName;
        if (data.illumination !== undefined) {
            this._illuminationLabel.text = `${data.illumination}% Illumination`;
        }
        if (data.nextPhase) this._nextPhaseValue.text = data.nextPhase;
        if (data.distance) this._distanceValue.text = `${data.distance} km`;
        if (data.age) this._ageValue.text = `${data.age} Days`;
    }

    setMoonIcon(gicon, flipHorizontal = false) {
        if (gicon) {
            this._moonIcon.gicon = gicon;
            // Apply horizontal flip for southern hemisphere
            this._moonIcon.set_pivot_point(0.5, 0.5);
            this._moonIcon.set_scale(flipHorizontal ? -1 : 1, 1);
        }
    }
});

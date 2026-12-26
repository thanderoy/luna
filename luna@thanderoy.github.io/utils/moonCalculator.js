/**
 * Moon Phase Calculator
 *
 * Calculates moon phase data from the Moon's position relative to the Sun,
 * using the main periodic terms from Jean Meeus, "Astronomical Algorithms"
 * (chapters 25 and 47).
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import GLib from 'gi://GLib';

// Synodic month length (average time between new moons, in days)
const SYNODIC_MONTH = 29.530588861;

const J2000_JD = 2451545.0;     // Julian Date of the J2000.0 epoch
const DAYS_PER_CENTURY = 36525;

const AVERAGE_LUNAR_DISTANCE = 385000.56; // km

// Main periodic terms of the Moon's orbit. The first four columns multiply
// the arguments D, M, M' and F; the last two are the resulting change in
// ecliptic longitude (degrees, sine) and distance (km, cosine).
const LUNAR_TERMS = [
    [0,  0,  1,  0,  6.288774, -20905.355],
    [2,  0, -1,  0,  1.274027,  -3699.111],
    [2,  0,  0,  0,  0.658314,  -2955.968],
    [0,  0,  2,  0,  0.213618,   -569.925],
    [0,  1,  0,  0, -0.185116,     48.888],
    [0,  0,  0,  2, -0.114332,     -3.149],
    [2,  0, -2,  0,  0.058793,    246.158],
    [2, -1, -1,  0,  0.057066,   -152.138],
    [2,  0,  1,  0,  0.053322,   -170.733],
    [2, -1,  0,  0,  0.045758,   -204.586],
    [0,  1, -1,  0, -0.040923,   -129.620],
    [1,  0,  0,  0, -0.034720,    108.743],
    [0,  1,  1,  0, -0.030383,    104.755],
    [2,  0,  0, -2,  0.015327,     10.321],
    [0,  0,  1,  2, -0.012528,      0.000],
    [0,  0,  1, -2,  0.010980,     79.661],
];

const toRadians = degrees => degrees * Math.PI / 180;

/**
 * Convert a GLib.DateTime to Julian Date using the Meeus algorithm
 * @param {GLib.DateTime} dateTime - The date/time to convert
 * @returns {number} Julian Date
 */
function toJulianDate(dateTime) {
    const utcDateTime = dateTime.to_utc();
    
    let year = utcDateTime.get_year();
    let month = utcDateTime.get_month();
    const day = utcDateTime.get_day_of_month();
    
    // Fractional day from time
    const dayFraction = (
        utcDateTime.get_hour() + 
        utcDateTime.get_minute() / 60 + 
        utcDateTime.get_second() / 3600
    ) / 24;
    
    // Adjust year and month for January/February
    if (month <= 2) {
        year -= 1;
        month += 12;
    }
    
    // Gregorian calendar correction
    const A = Math.floor(year / 100);
    const B = 2 - A + Math.floor(A / 4);
    
    return Math.floor(365.25 * (year + 4716)) +
           Math.floor(30.6001 * (month + 1)) +
           day + dayFraction + B - 1524.5;
}

/**
 * Calculate where the Moon is relative to the Sun and the Earth
 * @param {number} jd - Julian Date
 * @returns {Object} elongation from the Sun (0-360 degrees, 0 = new moon,
 *     180 = full moon) and distance from the Earth (km)
 */
function getMoonPosition(jd) {
    const T = (jd - J2000_JD) / DAYS_PER_CENTURY;

    const D = 297.8501921 + 445267.1114034 * T;  // Mean elongation
    const M = 357.5291092 + 35999.0502909 * T;   // Sun's mean anomaly
    const Mm = 134.9633964 + 477198.8675055 * T; // Moon's mean anomaly
    const F = 93.2720950 + 483202.0175233 * T;   // Argument of latitude

    let longitude = 0;
    let distance = AVERAGE_LUNAR_DISTANCE;
    for (const [d, m, mm, f, sinTerm, cosTerm] of LUNAR_TERMS) {
        const angle = toRadians(d * D + m * M + mm * Mm + f * F);
        longitude += sinTerm * Math.sin(angle);
        distance += cosTerm * Math.cos(angle);
    }

    // The Sun's own departure from its mean position
    const sunLongitude = 1.914602 * Math.sin(toRadians(M)) +
                         0.019993 * Math.sin(toRadians(2 * M));

    const elongation = (D + longitude - sunLongitude) % 360;
    return {
        elongation: elongation < 0 ? elongation + 360 : elongation,
        distance,
    };
}

/**
 * Calculate the lunar age (days since last new moon)
 * @param {number} jd - Julian Date
 * @param {number} elongation - Moon's elongation at that date, in degrees
 * @returns {number} Lunar age in days (0 to about 29.8)
 */
function getLunarAge(jd, elongation) {
    // Step back to the last new moon at the Moon's average speed, then
    // correct for the elongation that is still left at that point.
    let newMoon = jd - elongation / 360 * SYNODIC_MONTH;
    for (let i = 0; i < 5; i++) {
        let remaining = getMoonPosition(newMoon).elongation;
        if (remaining > 180)
            remaining -= 360;
        newMoon -= remaining / 360 * SYNODIC_MONTH;
    }

    return Math.max(0, jd - newMoon);
}

/**
 * Get moon phase index (0-7) from the Moon's elongation
 *
 * 0 = New Moon, 1 = Waxing Crescent, 2 = First Quarter,
 * 3 = Waxing Gibbous, 4 = Full Moon, 5 = Waning Gibbous,
 * 6 = Last Quarter, 7 = Waning Crescent
 *
 * @param {number} elongation - Moon's elongation in degrees
 * @returns {number} Phase index (0-7)
 */
function getPhaseIndex(elongation) {
    // Each phase spans 45 degrees, centered on its exact moment
    return Math.floor((elongation + 22.5) / 45) % 8;
}

/**
 * Calculate moon illumination percentage
 * @param {number} elongation - Moon's elongation in degrees
 * @returns {number} Illumination percentage (0-100)
 */
function getIllumination(elongation) {
    return (1 - Math.cos(toRadians(elongation))) / 2 * 100;
}

/**
 * Calculate all moon phase data
 * @param {GLib.DateTime} dateTime - Moment to calculate for, defaults to now
 * @returns {Object} Moon data with phase, illum, age, dist properties
 */
export function calculateMoonData(dateTime = GLib.DateTime.new_now_utc()) {
    const jd = toJulianDate(dateTime);
    const { elongation, distance } = getMoonPosition(jd);

    return {
        phase: getPhaseIndex(elongation),
        illum: getIllumination(elongation),
        age: getLunarAge(jd, elongation),
        dist: distance,
    };
}

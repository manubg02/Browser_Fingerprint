/**
 * Spain timezone utilities (GMT+2)
 */

/**
 * Get current time in Spain timezone (GMT+2)
 * @returns {string} ISO string with +02:00 offset
 */
function getSpainTime() {
    const now = new Date();
    const spainTime = new Date(now.getTime() + (2 * 60 * 60 * 1000));
    return spainTime.toISOString().replace('Z', '+02:00');
}

module.exports = {
    getSpainTime
};
// VPA format: ^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$
function isValidVpa(vpa) {
    if (!vpa || typeof vpa !== 'string') return false;
    const regex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
    return regex.test(vpa);
}

// Luhn algorithm validation
function luhnCheck(num) {
    if (!num || typeof num !== 'string') return false;
    const cleanNum = num.replace(/[\s-]/g, '');
    if (!/^\d+$/.test(cleanNum)) return false;
    if (cleanNum.length < 13 || cleanNum.length > 19) return false;

    let sum = 0;
    let isEven = false;

    for (let i = cleanNum.length - 1; i >= 0; i--) {
        let digit = parseInt(cleanNum.charAt(i), 10);

        if (isEven) {
            digit *= 2;
            if (digit > 9) {
                digit -= 9;
            }
        }

        sum += digit;
        isEven = !isEven;
    }

    return (sum % 10) === 0;
}

// Card network detection
function detectCardNetwork(num) {
    if (!num || typeof num !== 'string') return 'unknown';
    const cleanNum = num.replace(/[\s-]/g, '');

    if (cleanNum.startsWith('4')) return 'visa';

    const mastercardStart = parseInt(cleanNum.substring(0, 2), 10);
    if (mastercardStart >= 51 && mastercardStart <= 55) return 'mastercard';

    const amexStart = parseInt(cleanNum.substring(0, 2), 10);
    if (amexStart === 34 || amexStart === 37) return 'amex';

    const rupayStart = parseInt(cleanNum.substring(0, 2), 10);
    if (rupayStart === 60 || rupayStart === 65 || (rupayStart >= 81 && rupayStart <= 89)) return 'rupay';

    return 'unknown';
}

// Expiry validation
function isValidExpiry(month, year) {
    if (!month || !year) return false;

    const m = parseInt(month, 10);
    let y = parseInt(year, 10);

    if (isNaN(m) || isNaN(y) || m < 1 || m > 12) return false;

    // Handle 2 digit year
    if (year.toString().length === 2) {
        y += 2000;
    }

    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentYear = now.getFullYear();

    if (y < currentYear) return false;
    if (y === currentYear && m < currentMonth) return false;

    return true;
}

// Random character generation
function generateRandomString(length) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Delay generator
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
    isValidVpa,
    luhnCheck,
    detectCardNetwork,
    isValidExpiry,
    generateRandomString,
    sleep
};

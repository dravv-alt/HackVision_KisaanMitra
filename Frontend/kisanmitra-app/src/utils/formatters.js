export const formatLabel = (str = '') => {
    if (!str) return '';
    return String(str)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

export const formatINR = (value = 0) => {
    const num = Math.abs(Number(value) || 0);
    return `₹${num.toLocaleString('en-IN')}`;
};

export const detectWeatherMode = (weather) => {
    if (!weather) return 'clear';
    const cond = String(weather.condition || '').toLowerCase();
    const rain = Number(weather.chance_of_rain ?? 0);
    const temp = weather.temp !== null && weather.temp !== undefined ? Number(weather.temp) : null;

    if (rain >= 55 || /rain|monsoon|squall|storm|shower|drizzle|thunder/.test(cond)) {
        return 'monsoon';
    }
    if ((temp !== null && temp >= 36) || /heat|hot|sunny extreme/.test(cond)) {
        return 'heatwave';
    }
    return 'clear';
};

export const cropHealthTone = (status = '') => {
    const s = String(status).toLowerCase();
    if (/crit|pest|infest|disease|danger|attention|warn|yellow|orange|red|need/.test(s)) {
        return 'warn';
    }
    return 'ok';
};

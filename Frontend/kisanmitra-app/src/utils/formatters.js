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
    if (/crit|pest|infest|disease|danger|attention|warn|yellow|orange|red|need|risk/.test(s)) {
        return 'warn';
    }
    return 'ok';
};

/* --------------------------------------------------------------------------
   Dynamic Localization for Backend Crop, Stage, Season & Status Values
   -------------------------------------------------------------------------- */
const CROP_DICT = {
    wheat: { hi: 'गेहूँ', mr: 'गहू', en: 'Wheat' },
    gehu: { hi: 'गेहूँ', mr: 'गहू', en: 'Wheat' },
    rice: { hi: 'धान', mr: 'भात', en: 'Rice' },
    paddy: { hi: 'धान', mr: 'भात', en: 'Paddy' },
    chawal: { hi: 'चावल', mr: 'तांदूळ', en: 'Rice' },
    cotton: { hi: 'कपास', mr: 'कापूस', en: 'Cotton' },
    kapas: { hi: 'कपास', mr: 'कापूस', en: 'Cotton' },
    onion: { hi: 'प्याज', mr: 'कांदा', en: 'Onion' },
    pyaz: { hi: 'प्याज', mr: 'कांदा', en: 'Onion' },
    kanda: { hi: 'प्याज', mr: 'कांदा', en: 'Onion' },
    potato: { hi: 'आलू', mr: 'बटाटा', en: 'Potato' },
    aloo: { hi: 'आलू', mr: 'बटाटा', en: 'Potato' },
    tomato: { hi: 'टमाटर', mr: 'टोमॅटो', en: 'Tomato' },
    tamatar: { hi: 'टमाटर', mr: 'टोमॅटो', en: 'Tomato' },
    mustard: { hi: 'सरसों', mr: 'मोहरी', en: 'Mustard' },
    sarson: { hi: 'सरसों', mr: 'मोहरी', en: 'Mustard' },
    soybean: { hi: 'सोयाबीन', mr: 'सोयाबीन', en: 'Soybean' },
    soya: { hi: 'सोयाबीन', mr: 'सोयाबीन', en: 'Soybean' },
    maize: { hi: 'मक्का', mr: 'मका', en: 'Maize' },
    corn: { hi: 'मक्का', mr: 'मका', en: 'Maize' },
    makka: { hi: 'मक्का', mr: 'मका', en: 'Maize' },
    sugarcane: { hi: 'गन्ना', mr: 'ऊस', en: 'Sugarcane' },
    ganna: { hi: 'गन्ना', mr: 'ऊस', en: 'Sugarcane' },
    groundnut: { hi: 'मूंगफली', mr: 'भुईमूग', en: 'Groundnut' },
    peanut: { hi: 'मूंगफली', mr: 'भुईमूग', en: 'Groundnut' },
    chickpea: { hi: 'चना', mr: 'हरभरा', en: 'Chickpea' },
    gram: { hi: 'चना', mr: 'हरभरा', en: 'Gram' },
    chana: { hi: 'चना', mr: 'हरभरा', en: 'Gram' },
    pigeonpea: { hi: 'अरहर / तूर', mr: 'तूर', en: 'Tur' },
    tur: { hi: 'तूर / अरहर', mr: 'तूर', en: 'Tur' },
    arhar: { hi: 'अरहर', mr: 'तूर', en: 'Arhar' },
    moong: { hi: 'मूंग', mr: 'मूग', en: 'Moong' },
    mung: { hi: 'मूंग', mr: 'मूग', en: 'Moong' },
    urad: { hi: 'उड़द', mr: 'उडीद', en: 'Urad' },
    bajra: { hi: 'बाजरा', mr: 'बाजरी', en: 'Bajra' },
    millet: { hi: 'बाजरा', mr: 'बाजरी', en: 'Millet' },
    jowar: { hi: 'ज्वार', mr: 'ज्वारी', en: 'Jowar' },
    sorghum: { hi: 'ज्वार', mr: 'ज्वारी', en: 'Sorghum' },
    barley: { hi: 'जौ', mr: 'जव', en: 'Barley' },
    chilli: { hi: 'मिर्च', mr: 'मिरची', en: 'Chilli' },
    chili: { hi: 'मिर्च', mr: 'मिरची', en: 'Chilli' },
    mirch: { hi: 'मिर्च', mr: 'मिरची', en: 'Chilli' },
    brinjal: { hi: 'बैंगन', mr: 'वांगी', en: 'Brinjal' },
    eggplant: { hi: 'बैंगन', mr: 'वांगी', en: 'Eggplant' },
    cabbage: { hi: 'पत्तागोभी', mr: 'कोबी', en: 'Cabbage' },
    cauliflower: { hi: 'फूलगोभी', mr: 'फ्लॉवर', en: 'Cauliflower' },
    okra: { hi: 'भिंडी', mr: 'भेंडी', en: 'Okra' },
    bhindi: { hi: 'भिंडी', mr: 'भेंडी', en: 'Okra' },
    garlic: { hi: 'लहसुन', mr: 'लसूण', en: 'Garlic' },
    ginger: { hi: 'अदरक', mr: 'आले', en: 'Ginger' },
    turmeric: { hi: 'हल्दी', mr: 'हळद', en: 'Turmeric' },
    pea: { hi: 'मटर', mr: 'मटार', en: 'Pea' },
    peas: { hi: 'मटर', mr: 'मटार', en: 'Peas' },
    carrot: { hi: 'गाजर', mr: 'गाजर', en: 'Carrot' },
    banana: { hi: 'केला', mr: 'केळी', en: 'Banana' },
    mango: { hi: 'आम', mr: 'आंबा', en: 'Mango' },
    grape: { hi: 'अंगूर', mr: 'द्राक्षे', en: 'Grape' },
    grapes: { hi: 'अंगूर', mr: 'द्राक्षे', en: 'Grapes' },
    pomegranate: { hi: 'अनार', mr: 'डाळिंब', en: 'Pomegranate' },
    orange: { hi: 'संतरा', mr: 'संत्रे', en: 'Orange' },
    vegetables: { hi: 'सब्जियां', mr: 'भाजीपाला', en: 'Vegetables' },
    'mixed veg': { hi: 'मिश्रित सब्जियां', mr: 'मिश्र भाजीपाला', en: 'Mixed Veg' },
    'mixed crop': { hi: 'मिश्रित फसल', mr: 'मिश्र पीक', en: 'Mixed Crop' },
    'stored crop': { hi: 'संग्रहीत फसल', mr: 'साठवलेले पीक', en: 'Stored Crop' },
    crop: { hi: 'फसल', mr: 'पीक', en: 'Crop' },
    pulses: { hi: 'दालें', mr: 'कडधान्ये', en: 'Pulses' },
};

const STAGE_DICT = {
    planning: { hi: 'योजना', mr: 'नियोजन', en: 'Planning' },
    sowing: { hi: 'बुआई', mr: 'पेरणी', en: 'Sowing' },
    seeding: { hi: 'बुआई', mr: 'पेरणी', en: 'Seeding' },
    germination: { hi: 'अंकुरण', mr: 'उगवण', en: 'Germination' },
    vegetative: { hi: 'बढ़वार चरण', mr: 'वाढीचा टप्पा', en: 'Vegetative' },
    growing: { hi: 'बढ़वार', mr: 'वाढ सुरू', en: 'Growing' },
    flowering: { hi: 'फूल अवस्था', mr: 'फुलोरा', en: 'Flowering' },
    fruiting: { hi: 'फल अवस्था', mr: 'फळधारणा', en: 'Fruiting' },
    ripening: { hi: 'पकने का समय', mr: 'पक्वता', en: 'Ripening' },
    maturity: { hi: 'परिपक्वता', mr: 'परिपक्वता', en: 'Maturity' },
    harvest_ready: { hi: 'कटाई तैयार', mr: 'कापणीसाठी तयार', en: 'Harvest Ready' },
    'harvest ready': { hi: 'कटाई तैयार', mr: 'कापणीसाठी तयार', en: 'Harvest Ready' },
    harvested: { hi: 'कटाई पूर्ण', mr: 'कापणी पूर्ण', en: 'Harvested' },
    formation: { hi: 'गठन', mr: 'स्थापना', en: 'Formation' },
    aggregation: { hi: 'एकीकरण', mr: 'संकलन', en: 'Aggregation' },
    negotiation: { hi: 'बातचीत', mr: 'वाटाघाटी', en: 'Negotiation' },
    logistics: { hi: 'परिवहन', mr: 'वाहतूक', en: 'Logistics' },
    payment: { hi: 'भुगतान', mr: 'पेमेंट', en: 'Payment' },
    kharif: { hi: 'खरीफ', mr: 'खरीप', en: 'Kharif' },
    rabi: { hi: 'रबी', mr: 'रब्बी', en: 'Rabi' },
    zaid: { hi: 'जायद', mr: 'उन्हाळी', en: 'Zaid' },
};

const STATUS_DICT = {
    healthy: { hi: 'स्वस्थ', mr: 'निरोगी', en: 'Healthy' },
    good: { hi: 'अच्छा', mr: 'चांगले', en: 'Good' },
    optimal: { hi: 'उत्तम', mr: 'उत्तम', en: 'Optimal' },
    warning: { hi: 'चेतावनी', mr: 'इशारा', en: 'Warning' },
    at_risk: { hi: 'जोखिम में', mr: 'धोक्यात', en: 'At Risk' },
    'at risk': { hi: 'जोखिम में', mr: 'धोक्यात', en: 'At Risk' },
    critical: { hi: 'गंभीर', mr: 'गंभीर', en: 'Critical' },
    needs_attention: { hi: 'ध्यान आवश्यक', mr: 'लक्ष आवश्यक', en: 'Needs Attention' },
    'needs attention': { hi: 'ध्यान आवश्यक', mr: 'लक्ष आवश्यक', en: 'Needs Attention' },
    high: { hi: 'उच्च', mr: 'जास्त', en: 'High' },
    medium: { hi: 'मध्यम', mr: 'मध्यम', en: 'Medium' },
    low: { hi: 'कम', mr: 'कमी', en: 'Low' },
    active: { hi: 'सक्रिय', mr: 'सक्रिय', en: 'Active' },
    open: { hi: 'खुला', mr: 'खुले', en: 'Open' },
    matched: { hi: 'मिलान पूर्ण', mr: 'जुळले', en: 'Matched' },
    closed: { hi: 'बंद', mr: 'बंद', en: 'Closed' },
    requested: { hi: 'अनुरोधित', mr: 'विनंती केली', en: 'Requested' },
    approved: { hi: 'स्वीकृत', mr: 'मंजूर', en: 'Approved' },
    ongoing: { hi: 'जारी', mr: 'सुरू', en: 'Ongoing' },
    completed: { hi: 'पूर्ण', mr: 'पूर्ण', en: 'Completed' },
    cancelled: { hi: 'रद्द', mr: 'रद्द', en: 'Cancelled' },
    rising: { hi: 'बढ़ रहा', mr: 'वाढत', en: 'Rising' },
    falling: { hi: 'गिर रहा', mr: 'घसरत', en: 'Falling' },
    stable: { hi: 'स्थिर', mr: 'स्थिर', en: 'Stable' },
};

const lookupDict = (dict, raw, language = 'en') => {
    if (!raw) return '';
    const lang = language === 'hi' || language === 'mr' ? language : 'en';
    const str = String(raw).trim();
    const key = str.toLowerCase().replace(/\s+/g, ' ');
    if (dict[key]) return dict[key][lang] || dict[key].en;

    const underscoreKey = key.replace(/\s+/g, '_');
    if (dict[underscoreKey]) return dict[underscoreKey][lang] || dict[underscoreKey].en;

    // Handle parenthetical variety e.g. "Wheat (HD-2967)"
    const parenMatch = str.match(/^([^(]+?)\s*(\(.+\))$/);
    if (parenMatch) {
        const base = parenMatch[1].trim().toLowerCase();
        if (dict[base]) {
            return `${dict[base][lang] || dict[base].en} ${parenMatch[2]}`;
        }
    }

    // Handle word-level replacement for phrases like "Red Onion" or "Vegetative Stage"
    if (lang !== 'en') {
        const tokens = Object.keys(dict).sort((a, b) => b.length - a.length);
        for (const token of tokens) {
            if (token.length < 3) continue;
            const re = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            if (re.test(str)) {
                return str.replace(re, dict[token][lang]);
            }
        }
    }

    return formatLabel(str);
};

export const localizeCrop = (name, language = 'en') => lookupDict(CROP_DICT, name, language);
export const localizeStage = (stage, language = 'en') => lookupDict(STAGE_DICT, stage, language);
export const localizeStatus = (status, language = 'en') => lookupDict(STATUS_DICT, status, language);

export const KM_CHART_PALETTE = ['#4e9a3f', '#f5b726', '#3ea6db', '#e05a2b', '#b89c6f', '#c8431b'];

export const formatCompactINR = (val = 0) => {
    const n = Number(val) || 0;
    const abs = Math.abs(n);
    const sign = n < 0 ? '−' : '';
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(abs >= 1000000 ? 0 : 1)}L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
    return `${sign}₹${Math.round(abs)}`;
};

export const formatFullINR = (val = 0) => {
    const n = Number(val) || 0;
    const sign = n < 0 ? '−' : '';
    return `${sign}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
};

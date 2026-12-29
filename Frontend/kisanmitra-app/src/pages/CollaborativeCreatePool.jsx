import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/apiClient';
import ContourDivider from '../components/krishi/ContourDivider';
import { useLanguage } from '../context/LanguageContext';

const CollaborativeCreatePool = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        req_type: 'pool_land',
        land_size: '5',
        crop_pref: 'Wheat',
    });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        try {
            const response = await apiFetch('/collaborative/land-pool', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    req_type: form.req_type,
                    land_size: Number(form.land_size),
                    crop_pref: form.crop_pref,
                }),
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.detail || t('cpErrorToast'));
            }

            toast.success(t('cpCreatedToast'));
            navigate('/collaborative');
        } catch (error) {
            toast.error(error.message || t('cpErrorToast'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fade-in" style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '64px' }}>
            <button
                type="button"
                onClick={() => navigate('/collaborative')}
                className="km-btn-secondary"
                style={{ width: 'fit-content', padding: '8px 14px', fontSize: '0.82rem' }}
            >
                <ArrowLeft size={16} /> {t('cpBack')}
            </button>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                <div style={{ width: '46px', height: '46px', borderRadius: '14px', background: '#1b1510', color: '#f5b726', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Users size={22} />
                </div>
                <div>
                    <h1 style={{ margin: 0, fontSize: 'clamp(1.65rem, 2.8vw, 2.2rem)', fontWeight: 800, lineHeight: 1.05 }}>{t('cpTitle')}</h1>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>{t('cpSub')}</p>
                </div>
            </div>

            <ContourDivider />

            <section className="km-loam-plate" style={{ borderRadius: '22px', padding: '28px 26px', margin: 0 }}>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.65)' }}>
                            {t('cpReqType')}
                        </span>
                        <select
                            className="km-select-line"
                            value={form.req_type}
                            onChange={(e) => setForm({ ...form, req_type: e.target.value })}
                        >
                            <option value="pool_land">{t('cpReqPool')}</option>
                            <option value="seek_partner">{t('cpReqPartner')}</option>
                        </select>
                    </label>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '22px' }}>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.65)' }}>
                                {t('cpLandSize')}
                            </span>
                            <input
                                type="number"
                                min="0.5"
                                step="0.5"
                                className="km-input-line km-num"
                                value={form.land_size}
                                onChange={(e) => setForm({ ...form, land_size: e.target.value })}
                            />
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.65)' }}>
                                {t('cpCropPref')}
                            </span>
                            <input
                                type="text"
                                className="km-input-line"
                                value={form.crop_pref}
                                onChange={(e) => setForm({ ...form, crop_pref: e.target.value })}
                            />
                        </label>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', paddingTop: '6px' }}>
                        <button type="submit" disabled={loading} className="km-btn-brass" style={{ padding: '11px 22px' }}>
                            <Save size={17} /> {loading ? t('cpCreating') : t('cpCreateBtn')}
                        </button>
                        <button type="button" onClick={() => navigate('/collaborative')} className="km-btn-ghost-loam">
                            {t('cancel')}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
};

export default CollaborativeCreatePool;

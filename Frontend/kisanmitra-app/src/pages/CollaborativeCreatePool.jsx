import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/apiClient';

const CollaborativeCreatePool = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        req_type: 'pool_land',
        land_size: '5',
        crop_pref: 'Wheat'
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
                throw new Error(errData.detail || 'Unable to create land pool');
            }

            toast.success('Land pool created!');
            navigate('/collaborative');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fade-in" style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '80px' }}>
            <button onClick={() => navigate('/collaborative')} style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', cursor: 'pointer' }}>
                <ArrowLeft size={18} /> Back to Collaborative Farming
            </button>

            <div className="card" style={{ padding: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                    <div style={{ padding: '10px', borderRadius: '12px', backgroundColor: '#E8F5E9', color: 'var(--color-primary-green)' }}>
                        <Users size={24} />
                    </div>
                    <div>
                        <h2 style={{ margin: 0 }}>Create Land Pool</h2>
                        <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>Create a pooling request and send it to the live backend.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '20px' }}>
                    <label style={{ display: 'grid', gap: '8px' }}>
                        <span style={{ fontWeight: '700' }}>Request Type</span>
                        <select value={form.req_type} onChange={(event) => setForm({ ...form, req_type: event.target.value })} style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                            <option value="pool_land">Pool land with neighbors</option>
                            <option value="seek_partner">Seek partner for collaboration</option>
                        </select>
                    </label>

                    <label style={{ display: 'grid', gap: '8px' }}>
                        <span style={{ fontWeight: '700' }}>Land Size (acres)</span>
                        <input type="number" min="0.5" step="0.5" value={form.land_size} onChange={(event) => setForm({ ...form, land_size: event.target.value })} style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--color-border)' }} />
                    </label>

                    <label style={{ display: 'grid', gap: '8px' }}>
                        <span style={{ fontWeight: '700' }}>Crop Preference</span>
                        <input type="text" value={form.crop_pref} onChange={(event) => setForm({ ...form, crop_pref: event.target.value })} style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--color-border)' }} />
                    </label>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <button type="submit" disabled={loading} style={{ padding: '12px 20px', borderRadius: '12px', border: 'none', backgroundColor: 'var(--color-primary-green)', color: 'white', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                            <Save size={18} /> {loading ? 'Creating...' : 'Create Pool'}
                        </button>
                        <button type="button" onClick={() => navigate('/collaborative')} style={{ padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--color-border)', backgroundColor: 'white', fontWeight: '700', cursor: 'pointer' }}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CollaborativeCreatePool;

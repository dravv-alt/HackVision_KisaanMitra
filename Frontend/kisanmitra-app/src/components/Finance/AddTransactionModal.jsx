import React, { useState } from 'react';
import { X, Check, IndianRupee, Calendar, Tag } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const CATEGORIES = [
    { value: 'Seeds', labelKey: 'txCatSeeds' },
    { value: 'Fertilizers', labelKey: 'txCatFertilizers' },
    { value: 'Labor', labelKey: 'txCatLabor' },
    { value: 'Machinery', labelKey: 'txCatMachinery' },
    { value: 'Harvest', labelKey: 'txCatHarvest' },
    { value: 'Other', labelKey: 'txCatOther' },
];

const AddTransactionModal = ({ isOpen, onClose, onSave }) => {
    const { t, language } = useLanguage();
    const [formData, setFormData] = useState({
        type: 'expense',
        title: '',
        amount: '',
        category: 'Seeds',
        date: new Date().toISOString().split('T')[0],
        description: '',
    });

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const locale = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
        onSave({
            ...formData,
            id: Date.now(),
            dateFormatted: new Date(formData.date).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
        });
        onClose();
        setFormData({
            type: 'expense',
            title: '',
            amount: '',
            category: 'Seeds',
            date: new Date().toISOString().split('T')[0],
            description: '',
        });
    };

    return (
        <div className="km-sheet-backdrop" onClick={onClose}>
            <div
                className="km-sheet km-loam-plate"
                style={{ maxWidth: '460px', borderRadius: '22px', padding: '26px', margin: 0 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#f7f1e6' }}>
                        {t('txAddTitle')}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('cancel')}
                        style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '999px',
                            border: '1px solid rgba(243,236,224,0.2)',
                            background: 'rgba(243,236,224,0.06)',
                            color: '#f3ece0',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Type toggle */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '4px', borderRadius: '999px', background: 'rgba(243,236,224,0.07)' }}>
                        <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, type: 'expense' }))}
                            style={{
                                padding: '9px 12px',
                                borderRadius: '999px',
                                border: 'none',
                                cursor: 'pointer',
                                fontWeight: 700,
                                fontSize: '0.84rem',
                                background: formData.type === 'expense' ? '#c8431b' : 'transparent',
                                color: formData.type === 'expense' ? '#f7f1e6' : 'rgba(243,236,224,0.68)',
                            }}
                        >
                            {t('txExpenseOut')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, type: 'income' }))}
                            style={{
                                padding: '9px 12px',
                                borderRadius: '999px',
                                border: 'none',
                                cursor: 'pointer',
                                fontWeight: 700,
                                fontSize: '0.84rem',
                                background: formData.type === 'income' ? '#2f6f3e' : 'transparent',
                                color: formData.type === 'income' ? '#f7f1e6' : 'rgba(243,236,224,0.68)',
                            }}
                        >
                            {t('txIncomeIn')}
                        </button>
                    </div>

                    {/* Title */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Tag size={16} color="rgba(245,183,38,0.85)" />
                        <input
                            type="text"
                            name="title"
                            className="km-input-line"
                            placeholder={t('txTitlePlaceholder')}
                            value={formData.title}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {/* Amount */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <IndianRupee size={16} color="rgba(245,183,38,0.85)" />
                        <input
                            type="number"
                            name="amount"
                            min="1"
                            step="any"
                            className="km-input-line km-num"
                            placeholder={t('txAmountPlaceholder')}
                            value={formData.amount}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {/* Date & Category */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Calendar size={15} color="rgba(245,183,38,0.85)" />
                            <input
                                type="date"
                                name="date"
                                className="km-input-line km-num"
                                value={formData.date}
                                onChange={handleChange}
                            />
                        </div>
                        <select
                            name="category"
                            className="km-select-line"
                            value={formData.category}
                            onChange={handleChange}
                        >
                            {CATEGORIES.map((c) => (
                                <option key={c.value} value={c.value}>{t(c.labelKey)}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                        <button type="submit" className="km-btn-brass" style={{ flex: 1, padding: '12px 18px' }}>
                            <Check size={17} /> {t('txSaveBtn')}
                        </button>
                        <button type="button" className="km-btn-ghost-loam" onClick={onClose}>
                            {t('cancel')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddTransactionModal;

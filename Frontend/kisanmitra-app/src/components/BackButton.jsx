import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BackButton = ({ fallbackTo = '/dashboard', className = '', ariaLabel = 'Go back' }) => {
    const navigate = useNavigate();

    const handleBack = () => {
        const hasHistory = typeof window !== 'undefined'
            && window.history?.state
            && typeof window.history.state.idx === 'number'
            && window.history.state.idx > 0;

        if (hasHistory) {
            navigate(-1);
            return;
        }

        navigate(fallbackTo, { replace: true });
    };

    return (
        <button
            type="button"
            onClick={handleBack}
            aria-label={ariaLabel}
            title={ariaLabel}
            className={`inline-flex items-center justify-center rounded-lg transition-colors ${className}`.trim()}
        >
            <ArrowLeft size={18} />
        </button>
    );
};

export default BackButton;
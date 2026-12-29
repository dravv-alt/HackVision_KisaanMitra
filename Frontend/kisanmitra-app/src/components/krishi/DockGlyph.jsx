import React from 'react';

const DockGlyph = ({ kind }) => {
    switch (kind) {
        case 'dashboard':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="11" y="2.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="2.5" y="11" width="15" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
                </svg>
            );
        case 'farm':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <line x1="2.5" y1="16.5" x2="17.5" y2="16.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <line x1="10" y1="16.5" x2="10" y2="5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <path d="M10 11 C6 10.5 4.8 7.5 5.5 5.5 C7.8 6 9.3 8 10 11Z" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M10 9 C14 8.5 15.2 5.5 14.5 3.5 C12.2 4 10.7 6 10 9Z" stroke="currentColor" strokeWidth="1.5" />
                </svg>
            );
        case 'collaborative':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="7" cy="7.5" r="2.6" stroke="currentColor" strokeWidth="1.6" />
                    <circle cx="13.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M3 16c.5-2.6 2-4 4-4s3.5 1.4 4 4M11.5 16c.3-1.8 1.3-2.8 2.8-2.8 1.3 0 2.3.9 2.7 2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );
        case 'inventory':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M3.5 6.8 10 3.2l6.5 3.6v6.4L10 16.8l-6.5-3.6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M3.5 6.8 10 10.4l6.5-3.6M10 10.4v6.4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
            );
        case 'finance':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <rect x="4" y="2.8" width="12" height="14.4" rx="1.8" stroke="currentColor" strokeWidth="1.7" />
                    <line x1="7" y1="7" x2="13" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="7" y1="10.5" x2="13" y2="10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="7" y1="14" x2="10.5" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );
        case 'schemes':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M3 8.5 10 3.5l7 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    <line x1="5" y1="8.8" x2="5" y2="15" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="10" y1="8.8" x2="10" y2="15" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="15" y1="8.8" x2="15" y2="15" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="2.8" y1="16.2" x2="17.2" y2="16.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
            );
        case 'alerts':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M10 3a4.5 4.5 0 0 0-4.5 4.5v3.2L4 13.5h12l-1.5-2.8V7.5A4.5 4.5 0 0 0 10 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M8.2 15.8a2 2 0 0 0 3.6 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            );
        default:
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="10" cy="10" r="6" stroke="currentColor" strokeWidth="1.6" />
                </svg>
            );
    }
};

export default DockGlyph;

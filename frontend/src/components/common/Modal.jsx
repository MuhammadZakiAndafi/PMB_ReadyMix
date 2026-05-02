import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Premium Modal Component
 * @param {boolean} show - Toggle visibility
 * @param {function} onClose - Function to call on close
 * @param {string} title - Modal title
 * @param {string} subtitle - Optional subtitle
 * @param {React.ReactNode} children - Modal body content
 * @param {React.ReactNode} footer - Optional footer actions
 * @param {string} maxWidth - Max width of the modal (default: 500px)
 * @param {React.ReactNode} icon - Optional icon for the header
 * @param {string} accentColor - Color for the header icon/gradient (default: #3b82f6)
 */
export default function Modal({
    show,
    onClose,
    title,
    subtitle,
    children,
    footer,
    maxWidth = '500px',
    icon: Icon,
    accentColor = '#3b82f6'
}) {
    // Lock scroll when modal is open
    useEffect(() => {
        if (show) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [show]);

    if (!show) return null;

    const handleOverlayClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div 
            style={{ 
                position: 'fixed', 
                inset: 0, 
                background: 'rgba(15, 23, 42, 0.7)', 
                zIndex: 1000, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                padding: '20px',
                animation: 'modalFadeIn 0.3s ease-out'
            }}
            onClick={handleOverlayClick}
        >
            <style>{`
                @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes modalSlideIn { 
                    from { opacity: 0; transform: scale(0.95) translateY(20px); } 
                    to { opacity: 1; transform: scale(1) translateY(0); } 
                }
            `}</style>

            <div 
                style={{ 
                    background: '#fff', 
                    borderRadius: '24px', 
                    boxShadow: '0 30px 80px rgba(0,0,0,0.25)', 
                    width: '100%', 
                    maxWidth: maxWidth, 
                    overflow: 'hidden', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    maxHeight: '90vh', 
                    animation: 'modalSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    position: 'relative'
                }}
            >
                {/* Header */}
                <div style={{ 
                    background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`, 
                    padding: '24px 28px', 
                    position: 'relative', 
                    flexShrink: 0 
                }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'rgba(255,255,255,0.1)' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            {Icon && (
                                <div style={{ 
                                    width: '40px', 
                                    height: '40px', 
                                    borderRadius: '12px', 
                                    background: 'rgba(255,255,255,0.15)', 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'center',
                                    border: '1px solid rgba(255,255,255,0.2)'
                                }}>
                                    <Icon size={20} color="#fff" />
                                </div>
                            )}
                            <div>
                                <h3 style={{ fontSize: '20px', fontWeight: 900, color: '#fff', margin: 0, letterSpacing: '-0.5px' }}>{title}</h3>
                                {subtitle && <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)', margin: '4px 0 0 0' }}>{subtitle}</p>}
                            </div>
                        </div>
                        <button 
                            onClick={onClose}
                            style={{ 
                                background: 'rgba(255,255,255,0.1)', 
                                border: 'none', 
                                borderRadius: '10px', 
                                padding: '8px', 
                                cursor: 'pointer', 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'center',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                        >
                            <X size={18} color="#fff" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="custom-scrollbar" style={{ padding: '32px 28px', overflowY: 'auto', flex: 1 }}>
                    {children}
                </div>

                {/* Footer */}
                {footer && (
                    <div style={{ 
                        padding: '20px 28px', 
                        background: '#f8fafc', 
                        borderTop: '1px solid #f1f5f9', 
                        display: 'flex', 
                        gap: '12px', 
                        justifyContent: 'flex-end',
                        flexShrink: 0
                    }}>
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

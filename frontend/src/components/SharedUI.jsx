import React from 'react';

export function SectionHeader({ icon: Icon, title, color = '#3b82f6' }) {
    return (
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            {Icon && <Icon size={18} color={color} />}
            <h2 style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', margin: 0 }}>{title}</h2>
        </div>
    );
}

export function Card({ children, style = {}, hover = true }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.02)', ...style }}>
            {children}
        </div>
    );
}

export function StatusBadge({ status }) {
    const map = {
        menunggu_survei:          { bg: '#f5f3ff', border: '#c4b5fd', text: '#7c3aed', label: 'Menunggu Survei'         },
        menunggu_pembayaran:      { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Pembayaran'    },
        review_pembayaran:        { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Verifikasi Pembayaran'  },
        antrian_produksi:         { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Antrean Produksi'       },
        sedang_produksi:          { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Sedang Diproduksi'      },
        sedang_kirim:             { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Sedang Dikirim'         },
        menunggu_pelunasan:       { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Pelunasan'     },
        review_pelunasan:         { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Verifikasi Pelunasan'   },
        menunggu_konfirmasi_selesai: { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Verif. Selesai'       },
        selesai:                  { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Selesai'                },
        dibatalkan:               { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'Dibatalkan'             },
        // Tagihan Kolektif
        draft:                    { bg: '#f8fafc', border: '#e2e8f0', text: '#64748b', label: 'Draft'                  },
        lunas:                    { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Lunas'                  },
    };
    const sc = map[status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#475569', label: status?.replace(/_/g,' ') || '-' };
    return (
        <span style={{ fontSize: '11px', fontWeight: 700, background: sc.bg, border: `1px solid ${sc.border}`, color: sc.text, borderRadius: '100px', padding: '4px 10px', whiteSpace: 'nowrap' }}>
            {sc.label}
        </span>
    );
}

import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Settings, Save, RefreshCw, AlertTriangle } from 'lucide-react';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', ...style }}>{children}</div>
    );
}

export default function SystemParams() {
    const [params, setParams]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving]   = useState(null);
    const [localValues, setLocalValues] = useState({});

    useEffect(() => { fetchParams(); }, []);

    const fetchParams = async () => {
        setLoading(true);
        try {
            const res = await api.get('/superadmin/parameter');
            setParams(res.data);
            const vals = {};
            res.data.forEach(p => { vals[p.kunci] = p.nilai; });
            setLocalValues(vals);
        } catch { console.error('Gagal memuat parameter'); }
        finally { setLoading(false); }
    };

    const handleSave = async (key) => {
        setSaving(key);
        try {
            await api.put(`/superadmin/parameter/${key}`, { nilai: localValues[key] });
            fetchParams();
        } catch { alert('Gagal menyimpan parameter'); }
        finally { setSaving(null); }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#ef4444', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat parameter sistem...</span>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Parameter Sistem</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Pengaturan koefisien inti operasional bisnis PMB</p>
                </div>
                <button onClick={fetchParams} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                    <RefreshCw size={13} /> Refresh
                </button>
            </div>

            {/* Warning */}
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderLeft: '4px solid #ef4444', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <AlertTriangle size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: '1px' }} />
                <p style={{ fontSize: '13px', color: '#991b1b', fontWeight: 600, lineHeight: 1.5 }}>
                    Perubahan parameter sistem akan langsung mempengaruhi kalkulasi harga dan operasional. Pastikan nilai yang dimasukkan sudah benar sebelum menyimpan.
                </p>
            </div>

            {/* Params */}
            <Panel>
                <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', background: '#fafafa', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Settings size={16} color="#ef4444" />
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Tabel Variabel Sistem</span>
                    <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '100px', padding: '2px 10px' }}>{params.length} parameter</span>
                </div>
                <div style={{ padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {params.map(p => (
                        <div key={p.kunci} style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', padding: '16px 18px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', transition: 'all 0.2s' }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.05)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = 'none'; }}>
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '3px' }}>{p.keterangan || p.kunci}</div>
                                <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8', background: '#f1f5f9', borderRadius: '5px', padding: '2px 8px', display: 'inline-block' }}>{p.kunci}</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <input type="text" value={localValues[p.kunci] ?? p.nilai}
                                    onChange={e => setLocalValues(v => ({ ...v, [p.kunci]: e.target.value }))}
                                    style={{ width: '140px', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '9px 14px', fontSize: '14px', fontWeight: 800, color: '#0f172a', outline: 'none', fontFamily: "'Outfit',sans-serif", transition: 'border-color 0.2s', textAlign: 'right' }}
                                    onFocus={e => e.target.style.borderColor = '#f59e0b'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                                <button onClick={() => handleSave(p.kunci)} disabled={saving === p.kunci}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: saving === p.kunci ? '#f8fafc' : 'linear-gradient(135deg,#ef4444,#dc2626)', border: 'none', borderRadius: '10px', padding: '9px 16px', cursor: saving === p.kunci ? 'not-allowed' : 'pointer', fontSize: '12px', fontWeight: 800, color: saving === p.kunci ? '#94a3b8' : '#fff', boxShadow: saving === p.kunci ? 'none' : '0 4px 12px rgba(239,68,68,0.2)', transition: 'all 0.2s' }}>
                                    <Save size={13} /> {saving === p.kunci ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </div>
                    ))}
                    {params.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', fontSize: '13px', fontWeight: 600, border: '1px dashed #e2e8f0', borderRadius: '12px' }}>
                            Tidak ada parameter yang tersedia.
                        </div>
                    )}
                </div>
            </Panel>
        </div>
    );
}

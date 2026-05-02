import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Package, Plus, Edit2, Calculator, Info, RefreshCw, CheckCircle2 } from 'lucide-react';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >{children}</div>
    );
}

const inputStyle = {
    width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px',
    padding: '9px 12px', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none',
    boxSizing: 'border-box', fontFamily: "'Outfit',sans-serif", transition: 'border-color 0.2s',
};

export default function ConcreteGrades() {
    const [grades, setGrades]     = useState([]);
    const [loading, setLoading]   = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData]  = useState({ kode: '', harga_per_m3: '', deskripsi: '', resep_semen_kg: '', resep_pasir_kg: '', resep_split_kg: '', resep_obat_liter: '', resep_air_liter: '', aktif: 1 });
    const [simVolume, setSimVolume] = useState('');
    const [simResult, setSimResult] = useState(null);

    useEffect(() => { fetchGrades(); }, []);

    const fetchGrades = async () => {
        setLoading(true);
        try { const res = await api.get('/superadmin/mutu-beton'); setGrades(res.data); }
        catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (formData.kode && grades.find(g => g.kode === formData.kode && g.id === formData.id)) {
                // Update: gunakan kode sebagai identifier (sesuai backend route /mutu-beton/:kode)
                await api.put(`/superadmin/mutu-beton/${formData.kode}`, formData);
            } else {
                await api.post('/superadmin/mutu-beton', formData);
            }
            fetchGrades(); setIsEditing(false);
            setFormData({ kode: '', harga_per_m3: '', deskripsi: '', resep_semen_kg: '', resep_pasir_kg: '', resep_split_kg: '', resep_obat_liter: '', resep_air_liter: '', aktif: 1 });
        } catch (err) { alert(err.response?.data?.message || 'Gagal menyimpan Mutu Beton'); }
    };

    const handleSimulasi = (grade) => {
        if (!simVolume || isNaN(simVolume) || simVolume <= 0) return;
        setSimResult({
            gradeName: grade.kode,
            cement:    (grade.resep_semen_kg    * simVolume).toFixed(2),
            sand:      (grade.resep_pasir_kg      * simVolume).toFixed(2),
            split:     (grade.resep_split_kg     * simVolume).toFixed(2),
            chemical:  (grade.resep_obat_liter * simVolume).toFixed(2),
            water:     (grade.resep_air_liter  * simVolume).toFixed(2),
            cost:      (grade.harga_per_m3 * simVolume).toLocaleString('id-ID'),
        });
    };

    const F = ({ label, k, type = 'number', disabled = false }) => (
        <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '5px' }}>{label}</label>
            <input type={type} step="0.01" required={type === 'number'} disabled={disabled} value={formData[k]}
                onChange={e => setFormData({ ...formData, [k]: e.target.value })}
                style={{ ...inputStyle, background: disabled ? '#f1f5f9' : '#f8fafc', cursor: disabled ? 'not-allowed' : 'text' }}
                onFocus={e => { if (!disabled) e.target.style.borderColor = '#f59e0b'; }}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Manajemen Mutu & Resep Beton</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Kelola daftar mutu, harga jual, dan komposisi campuran per m³</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={fetchGrades} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={() => { setIsEditing(true); setFormData({ kode: '', harga_per_m3: '', deskripsi: '', resep_semen_kg: '', resep_pasir_kg: '', resep_split_kg: '', resep_obat_liter: '', resep_air_liter: '', aktif: 1 }); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#0f172a,#1a2744)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#f59e0b', boxShadow: '0 4px 12px rgba(15,23,42,0.2)' }}>
                        <Plus size={14} /> Tambah Mutu Baru
                    </button>
                </div>
            </div>

            {/* Form */}
            {isEditing && (
                <Panel style={{ border: '1.5px solid rgba(245,158,11,0.3)' }}>
                    <div style={{ padding: '14px 22px', borderBottom: '1px solid #f1f5f9', background: '#fffbeb' }}>
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{formData.id ? 'Edit Mutu Beton' : 'Tambah Mutu Baru'}</span>
                    </div>
                    <div style={{ padding: '20px 22px' }}>
                        <form onSubmit={handleSave}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '14px', marginBottom: '16px' }}>
                                <F label="Kode Mutu (K-300)" k="kode" type="text" disabled={!!formData.id} />
                                <F label="Harga per m³ (Rp)" k="harga_per_m3" />
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '5px' }}>Status</label>
                                    <select value={formData.aktif} onChange={e => setFormData({ ...formData, aktif: parseInt(e.target.value) })}
                                        style={{ ...inputStyle, cursor: 'pointer', appearance: 'none' }}>
                                        <option value={1}>Aktif (Bisa Dipesan)</option>
                                        <option value={0}>Nonaktif</option>
                                    </select>
                                </div>
                            </div>
                            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '14px 16px', marginBottom: '14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 800, color: '#1d4ed8', marginBottom: '10px', textTransform: 'uppercase' }}>
                                    <Calculator size={14} /> Komposisi Resep per 1 m³
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))', gap: '10px' }}>
                                    {[
                                        { label: 'Semen (Kg)', k: 'resep_semen_kg' },
                                        { label: 'Pasir (Kg)', k: 'resep_pasir_kg' },
                                        { label: 'Split (Kg)', k: 'resep_split_kg' },
                                        { label: 'Air (Liter)', k: 'resep_air_liter' },
                                        { label: 'Obat (Liter)', k: 'resep_obat_liter' },
                                    ].map(f => <F key={f.k} label={f.label} k={f.k} />)}
                                </div>
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '5px' }}>Deskripsi / Peruntukan</label>
                                <input type="text" value={formData.deskripsi} onChange={e => setFormData({ ...formData, deskripsi: e.target.value })} style={inputStyle} placeholder="Misal: Untuk pondasi dan balok beton bertulang" onFocus={e => e.target.style.borderColor = '#f59e0b'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                <button type="button" onClick={() => setIsEditing(false)} style={{ padding: '10px 20px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#64748b' }}>Batal</button>
                                <button type="submit" style={{ padding: '10px 24px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>Simpan ke Database</button>
                            </div>
                        </form>
                    </div>
                </Panel>
            )}

            {/* Main grid: grades list + calculator */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '20px', alignItems: 'start' }}>

                {/* Grades list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {loading ? <Panel><div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>Memuat data mutu beton...</div></Panel>
                    : grades.length === 0 ? <Panel><div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontWeight: 700 }}>Belum ada data mutu beton. Klik "Tambah Mutu Baru" untuk menambahkan.</div></Panel>
                    : grades.map(g => (
                        <Panel key={g.id} style={{ opacity: g.aktif ? 1 : 0.6 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #f1f5f9', background: '#fafafa' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>{g.kode}</span>
                                    {!g.aktif && <span style={{ fontSize: '10px', fontWeight: 800, background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', borderRadius: '100px', padding: '2px 8px' }}>Nonaktif</span>}
                                    {g.aktif && <CheckCircle2 size={14} color="#10b981" />}
                                </div>
                                <button onClick={() => { setIsEditing(true); setFormData(g); }}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#475569', transition: 'all 0.2s' }}
                                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                                    <Edit2 size={11} /> Edit
                                </button>
                            </div>
                            <div style={{ padding: '14px 18px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
                                <div>
                                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Harga / m³</div>
                                    <div style={{ fontSize: '14px', fontWeight: 900, color: '#10b981' }}>Rp {Number(g.harga_per_m3).toLocaleString('id-ID')}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Semen/m³</div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{g.resep_semen_kg} Kg</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Pasir / Split</div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{g.resep_pasir_kg} / {g.resep_split_kg} Kg</div>
                                </div>
                                <div>
                                    <button onClick={() => { setSimResult(null); handleSimulasi(g); }} disabled={!simVolume}
                                        style={{ width: '100%', background: simVolume ? '#eff6ff' : '#f1f5f9', border: `1px solid ${simVolume ? '#bfdbfe' : '#e2e8f0'}`, borderRadius: '9px', padding: '8px', cursor: simVolume ? 'pointer' : 'not-allowed', fontSize: '11px', fontWeight: 800, color: simVolume ? '#2563eb' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', transition: 'all 0.2s', height: '100%', minHeight: '40px' }}>
                                        <Calculator size={12} /> Hitung
                                    </button>
                                </div>
                            </div>
                        </Panel>
                    ))}
                </div>

                {/* Calculator sticky */}
                <div style={{ position: 'sticky', top: '24px' }}>
                    <Panel>
                        <div style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', background: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Calculator size={16} color="#f59e0b" />
                            <span style={{ fontSize: '14px', fontWeight: 800, color: '#fff' }}>Simulasi Material</span>
                        </div>
                        <div style={{ padding: '16px 18px' }}>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>Volume Tes (m³)</label>
                            <input type="number" value={simVolume} onChange={e => { setSimVolume(e.target.value); setSimResult(null); }} placeholder="Contoh: 10"
                                style={{ ...inputStyle, fontSize: '16px', fontWeight: 800, marginBottom: '8px' }}
                                onFocus={e => e.target.style.borderColor = '#f59e0b'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#94a3b8', marginBottom: '12px' }}>
                                <Info size={11} /> Klik "Hitung" pada baris mutu di kiri
                            </div>

                            {simResult ? (
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: '3px solid #f59e0b', borderRadius: '10px', padding: '14px', animation: 'fadeUp 0.3s ease-out' }}>
                                    <div style={{ fontSize: '12px', fontWeight: 800, color: '#d97706', textTransform: 'uppercase', marginBottom: '10px' }}>Hasil: {simResult.gradeName}</div>
                                    {[
                                        { label: 'Semen', value: `${simResult.cement} Kg` },
                                        { label: 'Pasir', value: `${simResult.sand} Kg` },
                                        { label: 'Split', value: `${simResult.split} Kg` },
                                        { label: 'Air', value: `${simResult.water} L` },
                                        { label: 'Obat', value: `${simResult.chemical} L` },
                                    ].map(row => (
                                        <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                                            <span style={{ color: '#64748b' }}>{row.label}</span>
                                            <span style={{ fontWeight: 800, color: '#0f172a' }}>{row.value}</span>
                                        </div>
                                    ))}
                                    <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e2e8f0', textAlign: 'right' }}>
                                        <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '2px' }}>Nilai Jual Kotor</div>
                                        <div style={{ fontSize: '18px', fontWeight: 900, color: '#10b981' }}>Rp {simResult.cost}</div>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8', fontSize: '13px', fontWeight: 600, background: '#f8fafc', borderRadius: '10px', border: '1px dashed #e2e8f0' }}>
                                    Belum ada hasil kalkulasi
                                </div>
                            )}
                        </div>
                    </Panel>
                </div>
            </div>
        </div>
    );
}

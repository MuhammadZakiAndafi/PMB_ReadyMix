import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { Truck, Plus, Activity, CheckCircle2, UserCircle, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', ...style }}>{children}</div>
    );
}

const inputStyle = {
    width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px',
    padding: '10px 14px', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none',
    boxSizing: 'border-box', fontFamily: "'Outfit',sans-serif", transition: 'border-color 0.2s',
};

export default function ManageVehicles() {
    const [vehicles, setVehicles]           = useState([]);
    const [loading, setLoading]             = useState(true);
    const [isAdding, setIsAdding]           = useState(false);
    const [plateNumber, setPlateNumber]     = useState('');
    const [type, setType]                   = useState('mixer');
    const [capacity, setCapacity]           = useState('7.0');
    const [driverName, setDriverName]       = useState('');

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        setLoading(true);
        try { const res = await api.get('/vehicles'); setVehicles(res.data); }
        catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleAddVehicle = async (e) => {
        e.preventDefault();
        try {
            await api.post('/vehicles', { no_polisi: plateNumber, jenis: type, kapasitas_m3: parseFloat(capacity), nama_pengemudi: driverName || null });
            Swal.fire('Berhasil!', 'Unit kendaraan berhasil didaftarkan.', 'success');
            setIsAdding(false); setPlateNumber(''); setDriverName('');
            fetchData();
        } catch (err) {
            Swal.fire('Gagal', err.response?.data?.message || 'Gagal mendaftarkan unit.', 'error');
        }
    };

    const handleStatusToggle = async (no_polisi, currentStatus) => {
        const newStatus = currentStatus !== 'servis' ? 'servis' : 'siaga';
        const { isConfirmed } = await Swal.fire({
            title: 'Ubah Status Unit?',
            text: `Set status menjadi: ${newStatus === 'servis' ? 'Maintenance' : 'Aktif / Siap Jalan'}?`,
            icon: 'question', showCancelButton: true, confirmButtonColor: '#f59e0b', confirmButtonText: 'Ya, Ubah',
        });
        if (!isConfirmed) return;
        try {
            await api.put(`/vehicles/${no_polisi}/status`, { status: newStatus }); fetchData();
        } catch { Swal.fire('Gagal', 'Sistem menolak pembaruan status.', 'error'); }
    };

    const activeCount  = vehicles.filter(v => v.status !== 'servis').length;
    const maintCount   = vehicles.filter(v => v.status === 'servis').length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Manajemen Armada Kendaraan</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Inventaris Truk Mixer dan status operasional lapangan</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={fetchData} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={() => setIsAdding(v => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#0f172a,#1a2744)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#f59e0b', boxShadow: '0 4px 12px rgba(15,23,42,0.2)', transition: 'all 0.2s' }}>
                        <Plus size={14} /> Tambah Truk Baru
                    </button>
                </div>
            </div>

            {/* Metric Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                {[
                    { icon: CheckCircle2, label: 'Aktif / Siap',  value: `${activeCount} Unit`, color: '#10b981' },
                    { icon: Activity,    label: 'Maintenance',    value: `${maintCount} Unit`,  color: '#f59e0b' },
                ].map(m => (
                    <Panel key={m.label}>
                        <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${m.color}12`, border: `1px solid ${m.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <m.icon size={20} color={m.color} />
                            </div>
                            <div>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>{m.label}</div>
                                <div style={{ fontSize: '22px', fontWeight: 900, color: '#0f172a' }}>{m.value}</div>
                            </div>
                        </div>
                    </Panel>
                ))}
            </div>

            {/* Add Form */}
            {isAdding && (
                <Panel style={{ border: '1.5px solid rgba(245,158,11,0.3)' }}>
                    <div style={{ padding: '14px 22px', borderBottom: '1px solid #f1f5f9', background: '#fffbeb', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Truck size={16} color="#d97706" />
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>Daftarkan Unit Truk Baru</span>
                    </div>
                    <div style={{ padding: '20px 22px' }}>
                        <form onSubmit={handleAddVehicle}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                                {[
                                    { label: 'Nomor Polisi (Plat)', value: plateNumber, onChange: e => setPlateNumber(e.target.value.toUpperCase()), required: true, placeholder: 'BA 1122 XY' },
                                    { label: 'Klasifikasi Armada', value: type, onChange: e => setType(e.target.value), required: true, isSelect: true },
                                    { label: 'Kapasitas Muat (m³)', value: capacity, onChange: e => setCapacity(e.target.value), required: true, type: 'number', step: '0.5', placeholder: '7.0' },
                                    { label: 'Nama Supir Tetap (Opsional)', value: driverName, onChange: e => setDriverName(e.target.value), required: false, placeholder: 'Pak Budi' },
                                ].map(f => (
                                    <div key={f.label}>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>{f.label}</label>
                                        {f.isSelect ? (
                                            <select required={f.required} value={f.value} onChange={f.onChange} style={inputStyle}>
                                                <option value="mixer">Truk Mixer</option>
                                                <option value="pompa">Truk Pompa</option>
                                            </select>
                                        ) : (
                                            <input type={f.type || 'text'} step={f.step} required={f.required} value={f.value} onChange={f.onChange} placeholder={f.placeholder}
                                                style={inputStyle} onFocus={e => e.target.style.borderColor = '#f59e0b'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                                        )}
                                    </div>
                                ))}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                <button type="button" onClick={() => setIsAdding(false)} style={{ padding: '10px 20px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#64748b' }}>Batal</button>
                                <button type="submit" style={{ padding: '10px 24px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>Registrasi Unit</button>
                            </div>
                        </form>
                    </div>
                </Panel>
            )}

            {/* Vehicles Table */}
            <Panel>
                <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', background: '#fafafa', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Truck size={16} color="#f59e0b" />
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Inventaris Armada</span>
                    <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '100px', padding: '2px 10px' }}>{vehicles.length} unit</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    {loading ? (
                        <div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>Memuat data armada...</div>
                    ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                            <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                    {['Nomor Plat', 'Spesifikasi', 'Supir', 'Status', 'Tindakan'].map(h => (
                                        <th key={h} style={{ padding: '12px 18px', textAlign: h === 'Tindakan' ? 'right' : 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {vehicles.map(v => (
                                    <tr key={v.no_polisi} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '14px 18px' }}>
                                            <span style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '4px 12px', letterSpacing: '1px' }}>{v.no_polisi}</span>
                                        </td>
                                        <td style={{ padding: '14px 18px' }}>
                                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', textTransform: 'capitalize' }}>{v.jenis}</div>
                                            <div style={{ fontSize: '13px', fontWeight: 900, color: '#f59e0b' }}>{v.kapasitas_m3} m³</div>
                                        </td>
                                        <td style={{ padding: '14px 18px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: v.nama_pengemudi ? '#475569' : '#94a3b8', fontWeight: v.nama_pengemudi ? 700 : 400 }}>
                                                <UserCircle size={14} color={v.nama_pengemudi ? '#94a3b8' : '#e2e8f0'} />
                                                {v.nama_pengemudi || 'Belum Ada'}
                                            </div>
                                        </td>
                                        <td style={{ padding: '14px 18px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 700, background: v.status !== 'servis' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${v.status !== 'servis' ? '#86efac' : '#fca5a5'}`, color: v.status !== 'servis' ? '#16a34a' : '#dc2626', borderRadius: '100px', padding: '3px 10px' }}>
                                                {v.status === 'siaga' ? 'Siaga' : (v.status === 'bertugas' ? 'Bertugas' : 'Maintenance')}
                                            </span>
                                        </td>
                                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                                            <button onClick={() => handleStatusToggle(v.no_polisi, v.status)}
                                                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f8fafc', border: `1px solid ${v.status !== 'servis' ? '#fca5a5' : '#86efac'}`, borderRadius: '9px', padding: '7px 14px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: v.status !== 'servis' ? '#dc2626' : '#16a34a', transition: 'all 0.2s' }}>
                                                {v.status !== 'servis' ? 'Tandai Rusak' : 'Tandai Selesai'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </Panel>
        </div>
    );
}

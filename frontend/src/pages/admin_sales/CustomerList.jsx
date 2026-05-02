import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { exportToExcel, formatRupiah } from '../../utils/exportExcel';
import { Users, Search, MapPin, Phone, Building, Mail, Eye, RefreshCw, ShoppingBag, Edit2, Save, X, User, FileText, DownloadCloud, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import Modal from '../../components/common/Modal';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

// Badge tipe pelanggan
const TipeBadge = ({ tipe }) => {
    const isPT = tipe === 'perusahaan';
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 700,
            background: isPT ? '#eff6ff' : '#f0fdf4', border: `1px solid ${isPT ? '#bfdbfe' : '#86efac'}`,
            color: isPT ? '#2563eb' : '#16a34a', borderRadius: '6px', padding: '2px 7px', whiteSpace: 'nowrap' }}>
            {isPT ? <Building size={9} /> : <User size={9} />}
            {isPT ? 'Perusahaan' : 'Perorangan'}
        </span>
    );
};

const S_STATUS = {
    selesai:            { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Selesai' },
    sedang_kirim:       { bg: '#ecfdf5', border: '#6ee7b7', text: '#059669', label: 'Dikirim' },
    menunggu_pembayaran:{ bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Bayar' },
    dibatalkan:         { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'Dibatalkan' },
};
const StatusBadge = ({ status }) => {
    const s = S_STATUS[status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#64748b', label: status?.replace(/_/g, ' ') };
    return <span style={{ fontSize: '11px', fontWeight: 700, background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: '100px', padding: '2px 9px', whiteSpace: 'nowrap' }}>{s.label}</span>;
};

export default function CustomerList() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading]     = useState(true);
    const [search, setSearch]       = useState('');
    const [filterTipe, setFilterTipe] = useState(''); // '' | 'perorangan' | 'perusahaan'
    const [selected, setSelected]   = useState(null);
    const [editing, setEditing]     = useState(false);
    const [editForm, setEditForm]   = useState({ nama: '', tipe: 'perorangan', nama_perusahaan: '', email: '' });
    const [saving, setSaving]       = useState(false);
    const [rekap, setRekap]         = useState(null);
    const [rekapLoading, setRekapLoading] = useState(false);
    const fmt = v => `Rp ${Number(v || 0).toLocaleString('id-ID')}`;

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            let url = '/pelanggan';
            const params = [];
            if (search) params.push(`q=${encodeURIComponent(search)}`);
            if (filterTipe) params.push(`tipe=${filterTipe}`);
            if (params.length) url += '?' + params.join('&');
            const res = await api.get(url);
            setCustomers(res.data || []);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchCustomers(); }, []);

    const openDetail = async (id) => {
        try {
            Swal.fire({ title: 'Memuat...', didOpen: () => Swal.showLoading() });
            const res = await api.get(`/pelanggan/${id}`);
            Swal.close();
            setSelected(res.data);
            setEditing(false);
        } catch { Swal.fire('Error', 'Gagal memuat data pelanggan', 'error'); }
    };

    const startEdit = () => {
        setEditForm({ nama: selected.nama, tipe: selected.tipe || 'perorangan', nama_perusahaan: selected.nama_perusahaan || '', email: selected.email || '' });
        setEditing(true);
    };

    const saveEdit = async () => {
        if (!editForm.nama.trim()) return Swal.fire('Error', 'Nama tidak boleh kosong', 'error');
        setSaving(true);
        try {
            await api.put(`/pelanggan/${selected.id}`, editForm);
            const res = await api.get(`/pelanggan/${selected.id}`);
            setSelected(res.data);
            setEditing(false);
            fetchCustomers();
            Swal.fire({ icon: 'success', title: 'Tersimpan!', timer: 1200, showConfirmButton: false });
        } catch { Swal.fire('Error', 'Gagal menyimpan data', 'error'); }
        finally { setSaving(false); }
    };

    const handleSearch = (e) => { e.preventDefault(); fetchCustomers(); };

    const openRekap = async (id) => {
        setRekap(null);
        setRekapLoading(true);
        try {
            const res = await api.get(`/pelanggan/${id}/rekap`);
            setRekap(res.data);
        } catch { Swal.fire('Error', 'Gagal memuat rekap', 'error'); }
        finally { setRekapLoading(false); }
    };

    const exportRekap = () => {
        if (!rekap) return;
        const pel = rekap.pelanggan;
        const nama = (pel.tipe === 'perusahaan' && pel.nama_perusahaan) ? pel.nama_perusahaan : pel.nama;
        exportToExcel(rekap.pesanan, [
            { header: 'ID Pesanan', key: 'id' },
            { header: 'Proyek', key: 'nama_proyek' },
            { header: 'Lokasi', key: 'nama_lokasi' },
            { header: 'Mutu', key: 'kode_mutu' },
            { header: 'Volume (m3)', key: 'volume_m3' },
            { header: 'Status', key: 'status', formatter: v => v.replace(/_/g,' ').toUpperCase() },
            { header: 'Nilai Order', key: 'nilai_order', formatter: v => formatRupiah(v) },
            { header: 'Terbayar', key: 'total_terbayar', formatter: v => formatRupiah(v) },
            { header: 'Piutang', key: 'piutang', formatter: v => formatRupiah(v) },
            { header: 'Tanggal', key: 'dibuat_pada', formatter: v => new Date(v).toLocaleDateString('id-ID') },
        ], `Rekap_${nama.replace(/\s+/g,'_')}`, 'Statement');
    };

    return (
        <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Data Pelanggan</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>{customers.length} pelanggan terdaftar</p>
                </div>
                <button onClick={fetchCustomers} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                    <RefreshCw size={13} /> Refresh
                </button>
            </div>

            {/* Layout: list + detail */}
            <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 380px' : '1fr', gap: '20px', alignItems: 'start' }}>

                {/* LEFT: daftar pelanggan */}
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                    {/* Search + Filter */}
                    <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: '180px', display: 'flex', alignItems: 'center', gap: '8px', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '9px 14px' }}>
                            <Search size={14} color="#94a3b8" />
                            <input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSearch(e)}
                                placeholder="Cari nama, no HP, perusahaan..."
                                style={{ flex: 1, border: 'none', background: 'transparent', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none' }}
                            />
                        </div>
                        {/* Filter tipe */}
                        <select value={filterTipe} onChange={e => { setFilterTipe(e.target.value); }}
                            style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '9px 14px', fontSize: '12px', fontWeight: 700, color: '#475569', outline: 'none', cursor: 'pointer' }}>
                            <option value="">Semua Tipe</option>
                            <option value="perorangan">Perorangan</option>
                            <option value="perusahaan">Perusahaan</option>
                        </select>
                        <button onClick={handleSearch} style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>Cari</button>
                    </div>

                    {loading ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px', gap: '12px' }}>
                            <div style={{ width: '28px', height: '28px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
                            <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 600 }}>Memuat data pelanggan...</span>
                        </div>
                    ) : customers.length === 0 ? (
                        <div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>
                            Belum ada pelanggan terdaftar
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                        {['No. HP', 'Nama', 'Identitas', 'Tipe', 'Perusahaan', 'Email', 'Terdaftar', 'Aksi'].map(h => (
                                            <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {customers.map(c => (
                                        <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s', background: selected?.id === c.id ? '#fffbeb' : 'transparent' }}
                                            onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                            onMouseLeave={e => e.currentTarget.style.background = selected?.id === c.id ? '#fffbeb' : 'transparent'}>
                                            <td style={{ padding: '13px 16px', fontFamily: 'monospace', fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <Phone size={11} color="#94a3b8" /> {c.no_hp}
                                                </div>
                                            </td>
                                            <td style={{ padding: '13px 16px', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{c.nama}</td>
                                            <td style={{ padding: '13px 16px', fontSize: '12px', color: '#64748b' }}>
                                                {c.tipe === 'perusahaan' ? (
                                                    <span>{c.npwp || <span style={{ color: '#cbd5e1' }}>Tanpa NPWP</span>}</span>
                                                ) : (
                                                    <span>{c.no_kk || <span style={{ color: '#cbd5e1' }}>Tanpa KK</span>}</span>
                                                )}
                                            </td>
                                            <td style={{ padding: '13px 16px' }}><TipeBadge tipe={c.tipe} /></td>
                                            <td style={{ padding: '13px 16px', fontSize: '12px', color: '#64748b' }}>
                                                {c.nama_perusahaan ? (
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                        <Building size={11} color="#94a3b8" /> {c.nama_perusahaan}
                                                    </div>
                                                ) : <span style={{ color: '#cbd5e1' }}>—</span>}
                                            </td>
                                            <td style={{ padding: '13px 16px', fontSize: '12px', color: '#64748b' }}>
                                                {c.email ? (
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                        <Mail size={11} color="#94a3b8" /> {c.email}
                                                    </div>
                                                ) : <span style={{ color: '#cbd5e1' }}>—</span>}
                                            </td>
                                            <td style={{ padding: '13px 16px', fontSize: '12px', color: '#94a3b8' }}>
                                                {new Date(c.dibuat_pada).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </td>
                                            <td style={{ padding: '13px 16px' }}>
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button onClick={() => openDetail(c.id)}
                                                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#d97706', transition: 'all 0.2s' }}
                                                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(245,158,11,0.15)'}
                                                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(245,158,11,0.08)'}>
                                                        <Eye size={11} /> Detail
                                                    </button>
                                                    <button onClick={() => openRekap(c.id)}
                                                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#6366f1', transition: 'all 0.2s' }}
                                                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.15)'}
                                                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(99,102,241,0.08)'}>
                                                        <FileText size={11} /> Rekap
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* RIGHT: Detail pelanggan */}
                {selected && (
                    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                        {/* Header detail */}
                        <div style={{ padding: '18px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                {editing ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div>
                                            <label style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px', display: 'block' }}>Nama Pelanggan *</label>
                                            <input value={editForm.nama} onChange={e => setEditForm({...editForm, nama: e.target.value})}
                                                style={{ width: '100%', border: '1.5px solid #f59e0b', borderRadius: '8px', padding: '7px 10px', fontSize: '13px', fontWeight: 700, outline: 'none', boxSizing: 'border-box' }} />
                                        </div>
                                        {/* Tipe */}
                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            {['perorangan', 'perusahaan'].map(t => (
                                                <label key={t} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 10px', background: editForm.tipe === t ? (t === 'perusahaan' ? '#eff6ff' : '#f0fdf4') : '#f8fafc', border: `1.5px solid ${editForm.tipe === t ? (t === 'perusahaan' ? '#93c5fd' : '#86efac') : '#e2e8f0'}`, borderRadius: '7px', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}>
                                                    <input type="radio" name="edit_tipe" value={t} checked={editForm.tipe === t} onChange={() => setEditForm({...editForm, tipe: t})} style={{ display: 'none' }} />
                                                    {t === 'perusahaan' ? <Building size={10} color={editForm.tipe === t ? '#3b82f6' : '#94a3b8'} /> : <User size={10} color={editForm.tipe === t ? '#16a34a' : '#94a3b8'} />}
                                                    <span style={{ color: editForm.tipe === t ? (t === 'perusahaan' ? '#2563eb' : '#16a34a') : '#64748b', textTransform: 'capitalize' }}>{t}</span>
                                                </label>
                                            ))}
                                        </div>
                                        <div>
                                            <label style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px', display: 'block' }}>Perusahaan</label>
                                            <input value={editForm.nama_perusahaan} onChange={e => setEditForm({...editForm, nama_perusahaan: e.target.value})}
                                                placeholder="Opsional"
                                                style={{ width: '100%', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '7px 10px', fontSize: '12px', outline: 'none', boxSizing: 'border-box' }} />
                                        </div>
                                        {editForm.tipe === 'perusahaan' ? (
                                            <div>
                                                <label style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px', display: 'block' }}>NPWP (Opsional)</label>
                                                <input value={editForm.npwp || ''} onChange={e => setEditForm({...editForm, npwp: e.target.value})}
                                                    placeholder="Format: 12.345.678.9-012.000"
                                                    style={{ width: '100%', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '7px 10px', fontSize: '12px', outline: 'none', boxSizing: 'border-box' }} />
                                            </div>
                                        ) : (
                                            <div>
                                                <label style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px', display: 'block' }}>No. KK (Opsional)</label>
                                                <input value={editForm.no_kk || ''} onChange={e => setEditForm({...editForm, no_kk: e.target.value})}
                                                    placeholder="16 Digit Angka"
                                                    style={{ width: '100%', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '7px 10px', fontSize: '12px', outline: 'none', boxSizing: 'border-box' }} />
                                            </div>
                                        )}
                                        <div>
                                            <label style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px', display: 'block' }}>Email</label>
                                            <input value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})}
                                                placeholder="Opsional"
                                                style={{ width: '100%', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '7px 10px', fontSize: '12px', outline: 'none', boxSizing: 'border-box' }} />
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                                            <button onClick={saveEdit} disabled={saving}
                                                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', background: '#10b981', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#fff' }}>
                                                <Save size={12} /> {saving ? 'Menyimpan...' : 'Simpan'}
                                            </button>
                                            <button onClick={() => setEditing(false)}
                                                style={{ padding: '8px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                                                Batal
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                                            <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#0f172a', margin: 0 }}>{selected.nama}</h3>
                                            {selected.nama === 'Pelanggan Baru' && (
                                                <span style={{ fontSize: '10px', fontWeight: 700, background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', borderRadius: '6px', padding: '1px 6px' }}>⚠ Perlu Diperbarui</span>
                                            )}
                                        </div>
                                        {selected.nama_perusahaan && <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px' }}><Building size={11} /> {selected.nama_perusahaan}</div>}
                                        {selected.npwp && selected.tipe === 'perusahaan' && <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}><strong>NPWP:</strong> {selected.npwp}</div>}
                                        {selected.no_kk && selected.tipe === 'perorangan' && <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}><strong>No KK:</strong> {selected.no_kk}</div>}
                                    </div>
                                )}
                            </div>
                            <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                                {!editing && (
                                    <button onClick={startEdit}
                                        style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700, color: '#d97706' }}>
                                        <Edit2 size={11} /> Edit
                                    </button>
                                )}
                                <button onClick={() => setSelected(null)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: '#94a3b8', lineHeight: 1 }}>×</button>
                            </div>
                        </div>

                        {/* Info kontak */}
                        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px', borderBottom: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}>
                                <Phone size={12} color="#f59e0b" /> {selected.no_hp}
                            </div>
                            {selected.no_hp_alternatif && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}>
                                    <Phone size={12} color="#94a3b8" /> {selected.no_hp_alternatif}
                                </div>
                            )}
                            {selected.email && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}>
                                    <Mail size={12} color="#3b82f6" /> {selected.email}
                                </div>
                            )}
                            {selected.catatan && (
                                <div style={{ fontSize: '12px', color: '#94a3b8', background: '#f8fafc', borderRadius: '8px', padding: '8px 12px', marginTop: '4px' }}>
                                    📝 {selected.catatan}
                                </div>
                            )}
                        </div>

                        {/* Lokasi tersimpan */}
                        {selected.lokasi?.length > 0 && (
                            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <MapPin size={12} /> Lokasi Tersimpan ({selected.lokasi.length})
                                </div>
                                {selected.lokasi.map((l, i) => (
                                    <div key={i} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', marginBottom: '6px', fontSize: '12px' }}>
                                        <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>{l.nama_lokasi}</div>
                                        <div style={{ color: '#64748b', lineHeight: 1.5, marginBottom: '4px' }}>{l.alamat_lengkap}</div>
                                        <div style={{ display: 'flex', gap: '10px', fontSize: '11px', color: '#94a3b8' }}>
                                            {l.jarak_km > 0 && <span>📍 {l.jarak_km} km dari pabrik</span>}
                                            {l.latitude && <span>🌐 {parseFloat(l.latitude).toFixed(5)}, {parseFloat(l.longitude).toFixed(5)}</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Riwayat pesanan */}
                        <div style={{ padding: '14px 20px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <ShoppingBag size={12} /> Riwayat Pesanan ({selected.riwayat_pesanan?.length || 0})
                            </div>
                            {(!selected.riwayat_pesanan || selected.riwayat_pesanan.length === 0) ? (
                                <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', padding: '20px' }}>Belum ada riwayat pesanan</div>
                            ) : (
                                <div style={{ maxHeight: '260px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {selected.riwayat_pesanan.map(p => (
                                        <div key={p.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', fontSize: '12px' }}>
                                            <div>
                                                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>{p.nama_proyek}</div>
                                                <div style={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '11px' }}>{p.id}</div>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <StatusBadge status={p.status} />
                                                <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '3px' }}>
                                                    {p.volume_m3 && `${p.volume_m3} m³ · `}{p.kode_mutu}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>

            {/* ── Modal Customer Statement ── */}
            <Modal
                show={!!rekap || rekapLoading}
                onClose={() => setRekap(null)}
                title="Customer Statement"
                subtitle={rekap ? `${rekap.pelanggan.nama} · ${rekap.pelanggan.no_hp}` : 'Memuat data...'}
                icon={FileText}
                accentColor="#6366f1"
                maxWidth="900px"
                footer={(
                    <>
                        {rekap && (
                            <button onClick={exportRekap} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: '10px', padding: '10px 20px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#fff', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}>
                                <DownloadCloud size={14} /> Export Excel
                            </button>
                        )}
                        <button onClick={() => setRekap(null)} style={{ padding: '10px 20px', background: '#f1f5f9', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#64748b' }}>
                            Tutup
                        </button>
                    </>
                )}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {rekapLoading ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px', gap: '12px' }}>
                            <div style={{ width: '28px', height: '28px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#6366f1', animation: 'spin 0.8s linear infinite' }} />
                            <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 600 }}>Memuat laporan keuangan pelanggan...</span>
                        </div>
                    ) : rekap ? (
                        <>
                            {/* KPI Cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                                {[
                                    { label: 'Total Nilai Order', value: fmt(rekap.ringkasan.total_nilai), color: '#3b82f6', icon: TrendingUp },
                                    { label: 'Total Terbayar', value: fmt(rekap.ringkasan.total_terbayar), color: '#10b981', icon: CheckCircle },
                                    { label: 'Total Piutang', value: fmt(rekap.ringkasan.total_piutang), color: '#ef4444', icon: AlertTriangle },
                                    { label: 'Total Volume', value: `${Number(rekap.ringkasan.total_volume||0).toLocaleString()} m³`, color: '#8b5cf6', icon: ShoppingBag },
                                ].map(({ label, value, color, icon: Icon }) => (
                                    <div key={label} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: `${color}12`, border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <Icon size={18} color={color} />
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.5px' }}>{label}</div>
                                            <div style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a' }}>{value}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Stats Summary */}
                            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                {[
                                    ['Total Pesanan', rekap.ringkasan.total_order, '#3b82f6'],
                                    ['Selesai', rekap.ringkasan.selesai, '#10b981'],
                                    ['Dalam Proses', rekap.ringkasan.aktif, '#f59e0b'],
                                    ['Dibatalkan', rekap.ringkasan.batal, '#ef4444'],
                                ].map(([label, val, color]) => (
                                    <div key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700, background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 16px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
                                        <span style={{ color: '#0f172a' }}>{val}</span>
                                        <span style={{ color: '#64748b' }}>{label}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Table */}
                            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', overflow: 'hidden' }}>
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', background: '#fafafa', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
                                    Detail Transaksi Pesanan
                                </div>
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                                        <thead>
                                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                                {['Proyek', 'Mutu', 'Volume', 'Nilai Order', 'Terbayar', 'Piutang', 'Status', 'Tanggal'].map(h => (
                                                    <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rekap.pesanan.length === 0 ? (
                                                <tr><td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>Belum ada riwayat transaksi untuk pelanggan ini.</td></tr>
                                            ) : rekap.pesanan.map(p => {
                                                const hasPiutang = p.piutang > 0 && p.status !== 'dibatalkan';
                                                return (
                                                    <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                                        <td style={{ padding: '12px 16px' }}>
                                                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{p.nama_proyek}</div>
                                                            <div style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'monospace' }}>#{p.id}</div>
                                                        </td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 800, color: '#475569' }}>{p.kode_mutu}</td>
                                                        <td style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>{Number(p.volume_m3).toLocaleString()} m³</td>
                                                        <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{fmt(p.nilai_order)}</td>
                                                        <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 700, color: '#10b981' }}>{fmt(p.total_terbayar)}</td>
                                                        <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 800, color: hasPiutang ? '#ef4444' : '#94a3b8' }}>{hasPiutang ? fmt(p.piutang) : '—'}</td>
                                                        <td style={{ padding: '12px 16px' }}><StatusBadge status={p.status} /></td>
                                                        <td style={{ padding: '12px 16px', fontSize: '11px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                                                            {new Date(p.dibuat_pada).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </Modal>
        </>
    );
}


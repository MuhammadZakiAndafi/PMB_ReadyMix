import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Users, Plus, ShieldAlert, KeyRound, AlertTriangle, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', ...style }}>{children}</div>
    );
}

const ROLE_STYLE = {
    super_admin:    { bg: '#f5f3ff', border: '#c4b5fd', text: '#7c3aed' },
    admin_sales:    { bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
    admin_keuangan: { bg: '#f0fdf4', border: '#86efac', text: '#16a34a' },
    produksi:       { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb' },
    lapangan:       { bg: '#f8fafc', border: '#e2e8f0', text: '#475569' },
};
const ROLE_LABEL = {
    super_admin: 'Super Admin', admin_sales: 'Admin Sales',
    admin_keuangan: 'Admin Keuangan', produksi: 'Kepala Produksi', lapangan: 'Tim Lapangan',
};

function RoleBadge({ role }) {
    const s = ROLE_STYLE[role] || { bg: '#f8fafc', border: '#e2e8f0', text: '#64748b' };
    return <span style={{ fontSize: '11px', fontWeight: 700, background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: '100px', padding: '3px 10px' }}>{ROLE_LABEL[role] || role}</span>;
}

export default function ManageUsers() {
    const [users, setUsers]       = useState([]);
    const [loading, setLoading]   = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [formData, setFormData] = useState({ name: '', username: '', phone: '', password: '', role: 'lapangan' });

    useEffect(() => { fetchUsers(); }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try { const res = await api.get('/superadmin/users'); setUsers(res.data); }
        catch { console.error('Gagal memuat users'); }
        finally { setLoading(false); }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await api.post('/superadmin/users', formData);
            Swal.fire('Berhasil!', 'Akun pegawai baru telah dibuat.', 'success');
            fetchUsers(); setIsCreating(false);
            setFormData({ name: '', username: '', phone: '', password: '', role: 'lapangan' });
        } catch { Swal.fire('Gagal', 'Username mungkin sudah dipakai.', 'error'); }
    };

    const handleToggleStatus = async (id, currentStatus) => {
        const { isConfirmed } = await Swal.fire({
            title: currentStatus ? 'Nonaktifkan User?' : 'Aktifkan User?',
            text: currentStatus ? 'User tidak akan bisa login.' : 'User dapat login kembali.',
            icon: 'question', showCancelButton: true,
            confirmButtonColor: currentStatus ? '#ef4444' : '#10b981',
            confirmButtonText: currentStatus ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
        });
        if (!isConfirmed) return;
        try {
            await api.put(`/superadmin/users/${id}/status`, { aktif: currentStatus ? 0 : 1 });
            fetchUsers();
        } catch { Swal.fire('Gagal', 'Gagal mengubah status.', 'error'); }
    };

    const handleResetPassword = async (id, username) => {
        const { value: pass, isConfirmed } = await Swal.fire({
            title: `Reset Password @${username}`,
            input: 'password', inputPlaceholder: 'Password baru...',
            showCancelButton: true, confirmButtonColor: '#f59e0b', confirmButtonText: 'Reset Password',
        });
        if (!isConfirmed || !pass) return;
        try {
            await api.put(`/superadmin/users/${id}/reset-password`, { new_password: pass });
            Swal.fire('Berhasil!', 'Password berhasil direset.', 'success');
        } catch { Swal.fire('Gagal', 'Gagal mereset password.', 'error'); }
    };

    const inputStyle = { width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none', boxSizing: 'border-box', fontFamily: "'Outfit',sans-serif", transition: 'border-color 0.2s' };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Manajemen Staf & User</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Kelola akun pegawai, role, dan kredensial login</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={fetchUsers} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={() => setIsCreating(v => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#0f172a,#1a2744)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#f59e0b', boxShadow: '0 4px 12px rgba(15,23,42,0.2)', transition: 'all 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                        <Plus size={14} /> Tambah User
                    </button>
                </div>
            </div>

            {/* Create Form */}
            {isCreating && (
                <Panel style={{ border: '1.5px solid rgba(245,158,11,0.3)' }}>
                    <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', background: '#fffbeb', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Users size={16} color="#d97706" />
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>Buat Akun Pegawai Baru</span>
                    </div>
                    <div style={{ padding: '20px 22px' }}>
                        <form onSubmit={handleCreate}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                                {[
                                    { label: 'Nama Lengkap', key: 'name', type: 'text' },
                                    { label: 'Username (Login)', key: 'username', type: 'text' },
                                    { label: 'No. HP', key: 'phone', type: 'text', required: false },
                                    { label: 'Password Awal', key: 'password', type: 'text' },
                                ].map(f => (
                                    <div key={f.key}>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>{f.label}</label>
                                        <input type={f.type} required={f.required !== false} value={formData[f.key]}
                                            onChange={e => setFormData({ ...formData, [f.key]: f.key === 'username' ? e.target.value.toLowerCase().replace(/\s+/g, '') : e.target.value })}
                                            style={inputStyle} onFocus={e => e.target.style.borderColor = '#f59e0b'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                                    </div>
                                ))}
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Hak Akses / Role</label>
                                    <select required value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}
                                        style={{ ...inputStyle, cursor: 'pointer', appearance: 'none' }}>
                                        <option value="admin_sales">Admin Sales</option>
                                        <option value="admin_keuangan">Admin Keuangan</option>
                                        <option value="produksi">Kepala Produksi</option>
                                        <option value="lapangan">Tim Lapangan</option>
                                        <option value="super_admin">Super Admin</option>
                                    </select>
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                <button type="button" onClick={() => setIsCreating(false)} style={{ padding: '10px 20px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#64748b' }}>Batal</button>
                                <button type="submit" style={{ padding: '10px 24px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>Simpan User</button>
                            </div>
                        </form>
                    </div>
                </Panel>
            )}

            {/* Users Table */}
            <Panel>
                <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', background: '#fafafa', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Users size={16} color="#f59e0b" />
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Daftar Pengguna Sistem</span>
                    <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '100px', padding: '2px 10px' }}>{users.length} pengguna</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    {loading ? (
                        <div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>Memuat data...</div>
                    ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                            <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                    {['Nama Pegawai', 'Username', 'Role / Divisi', 'Status', 'Aksi'].map(h => (
                                        <th key={h} style={{ padding: '12px 18px', textAlign: h === 'Aksi' ? 'right' : 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '14px 18px' }}>
                                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{u.name}</div>
                                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>{u.phone || '—'}</div>
                                        </td>
                                        <td style={{ padding: '14px 18px', fontFamily: 'monospace', fontSize: '13px', fontWeight: 700, color: '#3b82f6' }}>@{u.username}</td>
                                        <td style={{ padding: '14px 18px' }}><RoleBadge role={u.role} /></td>
                                        <td style={{ padding: '14px 18px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 700, background: u.aktif ? '#f0fdf4' : '#fef2f2', border: `1px solid ${u.aktif ? '#86efac' : '#fca5a5'}`, color: u.aktif ? '#16a34a' : '#dc2626', borderRadius: '100px', padding: '3px 10px' }}>
                                                {u.aktif ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <button onClick={() => handleResetPassword(u.id, u.username)} title="Reset Password"
                                                    style={{ width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '9px', cursor: 'pointer', transition: 'all 0.2s', color: '#d97706' }}>
                                                    <KeyRound size={14} />
                                                </button>
                                                {u.role !== 'super_admin' && (
                                                    <button onClick={() => handleToggleStatus(u.id, u.aktif)}
                                                        title={u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                                                        style={{ width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: u.aktif ? '#fef2f2' : '#f0fdf4', border: `1px solid ${u.aktif ? '#fca5a5' : '#86efac'}`, borderRadius: '9px', cursor: 'pointer', transition: 'all 0.2s', color: u.aktif ? '#dc2626' : '#16a34a' }}>
                                                        {u.aktif ? <ShieldAlert size={14} /> : <AlertTriangle size={14} />}
                                                    </button>
                                                )}
                                            </div>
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

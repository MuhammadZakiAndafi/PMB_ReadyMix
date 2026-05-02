import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import {
    Package, Activity, ArrowRight, Clock, Truck, PlusCircle,
    CheckCircle, Navigation, Play, AlertCircle, RefreshCw, X
} from 'lucide-react';
import Swal from 'sweetalert2';
import Modal from '../../components/common/Modal';

const css = `
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes slideIn{from{opacity:0;transform:translateY(20px) scale(0.97)}to{opacity:1;transform:translateY(0) scale(1)}}
`;

function ColumnWrapper({ children, accentColor = '#f59e0b', label, count, icon: Icon }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', background: '#fafafa', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${accentColor}12`, border: `1px solid ${accentColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={15} color={accentColor} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{label}</span>
                <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 800, background: accentColor, color: accentColor === '#f59e0b' ? '#0f172a' : '#fff', borderRadius: '100px', padding: '2px 10px' }}>{count}</span>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {children}
            </div>
        </div>
    );
}

function EmptyCol({ text }) {
    return (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', fontSize: '12px', fontWeight: 700, border: '1px dashed #e2e8f0', borderRadius: '12px' }}>{text}</div>
    );
}

export default function ProductionOrderMonitor() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [assignModal, setAssignModal] = useState({ show: false, orderId: null, orderName: '', requiredVolume: 0, perluPompa: false });
    const [mixerVehicles, setMixerVehicles] = useState([]);  // truk mixer
    const [pumpaVehicles, setPumpaVehicles] = useState([]);  // truk pompa
    const [drivers, setDrivers] = useState([]);
    const [selectedVehicles, setSelectedVehicles] = useState([]);
    const [selectedPompa, setSelectedPompa] = useState('');
    const [selectedDriver, setSelectedDriver] = useState('');

    useEffect(() => { fetchOrders(); fetchMasterData(); }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/pesanan');
            const active = res.data.filter(o =>
                ['antrian_produksi', 'sedang_produksi', 'sedang_kirim'].includes(o.status)
            );
            setOrders(active);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const fetchMasterData = async () => {
        try {
            const [vRes, dRes] = await Promise.all([
                api.get('/kendaraan'),
                api.get('/kendaraan/pic-lapangan').catch(() => ({ data: [] }))
            ]);
            const siaga = vRes.data.filter(v => v.status === 'siaga');
            setMixerVehicles(siaga.filter(v => v.jenis === 'mixer'));
            setPumpaVehicles(siaga.filter(v => v.jenis === 'pompa'));
            setDrivers(Array.isArray(dRes.data) ? dRes.data : []);
        } catch (e) { console.error(e); }
    };

    const startProduction = async (orderId, concreteQuality, reqVolume) => {
        try {
            const [qRes, iRes] = await Promise.all([api.get('/superadmin/mutu-beton'), api.get('/bahan-baku')]);
            const grade = qRes.data.find(g => g.kode === concreteQuality);
            const inv = iRes.data;
            if (!grade) throw new Error('Data mutu tidak ditemukan');

            const reqCement = (parseFloat(grade.resep_semen_kg) || 0) * reqVolume;
            const reqSand = (parseFloat(grade.resep_pasir_kg) || 0) * reqVolume;
            const reqSplit = (parseFloat(grade.resep_split_kg) || 0) * reqVolume;
            const reqWater = (parseFloat(grade.resep_air_liter) || 0) * reqVolume;
            // Schema 3NF: bahan_baku menggunakan field 'nama' dan 'stok_saat_ini'
            // inventory.js sudah alias: item_name = nama, quantity = stok_saat_ini
            const findStok = (keyword) => {
                const item = inv.find(i => (i.nama || i.item_name || '').toLowerCase().includes(keyword));
                return parseFloat(item?.stok_saat_ini ?? item?.quantity ?? 0) || 0;
            };
            const stCem = findStok('semen');
            const stSnd = findStok('pasir');
            const stSpl = findStok('split');
            const isEnough = stCem >= reqCement && stSnd >= reqSand && stSpl >= reqSplit;


            const result = await Swal.fire({
                title: 'Preview Kalkulasi Material',
                html: `
                <div style="text-align:left;font-size:13px;background:#f8fafc;padding:14px;border-radius:10px">
                    <p style={{ fontWeight: 800, marginBottom: '10px', color: '#0f172a' }}>Kebutuhan {reqVolume} m³ ({concreteQuality}):</p>
                    <div style="display:flex;flex-direction:column;gap:6px">
                        <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fff;border-radius:7px;border:1px solid #e2e8f0">
                            <span>🧱 Semen</span><span style="font-weight:800">${reqCement.toLocaleString()} kg <span style="color:${stCem < reqCement ? '#ef4444' : '#16a34a'}">(Stok: ${Number(stCem).toLocaleString()})</span></span>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fff;border-radius:7px;border:1px solid #e2e8f0">
                            <span>ðŸ–ï¸ Pasir</span><span style="font-weight:800">${reqSand.toLocaleString()} kg <span style="color:${stSnd < reqSand ? '#ef4444' : '#16a34a'}">(Stok: ${Number(stSnd).toLocaleString()})</span></span>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fff;border-radius:7px;border:1px solid #e2e8f0">
                            <span>🪨 Batu Split</span><span style="font-weight:800">${reqSplit.toLocaleString()} kg <span style="color:${stSpl < reqSplit ? '#ef4444' : '#16a34a'}">(Stok: ${Number(stSpl).toLocaleString()})</span></span>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fff;border-radius:7px;border:1px solid #e2e8f0">
                            <span>💧 Air</span><span style="font-weight:800">${reqWater.toLocaleString()} Liter</span>
                        </div>
                    </div>
                    ${!isEnough ? '<p style="color:#ef4444;font-weight:800;margin-top:12px;padding:10px;background:#fef2f2;border-radius:8px">âš ï¸ Stok bahan utama tidak mencukupi!</p>' : ''}
                </div>`,
                icon: isEnough ? 'info' : 'warning',
                showCancelButton: true,
                confirmButtonColor: isEnough ? '#f59e0b' : '#ef4444',
                confirmButtonText: isEnough ? 'Mulai Batching & Potong Stok' : 'Paksakan Produksi',
            });
            if (!result.isConfirmed) return;
            Swal.fire({ title: 'Memotong Stok...', didOpen: () => Swal.showLoading() });
            await api.post(`/produksi/${orderId}/mulai`);
            fetchOrders();
            Swal.fire('Produksi Dimulai!', 'Stok material berhasil dipotong. Order masuk tahap Mixing.', 'success');
        } catch (err) {
            Swal.fire('Gagal', err.response?.data?.message || 'Gagal memulai produksi atau data resep mutu belum di-setting!', 'error');
        }
    };

    const openAssignModal = (orderId, volume, name, perluPompa) => {
        setAssignModal({ show: true, orderId, orderName: name, requiredVolume: volume, perluPompa: !!perluPompa });
        setSelectedVehicles([]);
        setSelectedPompa('');
        setSelectedDriver('');
    };

    const toggleVehicle = (id) => setSelectedVehicles(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    const handleSendDelivery = async (e) => {
        e.preventDefault();
        if (!selectedVehicles.length) { Swal.fire('Perhatian', 'Pilih minimal satu truk mixer.', 'warning'); return; }
        if (!selectedDriver) { Swal.fire('Perhatian', 'Pilih penanggung jawab lapangan.', 'warning'); return; }
        // Validasi kapasitas wajib cukup
        const totalKap = selectedVehicles.reduce((a, id) => a + parseFloat(mixerVehicles.find(v => v.no_polisi === id)?.kapasitas_m3 || 0), 0);
        if (totalKap < assignModal.requiredVolume) {
            Swal.fire('Kapasitas Kurang!', `Total kapasitas truk (${totalKap} m³) kurang dari volume pesanan (${assignModal.requiredVolume} m³). Tambah truk lagi.`, 'error');
            return;
        }
        if (assignModal.perluPompa && !selectedPompa) {
            Swal.fire('Truk Pompa Wajib!', 'Pesanan ini membutuhkan truk pompa. Pilih truk pompa terlebih dahulu.', 'warning');
            return;
        }
        try {
            Swal.fire({ title: 'Menerbitkan Surat Jalan...', didOpen: () => Swal.showLoading() });
            await api.post(`/pengiriman/${assignModal.orderId}/mulai`, {
                daftar_no_polisi: selectedVehicles,
                pic_lapangan: selectedDriver,
                no_polisi_pompa: selectedPompa || null,
            });
            Swal.fire('Surat Jalan Terbit!', 'Tim Lapangan dan armada telah ditugaskan.', 'success');
            setAssignModal({ show: false, orderId: null, orderName: '', requiredVolume: 0, perluPompa: false });
            fetchOrders();
            fetchMasterData(); // refresh daftar kendaraan siaga
        } catch (err) {
            Swal.fire('Gagal', err.response?.data?.message || 'Gagal merancang pengantaran', 'error');
        }
    };

    const getUrgency = (dateString) => {
        if (!dateString) return null;
        const diff = (new Date(dateString) - new Date()) / 3600000;
        if (diff < 0) return { label: 'TERLEWAT', bg: '#fef2f2', border: '#fca5a5', text: '#dc2626' };
        if (diff <= 12) return { label: 'SEGERA', bg: '#fef2f2', border: '#fca5a5', text: '#ef4444' };
        if (diff <= 48) return { label: 'DEKAT', bg: '#fffbeb', border: '#fcd34d', text: '#d97706' };
        return { label: 'TERJADWAL', bg: '#f0fdf4', border: '#86efac', text: '#16a34a' };
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat antrean produksi...</span>
        </div>
    );

    // Kolom 1 = sedang_produksi (dikonfirmasi dari Pesanan Masuk, belum mulai batching)
    // Kolom 2 = sedang_produksi sudah dimulai (ditandai oleh startProduction - ada produksi_dimulai_pada)
    // Kolom 3 = sedang_kirim
    const queuedOrders = orders.filter(o => o.status === 'sedang_produksi' && !o.produksi_dimulai_pada);
    const inProdOrders = orders.filter(o => o.status === 'sedang_produksi' && o.produksi_dimulai_pada);
    const inDeliveryOrders = orders.filter(o => o.status === 'sedang_kirim');

    const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const totalCap = selectedVehicles.reduce((a, id) => a + parseFloat(mixerVehicles.find(v => v.no_polisi === id)?.kapasitas_m3 || 0), 0);
    const capPct = Math.min(100, (totalCap / (assignModal.requiredVolume || 1)) * 100);
    const capOk = totalCap >= (assignModal.requiredVolume || 0);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out', position: 'relative' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Eksekusi Produksi Harian</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>📅 {today}</p>
                </div>
                <button onClick={fetchOrders} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                    Refresh
                </button>
            </div>

            {/* 3-column Kanban */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>

                <ColumnWrapper icon={Clock} label="Siap Batching" count={queuedOrders.length} accentColor="#64748b">
                    {queuedOrders.length === 0 ? <EmptyCol text="Tidak ada order siap batching. Konfirmasi dulu di Pesanan Masuk." /> : queuedOrders.map(order => {
                        return (
                            <div key={order.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', background: '#fff', transition: 'all 0.2s' }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = '#fde68a'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.06)'; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = 'none'; }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8' }}>{order.id}</span>
                                    <span style={{ fontSize: '9px', fontWeight: 800, background: '#f0fdf4', border: '1px solid #86efac', color: '#16a34a', borderRadius: '100px', padding: '2px 7px' }}>✓ Siap</span>
                                </div>
                                <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', borderRadius: '8px', padding: '8px 10px', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>Vol: {order.volume_m3} m³</span>
                                    <span style={{ fontSize: '11px', fontWeight: 800, background: '#fffbeb', border: '1px solid #fde68a', color: '#d97706', borderRadius: '6px', padding: '2px 8px' }}>{order.kode_mutu}</span>
                                </div>
                                <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 500, marginBottom: '6px', lineHeight: 1.5 }}>
                                    📅 Dikonfirmasi: {new Date(order.diperbarui_pada || order.dibuat_pada).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
                                </div>
                                {order.jadwal_produksi && (
                                    <div style={{ fontSize: '11px', color: '#0f172a', fontWeight: 700, marginBottom: '8px', background: '#e2e8f0', padding: '4px 8px', borderRadius: '6px', display: 'inline-block' }}>
                                        ⏱️ Jadwal: {new Date(order.jadwal_produksi).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                )}
                                <button
                                    onClick={() => startProduction(order.id, order.kode_mutu, order.volume_m3)}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: 'linear-gradient(135deg,#0f172a,#1a2744)', border: 'none', borderRadius: '9px', padding: '9px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#f59e0b', transition: 'all 0.2s' }}
                                    onMouseEnter={e => { e.currentTarget.style.opacity = '0.85'; }}
                                    onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}>
                                    Mulai Batching
                                </button>
                                <p style={{ fontSize: '10px', color: '#94a3b8', textAlign: 'center', marginTop: '6px' }}>⚡ Stok terpotong otomatis saat dimulai</p>
                            </div>
                        );
                    })}
                </ColumnWrapper>

                {/* Mixing */}
                <ColumnWrapper icon={Activity} label="Proses Mixing" count={inProdOrders.length} accentColor="#f59e0b">
                    {inProdOrders.length === 0 ? <EmptyCol text="Tidak ada mesin berjalan" /> : inProdOrders.map(order => (
                        <div key={order.id} style={{ border: '1px solid #fde68a', background: '#fffbeb', borderRadius: '12px', padding: '14px', transition: 'all 0.2s' }}
                            onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 14px rgba(245,158,11,0.12)'}
                            onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
                            <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#d97706', marginBottom: '5px' }}>{order.id}</div>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</div>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#92400e', background: 'rgba(245,158,11,0.12)', borderRadius: '7px', padding: '7px 10px', marginBottom: '8px' }}>
                                Target: {order.volume_m3} m³ — {order.kode_mutu}
                            </div>
                            {order.jadwal_produksi && (
                                <div style={{ fontSize: '11px', color: '#92400e', fontWeight: 700, marginBottom: '10px' }}>
                                    ⏱️ Jadwal: {new Date(order.jadwal_produksi).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </div>
                            )}
                            <button onClick={() => openAssignModal(order.id, order.volume_m3, order.nama_proyek, order.perlu_pompa)}
                                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: 'linear-gradient(135deg,#3b82f6,#2563eb)', border: 'none', borderRadius: '9px', padding: '9px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#fff', boxShadow: '0 4px 12px rgba(59,130,246,0.25)', transition: 'all 0.2s' }}
                                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                Terbitkan Surat Jalan
                            </button>
                        </div>
                    ))}
                </ColumnWrapper>

                {/* Pengiriman */}
                <ColumnWrapper icon={Truck} label="Dalam Pengiriman" count={inDeliveryOrders.length} accentColor="#3b82f6">
                    {inDeliveryOrders.length === 0 ? <EmptyCol text="Tidak ada rombongan berangkat" /> : inDeliveryOrders.map(order => (
                        <div key={order.id} style={{ border: '1px solid #bfdbfe', background: '#eff6ff', borderRadius: '12px', padding: '14px', transition: 'all 0.2s' }}>
                            <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#3b82f6', marginBottom: '5px' }}>{order.id}</div>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</div>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#2563eb', marginBottom: '8px' }}>{order.volume_m3} m³ — {order.kode_mutu}</div>
                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#1d4ed8', background: 'rgba(59,130,246,0.1)', borderRadius: '8px', padding: '7px 10px', textAlign: 'center' }}>
                                🚛 Surat Jalan di tangan Tim Lapangan
                            </div>
                        </div>
                    ))}
                </ColumnWrapper>
            </div>

            {/* ── Assign Modal ── */}
            <Modal
                show={assignModal.show}
                onClose={() => setAssignModal({ ...assignModal, show: false })}
                title="Kirim Pesanan"
                subtitle={`ID: ${assignModal.orderId} — ${assignModal.orderName}`}
                icon={Truck}
                accentColor="#3b82f6"
                maxWidth="600px"
                footer={(
                    <>
                        <button type="button" onClick={() => setAssignModal({ ...assignModal, show: false })}
                            style={{ padding: '12px 20px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#64748b' }}>
                            Batal
                        </button>
                        <button onClick={handleSendDelivery} disabled={!selectedVehicles.length || !selectedDriver}
                            style={{ padding: '12px 24px', background: selectedVehicles.length && selectedDriver ? 'linear-gradient(135deg,#3b82f6,#2563eb)' : '#e2e8f0', border: 'none', borderRadius: '12px', cursor: selectedVehicles.length && selectedDriver ? 'pointer' : 'not-allowed', fontSize: '13px', fontWeight: 800, color: selectedVehicles.length && selectedDriver ? '#fff' : '#94a3b8', boxShadow: selectedVehicles.length && selectedDriver ? '0 4px 14px rgba(59,130,246,0.3)' : 'none' }}>
                            Terbitkan & Kirim Rombongan
                        </button>
                    </>
                )}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* PJ */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Penanggung Jawab Tim Lapangan</label>
                        <select required value={selectedDriver} onChange={e => setSelectedDriver(e.target.value)}
                            style={{ width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', fontWeight: 600, color: '#0f172a', outline: 'none', cursor: 'pointer' }}>
                            <option value="">-- Pilih Personel Lapangan --</option>
                            {drivers.map(d => <option key={d.username} value={d.username}>{d.nama_lengkap} ({d.no_hp || 'Tanpa HP'})</option>)}
                        </select>
                    </div>

                    {/* Armada */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Alokasi Armada Truk Mixer</label>
                            <span style={{ fontSize: '11px', fontWeight: 800, color: '#3b82f6', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '100px', padding: '2px 10px' }}>{selectedVehicles.length} Terpilih</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            {mixerVehicles.map(v => {
                                const sel = selectedVehicles.includes(v.no_polisi);
                                return (
                                    <div key={v.no_polisi} onClick={() => toggleVehicle(v.no_polisi)}
                                        style={{ border: `2px solid ${sel ? '#3b82f6' : '#e2e8f0'}`, background: sel ? '#eff6ff' : '#fff', borderRadius: '12px', padding: '12px', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: sel ? '#3b82f6' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <Truck size={16} color={sel ? '#fff' : '#94a3b8'} />
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: sel ? '#1d4ed8' : '#0f172a' }}>{v.no_polisi}</div>
                                            <div style={{ fontSize: '10px', color: '#94a3b8' }}>{v.jenis} · {v.kapasitas_m3} m³</div>
                                        </div>
                                        {sel && <CheckCircle size={16} color="#3b82f6" />}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Capacity Bar */}
                        {selectedVehicles.length > 0 && (
                            <div style={{ marginTop: '16px', background: '#f8fafc', borderRadius: '12px', padding: '14px', border: '1px dashed #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b' }}>Kapasitas Angkut</span>
                                    <span style={{ fontSize: '14px', fontWeight: 900, color: totalCap >= assignModal.requiredVolume ? '#16a34a' : '#f59e0b' }}>
                                        {totalCap} / {assignModal.requiredVolume} m³
                                    </span>
                                </div>
                                <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', borderRadius: '4px', background: totalCap >= assignModal.requiredVolume ? '#10b981' : '#f59e0b', width: `${capPct}%`, transition: 'width 0.5s ease' }} />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Armada Pompa */}
                    {assignModal.perluPompa && (
                        <div style={{ padding: '18px', background: '#f0f9ff', border: '1.5px solid #bae6fd', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <Activity size={16} color="#0284c7" />
                                <label style={{ fontSize: '11px', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '1px' }}>Alokasi Truk Pompa (Wajib)</label>
                            </div>
                            {pumpaVehicles.length === 0 ? (
                                <div style={{ fontSize: '12px', color: '#ef4444', fontWeight: 700, background: '#fff', padding: '10px', borderRadius: '8px', textAlign: 'center', border: '1px solid #fecaca' }}>
                                    ⚠️ Tidak ada Truk Pompa yang Siaga!
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                                    {pumpaVehicles.map(v => (
                                        <div key={v.no_polisi} onClick={() => setSelectedPompa(v.no_polisi)}
                                            style={{ border: `2px solid ${selectedPompa === v.no_polisi ? '#0284c7' : '#fff'}`, background: '#fff', borderRadius: '12px', padding: '12px', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
                                            <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: selectedPompa === v.no_polisi ? '#0284c7' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                <Activity size={16} color={selectedPompa === v.no_polisi ? '#fff' : '#94a3b8'} />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{v.no_polisi}</div>
                                                <div style={{ fontSize: '11px', color: '#64748b' }}>{v.merk || 'Truk Pompa'}</div>
                                            </div>
                                            {selectedPompa === v.no_polisi && <CheckCircle size={18} color="#0284c7" />}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
}


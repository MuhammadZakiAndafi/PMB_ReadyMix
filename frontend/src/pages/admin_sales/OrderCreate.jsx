import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
    MapPin, ShoppingCart, Calculator, ArrowRight, Search,
    Map as MapIcon, Info, ArrowLeft, CheckCircle2, AlertCircle,
    User, Phone, Building, ChevronDown, Plus, RefreshCw
} from 'lucide-react';
import Swal from 'sweetalert2';

// Setup leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const FACTORY_LOCATION = { lat: -0.303519, lng: 100.383475 };
const PUMP_PRICE       = 500000;

function LocationPicker({ setLocation, handleMapClick }) {
    useMapEvents({ click(e) { setLocation(e.latlng); handleMapClick(e.latlng); } });
    return null;
}

function FormField({ label, children }) {
    return (
        <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '8px' }}>
                {label}
            </label>
            {children}
        </div>
    );
}

const inputStyle = {
    width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0',
    borderRadius: '10px', padding: '11px 14px', fontSize: '14px',
    fontWeight: 600, color: '#0f172a', outline: 'none',
    transition: 'all 0.2s', boxSizing: 'border-box',
};

function SectionCard({ icon: Icon, title, color = '#f59e0b', children }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s' }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = `${color}40`; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '18px 24px', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${color}14`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={18} color={color} />
                </div>
                <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>{title}</h2>
            </div>
            <div style={{ padding: '24px' }}>
                {children}
            </div>
        </div>
    );
}

function CheckboxItem({ checked, onChange, label, subLabel }) {
    return (
        <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', background: checked ? 'rgba(245,158,11,0.05)' : '#f8fafc', border: `1.5px solid ${checked ? 'rgba(245,158,11,0.4)' : '#e2e8f0'}`, borderRadius: '10px', cursor: 'pointer', transition: 'all 0.2s' }}>
            <div style={{ width: '20px', height: '20px', borderRadius: '6px', border: `2px solid ${checked ? '#f59e0b' : '#cbd5e1'}`, background: checked ? '#f59e0b' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}>
                {checked && <CheckCircle2 size={12} color="#0f172a" />}
            </div>
            <input type="checkbox" checked={checked} onChange={onChange} style={{ display: 'none' }} />
            <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: checked ? '#d97706' : '#475569' }}>{label}</div>
                {subLabel && <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px' }}>{subLabel}</div>}
            </div>
        </label>
    );
}

// ── Komponen Customer Card (pelanggan lama ditemukan) ─────────────────────────
function CustomerFoundCard({ customer, onReset }) {
    return (
        <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '1.5px solid #86efac', borderRadius: '12px', padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={14} color="#fff" />
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '1px' }}>✓ Pelanggan Ditemukan</div>
                        <div style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a' }}>{customer.nama}</div>
                    </div>
                </div>
                <button type="button" onClick={onReset}
                    style={{ padding: '4px 10px', background: 'rgba(255,255,255,0.7)', border: '1px solid #86efac', borderRadius: '8px', fontSize: '11px', fontWeight: 700, color: '#64748b', cursor: 'pointer' }}>
                    <RefreshCw size={10} style={{ marginRight: '4px', verticalAlign: 'middle' }} />Ganti
                </button>
            </div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#475569' }}>
                    <Phone size={11} color="#16a34a" /> {customer.no_hp}
                </div>
                {customer.nama_perusahaan && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#475569' }}>
                        <Building size={11} color="#3b82f6" /> {customer.nama_perusahaan}
                    </div>
                )}
                {customer.email && (
                    <div style={{ fontSize: '12px', color: '#64748b' }}>✉ {customer.email}</div>
                )}
            </div>
        </div>
    );
}

// ── Komponen Pilih Lokasi Tersimpan ───────────────────────────────────────────
function SavedLocationPicker({ locations, selectedId, onSelect, onAddNew }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                📍 {locations.length} Lokasi Tersimpan — Pilih atau Tambah Baru
            </div>
            {locations.map(loc => (
                <label key={loc.id} style={{
                    display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px',
                    background: selectedId === loc.id ? 'rgba(59,130,246,0.06)' : '#f8fafc',
                    border: `1.5px solid ${selectedId === loc.id ? '#93c5fd' : '#e2e8f0'}`,
                    borderRadius: '10px', cursor: 'pointer', transition: 'all 0.2s'
                }}>
                    <div style={{
                        width: '18px', height: '18px', borderRadius: '50%', flexShrink: 0, marginTop: '2px',
                        border: `2px solid ${selectedId === loc.id ? '#3b82f6' : '#cbd5e1'}`,
                        background: selectedId === loc.id ? '#3b82f6' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        {selectedId === loc.id && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#fff' }} />}
                    </div>
                    <input type="radio" style={{ display: 'none' }} checked={selectedId === loc.id} onChange={() => onSelect(loc)} />
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', marginBottom: '2px' }}>{loc.nama_lokasi}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.5 }}>{loc.alamat_lengkap}</div>
                        {loc.jarak_km > 0 && (
                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>📏 {loc.jarak_km} km dari pabrik</div>
                        )}
                    </div>
                </label>
            ))}
            <button type="button" onClick={onAddNew}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '11px 14px', background: '#fff', border: '1.5px dashed #cbd5e1', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#64748b'; }}>
                <Plus size={14} /> Tambah Lokasi Baru di Peta
            </button>
        </div>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function OrderCreate() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    // ── Customer state ──────────────────────────────────────────────────────
    const [customerId, setCustomerId]           = useState(null);
    const [customerPhone, setCustomerPhone]     = useState('');
    const [customerName, setCustomerName]       = useState('');
    const [customerCompany, setCustomerCompany] = useState('');
    const [customerEmail, setCustomerEmail]     = useState('');
    const [customerTipe, setCustomerTipe]       = useState('perorangan');
    const [foundCustomer, setFoundCustomer]     = useState(null);
    const [lookingUp, setLookingUp]             = useState(false);
    // Autocomplete
    const [searchQuery, setSearchQuery]         = useState('');
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isNewCustomer, setIsNewCustomer]     = useState(false); // mode buat pelanggan baru
    const [customerNpwp, setCustomerNpwp]       = useState('');
    const [customerNoKk, setCustomerNoKk]       = useState('');

    // ── Lokasi state ────────────────────────────────────────────────────────
    const [savedLocations, setSavedLocations]   = useState([]);
    const [selectedSavedLoc, setSelectedSavedLoc] = useState(null); // objek lokasi terpilih
    const [addingNewLoc, setAddingNewLoc]       = useState(false);  // false = pilih tersimpan, true = input baru

    // ── Form lokasi baru ────────────────────────────────────────────────────
    const [projectName, setProjectName]         = useState('');
    const [projectLocation, setProjectLocation] = useState('');
    const [selectedPos, setSelectedPos]         = useState(null);
    const [distanceKm, setDistanceKm]           = useState(0);
    const [cityName, setCityName]               = useState('');
    const [mapSearchQuery, setMapSearchQuery]   = useState('');
    const [searchResults, setSearchResults]     = useState([]);
    const [isSearching, setIsSearching]         = useState(false);

    // ── Order form state ────────────────────────────────────────────────────
    const [concreteQuality, setConcreteQuality] = useState('K-225');
    const [volume, setVolume]                   = useState('');
    const [paymentMethod, setPaymentMethod]     = useState('tunai');
    const [dpPercentage, setDpPercentage]       = useState(30);
    const [dueDate, setDueDate]                 = useState('');
    const [needSurvey, setNeedSurvey]           = useState(false);
    const [needLabTest, setNeedLabTest]         = useState(false);
    const [needSlumpTest, setNeedSlumpTest]     = useState(false);
    const [needPump, setNeedPump]               = useState(false);
    const [extraAdditive, setExtraAdditive]     = useState(0);
    const [subTotal, setSubTotal]               = useState(0);
    const [priceList, setPriceList]             = useState([]);
    const [selectedPrice, setSelectedPrice]     = useState(0);
    const [jadwalProduksi, setJadwalProduksi]   = useState('');

    // ── Load mutu beton ─────────────────────────────────────────────────────
    useEffect(() => {
        api.get('/superadmin/mutu-beton').then(res => {
            setPriceList(res.data || []);
            if (res.data?.length > 0) {
                const def = res.data.find(p => p.kode === 'K-225') || res.data[0];
                setConcreteQuality(def.kode);
                setSelectedPrice(parseFloat(def.harga_per_m3));
            }
        }).catch(console.error);
    }, []);

    // ── Hitung subtotal ─────────────────────────────────────────────────────
    useEffect(() => {
        const found = priceList.find(p => p.kode === concreteQuality);
        const ppm3  = found ? parseFloat(found.harga_per_m3) : 0;
        setSelectedPrice(ppm3);
        const vol = parseFloat(volume) || 0;
        let total = vol * ppm3;
        if (needPump) total += PUMP_PRICE;
        setSubTotal(total);
    }, [volume, concreteQuality, priceList, needPump]);

    // ── Hitung aditif obat berdasarkan jarak ───────────────────────────────
    useEffect(() => {
        const d = Number(distanceKm);
        setExtraAdditive(d <= 10 ? 0 : Math.ceil((d - 10) / 20));
    }, [distanceKm]);

    // ── Autocomplete search pelanggan ────────────────────────────────────
    const handleSearchInput = useCallback(async (val) => {
        setSearchQuery(val);
        if (val.length < 2) { setSearchSuggestions([]); setShowSuggestions(false); return; }
        try {
            const res = await api.get(`/pelanggan/search?q=${encodeURIComponent(val)}`);
            setSearchSuggestions(res.data || []);
            setShowSuggestions(true);
        } catch { setSearchSuggestions([]); }
    }, []);

    const selectCustomer = useCallback(async (cust) => {
        setSearchQuery(cust.tipe === 'perusahaan' ? (cust.nama_perusahaan || cust.nama) : cust.nama);
        setShowSuggestions(false);
        setIsNewCustomer(false);
        setLookingUp(true);
        try {
            const res = await api.get(`/pelanggan/${cust.id}`);
            const full = res.data;
            setFoundCustomer(full);
            setCustomerId(full.id);
            setCustomerPhone(full.no_hp);
            setCustomerName(full.nama);
            setCustomerCompany(full.nama_perusahaan || '');
            setCustomerEmail(full.email || '');
            setCustomerTipe(full.tipe || 'perorangan');
            if (full.lokasi?.length > 0) { setSavedLocations(full.lokasi); setAddingNewLoc(false); setSelectedSavedLoc(null); }
            else { setSavedLocations([]); setAddingNewLoc(true); }
        } catch { console.error('Gagal ambil detail pelanggan'); }
        finally { setLookingUp(false); }
    }, []);

    const resetCustomer = () => {
        setFoundCustomer(null); setIsNewCustomer(false); setCustomerId(null);
        setSearchQuery(''); setSearchSuggestions([]); setShowSuggestions(false);
        setSavedLocations([]); setSelectedSavedLoc(null); setAddingNewLoc(true);
        setCustomerPhone(''); setCustomerName(''); setCustomerCompany(''); setCustomerEmail('');
        setCustomerTipe('perorangan');
    };

    // ── Pilih lokasi tersimpan ─────────────────────────────────────────────
    const handleSelectSavedLocation = (loc) => {
        setSelectedSavedLoc(loc);
        setProjectLocation(loc.alamat_lengkap);
        setDistanceKm(loc.jarak_km || 0);
        if (loc.latitude && loc.longitude) {
            setSelectedPos({ lat: parseFloat(loc.latitude), lng: parseFloat(loc.longitude) });
        }
    };

    // ── Map & search handlers ──────────────────────────────────────────────
    const handleSearchLocation = async (e) => {
        e.preventDefault();
        if (!mapSearchQuery) return;
        setIsSearching(true);
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(mapSearchQuery)}&format=json&limit=5&countrycodes=id`);
            setSearchResults(await res.json());
        } catch (err) { console.error(err); }
        finally { setIsSearching(false); }
    };

    const processLocationData = (lat, lon, displayName) => {
        setSelectedPos({ lat, lng: lon });
        setProjectLocation(displayName);
        const isBukittinggi = displayName.toLowerCase().includes('bukittinggi');
        setCityName(isBukittinggi ? 'Bukittinggi' : 'Luar Bukittinggi');
        const R = 6371;
        const dLat = (lat - FACTORY_LOCATION.lat) * Math.PI / 180;
        const dLon = (lon - FACTORY_LOCATION.lng) * Math.PI / 180;
        const a = Math.sin(dLat/2)**2 + Math.cos(FACTORY_LOCATION.lat*Math.PI/180) * Math.cos(lat*Math.PI/180) * Math.sin(dLon/2)**2;
        setDistanceKm((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(2));
        setSelectedSavedLoc(null); // reset pilihan tersimpan jika pin baru
    };

    const handleSelectResult = (result) => {
        setMapSearchQuery(result.display_name); setSearchResults([]);
        processLocationData(parseFloat(result.lat), parseFloat(result.lon), result.display_name);
    };

    const handleMapClick = async (latlng) => {
        try {
            const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latlng.lat}&lon=${latlng.lng}&format=json`);
            const data = await res.json();
            const name = data.display_name || `Lat: ${latlng.lat.toFixed(4)}, Lon: ${latlng.lng.toFixed(4)}`;
            setMapSearchQuery(name);
            processLocationData(latlng.lat, latlng.lng, name);
        } catch { processLocationData(latlng.lat, latlng.lng, 'Titik Peta Custom'); }
    };

    // ── Submit ─────────────────────────────────────────────────────────────
    const isLocationReady = selectedSavedLoc || selectedPos;

    const handleCreateOrder = async (e) => {
        e.preventDefault();
        if (!isLocationReady) return Swal.fire({ title: 'Lokasi Belum Dipilih', text: 'Pilih lokasi tersimpan atau pin lokasi baru di peta.', icon: 'warning', confirmButtonColor: '#f59e0b' });
        if (!customerPhone) return Swal.fire({ title: 'Data Pelanggan Belum Dipilih', text: 'Pilih pelanggan dari daftar atau isi data pelanggan baru.', icon: 'warning', confirmButtonColor: '#f59e0b' });

        setLoading(true);
        try {
            let lokasiId;

            let finalPelangganId = customerId;

            // Jika pelanggan baru, buat dulu di database
            if (isNewCustomer) {
                const pelRes = await api.post('/pelanggan', {
                    no_hp: customerPhone, nama: customerName,
                    tipe: customerTipe, nama_perusahaan: customerCompany || null, email: customerEmail || null,
                    npwp: customerNpwp || null, no_kk: customerNoKk || null,
                });
                finalPelangganId = pelRes.data.id;
            }

            if (selectedSavedLoc) {
                lokasiId = selectedSavedLoc.id;
            } else {
                const lokasiRes = await api.post('/lokasi', {
                    pelanggan_id:    finalPelangganId,
                    nama_lokasi:     projectName || 'Lokasi Proyek',
                    alamat_lengkap:  projectLocation,
                    latitude:        selectedPos.lat,
                    longitude:       selectedPos.lng,
                    jarak_km:        distanceKm,
                });
                lokasiId = lokasiRes.data.id;
            }

            // Hitung dp_jumlah
            const dpJumlah = paymentMethod === 'termin'
                ? Math.round(subTotal * dpPercentage / 100)
                : 0;

            // Buat pesanan
            const res = await api.post('/pesanan', {
                pelanggan_id:      finalPelangganId,
                lokasi_id:         lokasiId,
                kode_mutu:         concreteQuality,
                nama_proyek:       projectName,
                volume_m3:         parseFloat(volume) || null,
                metode_bayar:      paymentMethod,
                dp_jumlah:         dpJumlah,
                dp_persentase:     paymentMethod === 'termin' ? dpPercentage : null,
                tenggat_pelunasan: paymentMethod === 'termin' ? dueDate : null,
                perlu_survei:      needSurvey,
                perlu_uji_lab:     needLabTest,
                perlu_uji_slump:   needSlumpTest,
                perlu_pompa:       needPump,
                tambahan_obat_liter: extraAdditive,
                jadwal_produksi:   needSurvey ? null : jadwalProduksi,
            });

            Swal.fire({
                title: '✅ Pesanan Berhasil Dibuat!',
                html: `<div style="text-align:center"><strong style="font-size:20px;color:#f59e0b">${res.data.orderId}</strong><br/><br/><span style="color:#64748b;font-size:13px">Berikan ID ini kepada pelanggan untuk melacak pesanan.</span></div>`,
                confirmButtonColor: '#f59e0b', confirmButtonText: 'Selesai',
            }).then(() => navigate('/staff/dashboard'));
        } catch (error) {
            Swal.fire({ title: 'Gagal', text: error.response?.data?.message || 'Sistem tidak dapat memproses pesanan.', icon: 'error', confirmButtonColor: '#f59e0b' });
        } finally { setLoading(false); }
    };

    // ── Tentukan apakah perlu tampilkan form lokasi baru ──────────────────
    const showMapSection = addingNewLoc || savedLocations.length === 0;

    return (
        <div style={{ animation: 'fadeUp 0.4s ease-out' }}>
            <style>{`
                @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
                @keyframes spin{to{transform:rotate(360deg)}}
                @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
                input:focus,select:focus,textarea:focus{border-color:#f59e0b!important;box-shadow:0 0 0 3px rgba(245,158,11,0.12)!important;background:#fff!important;}
            `}</style>

            {/* ── Page Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Buat Pesanan Baru</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Isi detail pelanggan dan lokasi proyek. Data pelanggan lama akan otomatis diambil dari database.</p>
                </div>
                <button type="button" onClick={() => navigate('/staff/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#475569', transition: 'all 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                    <ArrowLeft size={14} /> Kembali
                </button>
            </div>

            <form onSubmit={handleCreateOrder}>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 360px', gap: '20px', alignItems: 'start' }} className="form-grid">

                    {/* ── LEFT ── */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                        {/* ─── SECTION 1: Data Pemesan ─── */}
                        <SectionCard icon={ShoppingCart} title="Data Pemesan" color="#f59e0b">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                                {/* ── Autocomplete Search Pelanggan ── */}
                                {!foundCustomer && !isNewCustomer && (
                                <FormField label="Cari Pelanggan">
                                    <div style={{ position: 'relative' }}>
                                        <div style={{ position: 'relative' }}>
                                            <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                                            <input
                                                type="text"
                                                value={searchQuery}
                                                onChange={e => handleSearchInput(e.target.value)}
                                                onFocus={() => searchSuggestions.length > 0 && setShowSuggestions(true)}
                                                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                                                style={{ ...inputStyle, paddingLeft: '36px' }}
                                                placeholder="Ketik nama, perusahaan, atau no HP..."
                                                autoComplete="off"
                                            />
                                            {lookingUp && <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', borderRadius: '50%', border: '2px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />}
                                        </div>
                                        {/* Dropdown suggestions */}
                                        {showSuggestions && searchSuggestions.length > 0 && (
                                            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', marginTop: '4px', overflow: 'hidden' }}>
                                                {searchSuggestions.map(s => (
                                                    <div key={s.no_hp} onMouseDown={() => selectCustomer(s)}
                                                        style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                                        onMouseEnter={e => e.currentTarget.style.background = '#fffbeb'}
                                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                                        <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: s.tipe === 'perusahaan' ? '#eff6ff' : '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                            {s.tipe === 'perusahaan' ? <Building size={14} color="#3b82f6" /> : <User size={14} color="#16a34a" />}
                                                        </div>
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{s.nama}</div>
                                                            <div style={{ fontSize: '11px', color: '#64748b' }}>{s.tipe === 'perusahaan' && s.nama_perusahaan ? `${s.nama_perusahaan} · ` : ''}{s.no_hp}</div>
                                                        </div>
                                                        <span style={{ fontSize: '10px', fontWeight: 700, background: s.tipe === 'perusahaan' ? '#eff6ff' : '#f0fdf4', color: s.tipe === 'perusahaan' ? '#3b82f6' : '#16a34a', border: `1px solid ${s.tipe === 'perusahaan' ? '#bfdbfe' : '#86efac'}`, borderRadius: '6px', padding: '2px 7px', flexShrink: 0 }}>
                                                            {s.tipe === 'perusahaan' ? 'Perusahaan' : 'Perorangan'}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {/* Tidak ditemukan */}
                                        {showSuggestions && searchSuggestions.length === 0 && searchQuery.length >= 2 && (
                                            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', marginTop: '4px', padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: '12px', color: '#94a3b8' }}>Pelanggan tidak ditemukan</span>
                                                <button type="button" onMouseDown={() => { setIsNewCustomer(true); setShowSuggestions(false); }}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 800, color: '#0f172a' }}>
                                                    <Plus size={11} /> Buat Baru
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </FormField>
                                )}

                                {/* Card pelanggan terpilih */}
                                {foundCustomer && (
                                    <CustomerFoundCard customer={foundCustomer} onReset={resetCustomer} />
                                )}

                                {/* Form pelanggan BARU */}
                                {isNewCustomer && (
                                    <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: '12px', padding: '16px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 800, color: '#d97706' }}>✦ Pelanggan Baru</span>
                                            <button type="button" onClick={resetCustomer} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#94a3b8', lineHeight: 1 }}>×</button>
                                        </div>
                                        {/* Tipe */}
                                        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                                            {['perorangan', 'perusahaan'].map(t => (
                                                <label key={t} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 12px', background: customerTipe === t ? (t === 'perusahaan' ? '#eff6ff' : '#f0fdf4') : '#fff', border: `1.5px solid ${customerTipe === t ? (t === 'perusahaan' ? '#93c5fd' : '#86efac') : '#e2e8f0'}`, borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' }}>
                                                    <input type="radio" name="tipe" value={t} checked={customerTipe === t} onChange={() => setCustomerTipe(t)} style={{ display: 'none' }} />
                                                    {t === 'perusahaan' ? <Building size={13} color={customerTipe === t ? '#3b82f6' : '#94a3b8'} /> : <User size={13} color={customerTipe === t ? '#16a34a' : '#94a3b8'} />}
                                                    <span style={{ fontSize: '12px', fontWeight: 700, color: customerTipe === t ? (t === 'perusahaan' ? '#2563eb' : '#16a34a') : '#64748b', textTransform: 'capitalize' }}>{t}</span>
                                                </label>
                                            ))}
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                            <FormField label="No. WhatsApp *">
                                                <input type="text" required value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} style={inputStyle} placeholder="08xx-xxxx-xxxx" />
                                            </FormField>
                                            <FormField label="Nama Lengkap *">
                                                <input type="text" required value={customerName} onChange={e => setCustomerName(e.target.value)} style={inputStyle} placeholder="Nama pelanggan..." />
                                            </FormField>
                                            {customerTipe === 'perusahaan' && (
                                                <div style={{ gridColumn: '1 / -1' }}>
                                                    <FormField label="Nama Perusahaan *">
                                                        <input type="text" required value={customerCompany} onChange={e => setCustomerCompany(e.target.value)} style={inputStyle} placeholder="CV/PT/UD..." />
                                                    </FormField>
                                                </div>
                                            )}
                                            <div style={{ gridColumn: '1 / -1' }}>
                                                <FormField label="Email (Opsional)">
                                                    <input type="email" value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} style={inputStyle} placeholder="email@contoh.com" />
                                                </FormField>
                                            </div>
                                            {/* NPWP — wajib untuk perusahaan, opsional untuk perorangan */}
                                            <FormField label={`NPWP ${customerTipe === 'perusahaan' ? '*' : '(Opsional)'}`}>
                                                <input type="text" value={customerNpwp} onChange={e => setCustomerNpwp(e.target.value)}
                                                    required={customerTipe === 'perusahaan'}
                                                    style={inputStyle} placeholder="00.000.000.0-000.000" />
                                            </FormField>
                                            {/* No. KK — hanya untuk perorangan */}
                                            {customerTipe === 'perorangan' && (
                                                <FormField label="No. KK (Opsional)">
                                                    <input type="text" value={customerNoKk} onChange={e => setCustomerNoKk(e.target.value)}
                                                        style={inputStyle} placeholder="16 digit Nomor KK" maxLength={16} />
                                                </FormField>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Nama Proyek */}
                                <FormField label="Nama / Detail Proyek">
                                    <input type="text" required value={projectName} onChange={e => setProjectName(e.target.value)} style={inputStyle} placeholder="Cth: Perumahan Grand Puri Blok C" />
                                </FormField>
                            </div>
                        </SectionCard>

                        {/* ─── SECTION 2: Lokasi Proyek ─── */}
                        <SectionCard icon={MapPin} title="Lokasi Proyek & Estimasi Jarak" color="#3b82f6">

                            {/* Jika ada customer lama dengan lokasi tersimpan */}
                            {foundCustomer && savedLocations.length > 0 && (
                                <div style={{ marginBottom: '20px' }}>
                                    <SavedLocationPicker
                                        locations={savedLocations}
                                        selectedId={selectedSavedLoc?.id}
                                        onSelect={handleSelectSavedLocation}
                                        onAddNew={() => { setAddingNewLoc(true); setSelectedSavedLoc(null); }}
                                    />
                                </div>
                            )}

                            {/* Tampilkan Peta jika: pelanggan baru, tidak ada lokasi tersimpan, atau pilih tambah baru */}
                            {showMapSection && (
                                <>
                                    {foundCustomer && savedLocations.length > 0 && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                                            <button type="button" onClick={() => { setAddingNewLoc(false); setSelectedPos(null); }}
                                                style={{ fontSize: '12px', fontWeight: 700, color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer', padding: '0' }}>
                                                ← Kembali ke Lokasi Tersimpan
                                            </button>
                                        </div>
                                    )}

                                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', fontSize: '12px', color: '#1d4ed8', fontWeight: 600 }}>
                                        📌 Pin lokasi proyek baru di peta atau cari via pencarian
                                    </div>

                                    {/* Smart search */}
                                    <FormField label="Pencarian Lokasi Cerdas">
                                        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', position: 'relative' }}>
                                            <input type="text" value={mapSearchQuery} onChange={e => setMapSearchQuery(e.target.value)}
                                                placeholder="Ketik nama daerah (cth: Bukittinggi, Agam...)"
                                                style={{ ...inputStyle, flex: 1 }}
                                                onFocus={e => { e.target.style.borderColor = '#3b82f6'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.12)'; e.target.style.background = '#fff'; }}
                                                onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; e.target.style.background = '#f8fafc'; }}
                                            />
                                            <button type="button" onClick={handleSearchLocation} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: '13px', padding: '0 18px', borderRadius: '10px', border: 'none', cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s' }}
                                                onMouseEnter={e => e.currentTarget.style.background = '#f59e0b'}
                                                onMouseLeave={e => e.currentTarget.style.background = '#0f172a'}>
                                                {isSearching ? <div style={{ width: '14px', height: '14px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'spin 0.8s linear infinite' }} /> : <Search size={15} />}
                                                Cari
                                            </button>
                                            {searchResults.length > 0 && (
                                                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '8px', background: '#fff', border: '1.5px solid #f59e0b', borderRadius: '14px', boxShadow: '0 10px 30px rgba(0,0,0,0.12)', zIndex: 20, maxHeight: '260px', overflowY: 'auto' }}>
                                                    {searchResults.map((res, i) => (
                                                        <div key={i} onClick={() => handleSelectResult(res)}
                                                            style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                                            onMouseEnter={e => e.currentTarget.style.background = '#fffbeb'}
                                                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                                            <MapIcon size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
                                                            <p style={{ fontSize: '13px', color: '#475569', fontWeight: 600, lineHeight: 1.5, margin: 0 }}>{res.display_name}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </FormField>

                                    {/* Map */}
                                    <div style={{ height: '260px', borderRadius: '12px', overflow: 'hidden', border: '1.5px solid #e2e8f0', marginBottom: '14px' }}>
                                        <MapContainer center={selectedPos || FACTORY_LOCATION} zoom={11} style={{ height: '100%', width: '100%' }}>
                                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                            <Marker position={FACTORY_LOCATION} opacity={0.5} />
                                            {selectedPos && <Marker position={selectedPos} />}
                                            <LocationPicker setLocation={setSelectedPos} handleMapClick={handleMapClick} />
                                        </MapContainer>
                                    </div>

                                    {/* Distance info */}
                                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', marginBottom: '14px' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '3px' }}>Jarak Aktual</div>
                                                <div style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>{distanceKm} <span style={{ fontSize: '12px', fontWeight: 600 }}>km</span></div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '3px' }}>Kota</div>
                                                <span style={{ fontSize: '12px', fontWeight: 700, background: cityName === 'Bukittinggi' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${cityName === 'Bukittinggi' ? '#86efac' : '#fca5a5'}`, color: cityName === 'Bukittinggi' ? '#16a34a' : '#dc2626', borderRadius: '6px', padding: '3px 8px' }}>
                                                    {cityName || 'Belum Dipilih'}
                                                </span>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '3px' }}>Aditif Jarak</div>
                                                <div style={{ fontSize: '18px', fontWeight: 900, color: extraAdditive > 0 ? '#ef4444' : '#0f172a' }}>+{extraAdditive} <span style={{ fontSize: '12px', fontWeight: 600 }}>Liter</span></div>
                                            </div>
                                        </div>
                                    </div>

                                    <FormField label="Alamat Lengkap (Patokan Manual)">
                                        <textarea required={showMapSection && !selectedSavedLoc} value={projectLocation} onChange={e => setProjectLocation(e.target.value)} rows="3"
                                            style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                                            placeholder="Ketik nama gang, nomor rumah, atau patokan jelas..." />
                                    </FormField>
                                </>
                            )}

                            {/* Info lokasi terpilih (jika dari tersimpan) */}
                            {selectedSavedLoc && !addingNewLoc && (
                                <div style={{ background: '#eff6ff', border: '1.5px solid #93c5fd', borderRadius: '12px', padding: '14px 18px', marginTop: '12px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#2563eb', marginBottom: '6px' }}>✓ Lokasi Terpilih: {selectedSavedLoc.nama_lokasi}</div>
                                    <div style={{ fontSize: '12px', color: '#475569' }}>{selectedSavedLoc.alamat_lengkap}</div>
                                    {selectedSavedLoc.jarak_km > 0 && (
                                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                                            📏 {selectedSavedLoc.jarak_km} km · Aditif: +{extraAdditive} Liter
                                        </div>
                                    )}
                                </div>
                            )}
                        </SectionCard>
                    </div>

                    {/* ── RIGHT: Mutu + Invoice ── */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                        {/* Mutu & Opsional */}
                        <SectionCard icon={Calculator} title="Mutu & Opsi Layanan" color="#10b981">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                                <FormField label="Kualitas Beton Mutu">
                                    <select value={concreteQuality} onChange={e => setConcreteQuality(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                                        {priceList.length > 0 ? priceList.filter(p => p.aktif).map(p => (
                                            <option key={p.kode} value={p.kode}>
                                                {p.kode} — Rp {Number(p.harga_per_m3).toLocaleString('id-ID')}/m³
                                            </option>
                                        )) : <option>Memuat daftar mutu...</option>}
                                    </select>
                                </FormField>

                                <FormField label="Volume (m³)">
                                    <input type="number" step="0.1" value={volume} onChange={e => setVolume(e.target.value)}
                                        disabled={needSurvey}
                                        style={{ ...inputStyle, marginBottom: '10px', opacity: needSurvey ? 0.6 : 1, cursor: needSurvey ? 'not-allowed' : 'text', background: needSurvey ? '#e2e8f0' : '#f8fafc' }}
                                        placeholder={needSurvey ? 'Dikosongkan untuk survey...' : 'Ketik volume...'} />
                                    <CheckboxItem checked={needSurvey} onChange={e => { setNeedSurvey(e.target.checked); if (e.target.checked) setVolume(''); }}
                                        label="Minta Survey Lokasi Lapangan"
                                        subLabel="Volume final akan diinput setelah survey" />
                                </FormField>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '4px' }}>Jadwal Produksi</div>
                                    <FormField label="Kapan Beton Harus Diproduksi?">
                                        <input type="datetime-local" value={jadwalProduksi} onChange={e => setJadwalProduksi(e.target.value)}
                                            required={!needSurvey}
                                            disabled={needSurvey}
                                            style={{ ...inputStyle, opacity: needSurvey ? 0.6 : 1, cursor: needSurvey ? 'not-allowed' : 'text', background: needSurvey ? '#e2e8f0' : '#f8fafc' }} />
                                    </FormField>
                                    {needSurvey && <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 700, marginTop: '-4px' }}>*Jadwal produksi akan diatur bersamaan saat input volume setelah survei selesai.</div>}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '4px' }}>Layanan Tambahan</div>
                                    <CheckboxItem checked={needPump} onChange={e => setNeedPump(e.target.checked)}
                                        label="Sewa Mesin Pompa Beton" subLabel="+ Rp 500.000" />
                                    <CheckboxItem checked={needLabTest} onChange={e => setNeedLabTest(e.target.checked)}
                                        label="Uji Mutu Lab (Kuat Tekan)" subLabel="Ditanggung perusahaan" />
                                    <CheckboxItem checked={needSlumpTest} onChange={e => setNeedSlumpTest(e.target.checked)}
                                        label="Uji Slump (Daya Sebar Cair)" subLabel="Ditanggung perusahaan" />
                                </div>
                            </div>
                        </SectionCard>

                        {/* Invoice Summary */}
                        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                            <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #f1f5f9' }}>
                                <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>Estimasi Invoice</h2>
                            </div>
                            <div style={{ padding: '20px 24px' }}>

                                {/* Total */}
                                <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '14px', padding: '20px', textAlign: 'center', marginBottom: '20px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '6px' }}>Total Estimasi</div>
                                    <div style={{ fontSize: '28px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px' }}>
                                        Rp {subTotal.toLocaleString('id-ID')}
                                    </div>
                                </div>

                                {/* Line items */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: '#64748b' }}>Beton ({concreteQuality}) × {volume || '0'} m³</span>
                                        <span style={{ fontWeight: 700, color: '#0f172a' }}>Rp {(selectedPrice * (parseFloat(volume) || 0)).toLocaleString('id-ID')}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: '#10b981', fontWeight: 600 }}>✓ Ongkos Kirim</span>
                                        <span style={{ fontWeight: 700, color: '#10b981' }}>GRATIS</span>
                                    </div>
                                    {needPump && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                            <span style={{ color: '#64748b' }}>Pompa Beton</span>
                                            <span style={{ fontWeight: 700, color: '#d97706' }}>+ Rp 500.000</span>
                                        </div>
                                    )}
                                    {extraAdditive > 0 && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                            <span style={{ color: '#64748b' }}>Aditif Jarak ({extraAdditive}L)</span>
                                            <span style={{ fontWeight: 700, color: '#94a3b8' }}>Ditanggung perusahaan</span>
                                        </div>
                                    )}
                                </div>

                                {/* Payment method */}
                                <div style={{ paddingTop: '16px', borderTop: '1px solid #f1f5f9', marginBottom: '16px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '10px' }}>Skema Pembayaran</div>
                                    <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={{ ...inputStyle, cursor: 'pointer', fontWeight: 700 }}>
                                        <option value="tunai">💵 Dibayar Lunas (Tunai)</option>
                                        <option value="termin">📋 Termin / DP + Pelunasan</option>
                                        <option value="tempo">🏢 Tagihan Bulanan (Tempo B2B)</option>
                                    </select>

                                    {paymentMethod === 'termin' && (
                                        <div style={{ marginTop: '14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '16px' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#d97706', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
                                                Persentase DP: <span style={{ fontSize: '18px', fontWeight: 900 }}>{dpPercentage}%</span>
                                            </div>
                                            <input type="range" min="10" max="90" step="5" value={dpPercentage}
                                                onChange={e => setDpPercentage(parseInt(e.target.value))}
                                                style={{ width: '100%', accentColor: '#f59e0b', marginBottom: '12px' }} />
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, color: '#92400e', paddingTop: '10px', borderTop: '1px solid #fde68a', marginBottom: '12px' }}>
                                                <span>DP: Rp {(subTotal * dpPercentage / 100).toLocaleString('id-ID')}</span>
                                                <span>Sisa: Rp {(subTotal * (100 - dpPercentage) / 100).toLocaleString('id-ID')}</span>
                                            </div>
                                            <FormField label="Jatuh Tempo Pelunasan">
                                                <input type="date" required={paymentMethod === 'termin'} value={dueDate}
                                                    onChange={e => setDueDate(e.target.value)} style={inputStyle} />
                                            </FormField>
                                        </div>
                                    )}

                                    {paymentMethod === 'tempo' && (
                                        <div style={{ marginTop: '14px', background: '#eff6ff', border: '1.5px solid #93c5fd', borderRadius: '12px', padding: '16px' }}>
                                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#1d4ed8', marginBottom: '4px' }}>
                                                ✓ Tanpa DP (Bypass ke Antrean Produksi)
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#3b82f6', lineHeight: 1.4, marginBottom: '12px' }}>
                                                Order ini akan melewati tahap "Menunggu Pembayaran". Sisa tagihan akan digabungkan ke Invoice Kolektif Bulanan.
                                            </div>
                                            <FormField label="Jatuh Tempo Pelunasan (Opsional)">
                                                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={inputStyle} />
                                            </FormField>
                                        </div>
                                    )}
                                </div>

                                {/* Warning lokasi */}
                                {!isLocationReady && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px' }}>
                                        <AlertCircle size={14} color="#ef4444" />
                                        <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: 600 }}>
                                            {foundCustomer && savedLocations.length > 0 ? 'Pilih lokasi tersimpan atau pin lokasi baru' : 'Pin lokasi di peta belum dipasang'}
                                        </span>
                                    </div>
                                )}

                                {/* Submit */}
                                <button type="submit" disabled={loading || !isLocationReady} style={{
                                    width: '100%', padding: '14px',
                                    background: loading || !isLocationReady ? '#f1f5f9' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                                    color: loading || !isLocationReady ? '#94a3b8' : '#0f172a',
                                    fontWeight: 900, fontSize: '14px', letterSpacing: '0.5px', textTransform: 'uppercase',
                                    borderRadius: '12px', border: 'none', cursor: loading || !isLocationReady ? 'not-allowed' : 'pointer',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                                    boxShadow: loading || !isLocationReady ? 'none' : '0 8px 24px rgba(245,158,11,0.3)',
                                    transition: 'all 0.2s',
                                }}
                                    onMouseEnter={e => { if (!loading && isLocationReady) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 12px 28px rgba(245,158,11,0.4)'; } }}
                                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = loading || !isLocationReady ? 'none' : '0 8px 24px rgba(245,158,11,0.3)'; }}
                                >
                                    {loading
                                        ? <><div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid #cbd5e1', borderTopColor: '#64748b', animation: 'spin 0.8s linear infinite' }} /> Memproses...</>
                                        : <>Daftarkan Pesanan</>
                                    }
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </form>

            <style>{`
                @media(max-width:900px){ .form-grid{grid-template-columns:1fr!important} .form-cols{grid-template-columns:1fr!important} }
            `}</style>
        </div>
    );
}

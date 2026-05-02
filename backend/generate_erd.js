const fs = require('fs');

const T = (name, group, fields) => ({ name, group, fields });
const F = (key, name, type) => ({ key, name, type });

const tables = [
  T("pengguna","usr",[F("PK","username","VARCHAR(50)"),F("","nama_lengkap","VARCHAR(100)"),F("","password_hash","VARCHAR(255)"),F("","peran","ENUM(...)"),F("","no_hp","VARCHAR(20)"),F("","aktif","BOOLEAN"),F("","login_terakhir","TIMESTAMP"),F("","dibuat_pada","TIMESTAMP")]),
  T("parameter_sistem","usr",[F("PK","kunci","VARCHAR(50)"),F("","nilai","VARCHAR(255)"),F("","keterangan","VARCHAR(255)")]),
  T("log_aktivitas","usr",[F("PK","id","INT"),F("FK","pengguna","VARCHAR(50)"),F("","aksi","VARCHAR(255)"),F("","detail","TEXT"),F("","ip_address","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP")]),
  T("pelanggan","mst",[F("PK","id","INT"),F("","no_hp","VARCHAR(20)"),F("","nama","VARCHAR(100)"),F("","nama_perusahaan","VARCHAR(150)"),F("","email","VARCHAR(100)"),F("","no_hp_alternatif","VARCHAR(20)"),F("","tipe","ENUM(perorangan,perusahaan)"),F("","npwp","VARCHAR(30)"),F("","no_kk","VARCHAR(30)"),F("","catatan","TEXT"),F("","dibuat_pada","TIMESTAMP"),F("","diperbarui_pada","TIMESTAMP")]),
  T("lokasi_proyek","mst",[F("PK","id","INT"),F("FK","pelanggan_id","INT"),F("","nama_lokasi","VARCHAR(150)"),F("","alamat_lengkap","TEXT"),F("","latitude","DECIMAL(10,8)"),F("","longitude","DECIMAL(11,8)"),F("","jarak_km","DECIMAL(10,2)"),F("","dibuat_pada","TIMESTAMP")]),
  T("mutu_beton","mst",[F("PK","kode","VARCHAR(20)"),F("","harga_per_m3","DECIMAL(15,2)"),F("","deskripsi","VARCHAR(255)"),F("","resep_semen_kg","DECIMAL"),F("","resep_pasir_kg","DECIMAL"),F("","resep_split_kg","DECIMAL"),F("","resep_obat_liter","DECIMAL"),F("","resep_air_liter","DECIMAL"),F("","aktif","BOOLEAN"),F("","diperbarui_pada","TIMESTAMP")]),
  T("log_harga_mutu","mst",[F("PK","id","INT"),F("FK","kode_mutu","VARCHAR(20)"),F("","harga_lama","DECIMAL"),F("","harga_baru","DECIMAL"),F("FK","diubah_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP")]),
  T("kendaraan","knd",[F("PK","no_polisi","VARCHAR(20)"),F("","jenis","ENUM(mixer,pompa)"),F("","kapasitas_m3","DECIMAL"),F("","nama_pengemudi","VARCHAR(100)"),F("","no_hp_pengemudi","VARCHAR(20)"),F("","status","ENUM(siaga,bertugas,servis)"),F("","dibuat_pada","TIMESTAMP")]),
  T("bahan_baku","knd",[F("PK","nama","VARCHAR(50)"),F("","satuan","VARCHAR(20)"),F("","stok_saat_ini","DECIMAL(15,2)"),F("","stok_minimum","DECIMAL(15,2)")]),
  T("pesanan","psn",[F("PK","id","VARCHAR(20)"),F("FK","pelanggan_id","INT"),F("FK","lokasi_id","INT"),F("FK","kode_mutu","VARCHAR(20)"),F("","harga_snapshot_per_m3","DECIMAL"),F("","nama_proyek","VARCHAR(255)"),F("","volume_m3","DECIMAL"),F("","perlu_survei","BOOLEAN"),F("","jadwal_survei","DATETIME"),F("","perlu_uji_lab","BOOLEAN"),F("","perlu_uji_slump","BOOLEAN"),F("","perlu_pompa","BOOLEAN"),F("","tambahan_obat_liter","DECIMAL"),F("","biaya_pompa_snapshot","DECIMAL"),F("","biaya_obat_snapshot","DECIMAL"),F("","metode_bayar","ENUM(tunai,termin,tempo)"),F("","dp_jumlah","DECIMAL"),F("","dp_persentase","INT"),F("","tenggat_pelunasan","DATE"),F("","status","ENUM(...)"),F("FK","dibuat_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP"),F("","diperbarui_pada","TIMESTAMP"),F("","jadwal_produksi","DATETIME"),F("","petugas_survei","VARCHAR(50)"),F("","waktu_survei","DATETIME"),F("","hasil_catatan","TEXT"),F("","hasil_volume_est","DECIMAL"),F("","foto_survei","VARCHAR(255)"),F("","dpp","DECIMAL(15,2)"),F("","ppn_persentase","DECIMAL(5,2)"),F("","ppn","DECIMAL(15,2)")]),
  T("log_status_pesanan","psn",[F("PK","id","INT"),F("FK","pesanan_id","VARCHAR(20)"),F("","status_dari","VARCHAR(50)"),F("","status_ke","VARCHAR(50)"),F("FK","diubah_oleh","VARCHAR(50)"),F("","keterangan","TEXT"),F("","dibuat_pada","TIMESTAMP")]),
  T("produksi","prd",[F("PFK","pesanan_id","VARCHAR(20)"),F("","semen_terpakai_kg","DECIMAL"),F("","pasir_terpakai_kg","DECIMAL"),F("","split_terpakai_kg","DECIMAL"),F("","obat_terpakai_liter","DECIMAL"),F("","air_terpakai_liter","DECIMAL"),F("","hasil_uji_lab","VARCHAR(255)"),F("","file_uji_lab","VARCHAR(255)"),F("","uji_lab_pada","DATETIME"),F("FK","uji_lab_oleh","VARCHAR(50)"),F("FK","dikerjakan_oleh","VARCHAR(50)"),F("","dimulai_pada","DATETIME"),F("","selesai_pada","DATETIME"),F("","dibuat_pada","TIMESTAMP")]),
  T("pengiriman","prd",[F("PFK","pesanan_id","VARCHAR(20)"),F("UK","nomor_surat_jalan","VARCHAR(30)"),F("","file_surat_jalan","VARCHAR(255)"),F("FK","pic_lapangan","VARCHAR(50)"),F("FK","no_polisi_pompa","VARCHAR(20)"),F("","hasil_uji_slump","VARCHAR(50)"),F("","foto_uji_slump","VARCHAR(255)"),F("","uji_slump_pada","DATETIME"),F("","selesai_bongkar_pada","DATETIME"),F("FK","selesai_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP")]),
  T("detail_kendaraan_kirim","prd",[F("PFK","pesanan_id","VARCHAR(20)"),F("PFK","no_polisi","VARCHAR(20)"),F("","volume_muatan_m3","DECIMAL"),F("","status","ENUM(antri,berangkat,tiba,selesai_bongkar)"),F("","berangkat_pada","DATETIME"),F("","tiba_pada","DATETIME"),F("","selesai_bongkar_pada","DATETIME"),F("","dibuat_pada","TIMESTAMP")]),
  T("tagihan_kolektif","keu",[F("PK","nomor_kolektif","VARCHAR(50)"),F("FK","pelanggan_id","INT"),F("FK","lokasi_id","INT"),F("","periode_bulan","VARCHAR(20)"),F("","total_dpp","DECIMAL(15,2)"),F("","total_ppn","DECIMAL(15,2)"),F("","grand_total","DECIMAL(15,2)"),F("","status","ENUM(...)"),F("","file_invoice","VARCHAR(255)"),F("","file_bukti_bayar","VARCHAR(255)"),F("","catatan","TEXT"),F("FK","dibuat_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP"),F("","diperbarui_pada","TIMESTAMP")]),
  T("invoice","keu",[F("PK","nomor_invoice","VARCHAR(50)"),F("UK","pesanan_id","VARCHAR(20)"),F("","tanggal_terbit","DATE"),F("","jatuh_tempo","DATE"),F("","total_dpp","DECIMAL(15,2)"),F("","total_ppn","DECIMAL(15,2)"),F("","grand_total","DECIMAL(15,2)"),F("","sisa_tagihan","DECIMAL(15,2)"),F("","status_pembayaran","ENUM(belum_bayar,sebagian,lunas)"),F("","file_invoice_pdf","VARCHAR(255)"),F("FK","nomor_kolektif","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP"),F("","diperbarui_pada","TIMESTAMP")]),
  T("pembayaran","keu",[F("PK","nomor_kwitansi","VARCHAR(50)"),F("FK","nomor_invoice","VARCHAR(50)"),F("","jenis","ENUM(dp,pelunasan,tunai)"),F("","jumlah","DECIMAL(15,2)"),F("","file_bukti","VARCHAR(255)"),F("","status","ENUM(menunggu_review,disetujui,ditolak)"),F("","catatan_verifikator","TEXT"),F("FK","diverifikasi_oleh","VARCHAR(50)"),F("","diverifikasi_pada","DATETIME"),F("","dibuat_pada","TIMESTAMP")]),
  T("pengajuan_stok","stk",[F("PK","nomor_pengajuan","VARCHAR(30)"),F("FK","diajukan_oleh","VARCHAR(50)"),F("","status","ENUM(menunggu,disetujui,ditolak,selesai)"),F("","alasan_tolak","TEXT"),F("","dibuat_pada","TIMESTAMP"),F("","diperbarui_pada","TIMESTAMP")]),
  T("item_pengajuan_stok","stk",[F("PFK","nomor_pengajuan","VARCHAR(30)"),F("PFK","nama_bahan","VARCHAR(50)"),F("","qty_diajukan","DECIMAL"),F("","alasan","TEXT"),F("","qty_dibeli","DECIMAL"),F("","qty_diterima","DECIMAL")]),
  T("pembelian_stok","stk",[F("PK","id","INT"),F("FK","nomor_pengajuan","VARCHAR(30)"),F("FK","nama_bahan","VARCHAR(50)"),F("","qty_dibeli","DECIMAL"),F("","total_biaya","DECIMAL"),F("","tanggal_beli","DATE"),F("","catatan","TEXT"),F("FK","dibuat_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP")]),
  T("penerimaan_stok","stk",[F("PK","id","INT"),F("FK","pembelian_stok_id","INT"),F("","qty_diterima","DECIMAL"),F("","tanggal_terima","DATE"),F("","catatan","TEXT"),F("FK","diterima_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP")]),
  T("mutasi_stok","stk",[F("PK","id","INT"),F("FK","nama_bahan","VARCHAR(50)"),F("","jenis_mutasi","ENUM(masuk,keluar)"),F("","jumlah","DECIMAL"),F("","referensi_tipe","VARCHAR(20)"),F("","referensi_id","VARCHAR(30)"),F("FK","dicatat_oleh","VARCHAR(50)"),F("","dibuat_pada","TIMESTAMP")]),
];

const relations = [
  {from:"log_aktivitas",to:"pengguna"},
  {from:"lokasi_proyek",to:"pelanggan"},
  {from:"log_harga_mutu",to:"mutu_beton"},
  {from:"log_harga_mutu",to:"pengguna"},
  {from:"pesanan",to:"pelanggan"},
  {from:"pesanan",to:"mutu_beton"},
  {from:"pesanan",to:"lokasi_proyek"},
  {from:"pesanan",to:"pengguna"},
  {from:"log_status_pesanan",to:"pesanan"},
  {from:"log_status_pesanan",to:"pengguna"},
  {from:"produksi",to:"pesanan",type:"1:1"},       // PFK = PK sekaligus
  {from:"produksi",to:"pengguna"},
  {from:"pengiriman",to:"pesanan",type:"1:1"},     // PFK = PK sekaligus
  {from:"pengiriman",to:"pengguna"},
  {from:"pengiriman",to:"kendaraan"},
  {from:"detail_kendaraan_kirim",to:"pengiriman"},
  {from:"detail_kendaraan_kirim",to:"kendaraan"},
  {from:"tagihan_kolektif",to:"pelanggan"},
  {from:"tagihan_kolektif",to:"lokasi_proyek"},
  {from:"invoice",to:"pesanan",type:"1:1"},        // UNIQUE KEY pesanan_id
  {from:"invoice",to:"tagihan_kolektif"},
  {from:"pembayaran",to:"invoice"},
  {from:"pembayaran",to:"pengguna"},
  {from:"pengajuan_stok",to:"pengguna"},
  {from:"item_pengajuan_stok",to:"pengajuan_stok"},
  {from:"item_pengajuan_stok",to:"bahan_baku"},
  {from:"pembelian_stok",to:"pengajuan_stok"},
  {from:"pembelian_stok",to:"bahan_baku"},
  {from:"pembelian_stok",to:"pengguna"},
  {from:"penerimaan_stok",to:"pembelian_stok"},
  {from:"penerimaan_stok",to:"pengguna"},
  {from:"mutasi_stok",to:"bahan_baku"},
  {from:"mutasi_stok",to:"pengguna"},
];

const colors = {
  usr: "fillColor=#f8cecc;strokeColor=#b85450;",
  mst: "fillColor=#ffe6cc;strokeColor=#d79b00;",
  knd: "fillColor=#fff2cc;strokeColor=#d6b656;",
  psn: "fillColor=#dae8fc;strokeColor=#6c8ebf;",
  prd: "fillColor=#e1d5e7;strokeColor=#9673a6;",
  keu: "fillColor=#d5e8d4;strokeColor=#82b366;",
  stk: "fillColor=#f0f0f0;strokeColor=#666666;",
};

// Column positions: 7 groups side by side
const groupCol = {usr:0, mst:1, knd:2, psn:3, prd:4, keu:5, stk:6};
const currentY = [0,0,0,0,0,0,0];
const W = 280, ROW_H = 30, GAP_X = 160, GAP_Y = 60, START_X = 40, START_Y = 40;

let id = 10;
const getId = () => (id++).toString();
const tableIds = {};

let xml = `<?xml version="1.0" encoding="UTF-8"?>
<mxfile host="app.diagrams.net">
  <diagram name="ERD PMB ReadyMix 3NF">
    <mxGraphModel dx="1422" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="3508" pageHeight="2480" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
`;

tables.forEach(t => {
  const col = groupCol[t.group];
  const x = START_X + col * (W + GAP_X);
  const y = START_Y + currentY[col];
  const h = 30 + t.fields.length * ROW_H;
  currentY[col] += h + GAP_Y;

  const tid = getId();
  tableIds[t.name] = tid;

  const style = `shape=table;startSize=30;container=1;collapsible=0;childLayout=tableLayout;fontStyle=1;align=center;${colors[t.group]}`;
  xml += `        <mxCell id="${tid}" value="${t.name}" style="${style}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${W}" height="${h}" as="geometry" />
        </mxCell>\n`;

  let ry = 30;
  t.fields.forEach(f => {
    const rid = getId();
    xml += `        <mxCell id="${rid}" value="" style="shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;top=0;left=0;bottom=0;right=0;collapsible=0;dropTarget=0;fillColor=none;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;" vertex="1" parent="${tid}">
          <mxGeometry y="${ry}" width="${W}" height="${ROW_H}" as="geometry" />
        </mxCell>\n`;

    const bold = f.key !== "" ? "fontStyle=1;" : "";
    const c1 = getId();
    xml += `        <mxCell id="${c1}" value="${f.key}" style="shape=partialRectangle;html=1;whiteSpace=wrap;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;fontStyle=1;" vertex="1" parent="${rid}">
          <mxGeometry width="50" height="${ROW_H}" as="geometry" />
        </mxCell>\n`;
    const c2 = getId();
    xml += `        <mxCell id="${c2}" value="${f.name}" style="shape=partialRectangle;html=1;whiteSpace=wrap;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;${bold}" vertex="1" parent="${rid}">
          <mxGeometry x="50" width="130" height="${ROW_H}" as="geometry" />
        </mxCell>\n`;
    const c3 = getId();
    xml += `        <mxCell id="${c3}" value="${f.type}" style="shape=partialRectangle;html=1;whiteSpace=wrap;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;" vertex="1" parent="${rid}">
          <mxGeometry x="180" width="100" height="${ROW_H}" as="geometry" />
        </mxCell>\n`;
    ry += ROW_H;
  });
});

relations.forEach(r => {
  const eid = getId();
  // 1:1 → ERone di kedua ujung | 1:N → ERmany di sisi from, ERone di sisi to
  const style = r.type === '1:1'
    ? "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=ERmandOne;startArrow=ERmandOne;endFill=0;startFill=0;"
    : "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=ERmandOne;startArrow=ERmany;endFill=0;";
  xml += `        <mxCell id="${eid}" style="${style}" edge="1" parent="1" source="${tableIds[r.from]}" target="${tableIds[r.to]}">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>\n`;
});

xml += `      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

fs.writeFileSync('ERD_ReadyMix.drawio', xml);
console.log('Done! Tables:', Object.keys(tableIds).length, '| Relations:', relations.length);

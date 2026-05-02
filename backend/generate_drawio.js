const fs = require('fs');

const tables = [
  {
    name: "pengguna", group: "pengguna",
    fields: [
      { key: "PK", name: "username", type: "VARCHAR(50)" },
      { key: "", name: "nama_lengkap", type: "VARCHAR(100)" },
      { key: "", name: "password_hash", type: "VARCHAR(255)" },
      { key: "", name: "peran", type: "VARCHAR(50)" },
      { key: "", name: "no_hp", type: "VARCHAR(20)" },
      { key: "", name: "aktif", type: "BOOLEAN" },
      { key: "", name: "login_terakhir", type: "TIMESTAMP" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "parameter_sistem", group: "pengguna",
    fields: [
      { key: "PK", name: "kunci", type: "VARCHAR(50)" },
      { key: "", name: "nilai", type: "VARCHAR(255)" },
      { key: "", name: "keterangan", type: "VARCHAR(255)" }
    ]
  },
  {
    name: "log_aktivitas", group: "pengguna",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "pengguna", type: "VARCHAR(50)" },
      { key: "", name: "aksi", type: "VARCHAR(255)" },
      { key: "", name: "detail", type: "TEXT" },
      { key: "", name: "ip_address", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "pelanggan", group: "master",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "", name: "no_hp", type: "VARCHAR(20)" },
      { key: "", name: "nama", type: "VARCHAR(100)" },
      { key: "", name: "nama_perusahaan", type: "VARCHAR(150)" },
      { key: "", name: "email", type: "VARCHAR(100)" },
      { key: "", name: "no_hp_alternatif", type: "VARCHAR(20)" },
      { key: "", name: "catatan", type: "TEXT" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" },
      { key: "", name: "diperbarui_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "lokasi_proyek", group: "master",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "pelanggan_id", type: "INT" },
      { key: "", name: "nama_lokasi", type: "VARCHAR(150)" },
      { key: "", name: "alamat_lengkap", type: "TEXT" },
      { key: "", name: "latitude", type: "DECIMAL" },
      { key: "", name: "longitude", type: "DECIMAL" },
      { key: "", name: "jarak_km", type: "DECIMAL" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "mutu_beton", group: "master",
    fields: [
      { key: "PK", name: "kode", type: "VARCHAR(20)" },
      { key: "", name: "harga_per_m3", type: "DECIMAL" },
      { key: "", name: "deskripsi", type: "VARCHAR(255)" },
      { key: "", name: "resep_semen_kg", type: "DECIMAL" },
      { key: "", name: "resep_pasir_kg", type: "DECIMAL" },
      { key: "", name: "resep_split_kg", type: "DECIMAL" },
      { key: "", name: "resep_obat_liter", type: "DECIMAL" },
      { key: "", name: "resep_air_liter", type: "DECIMAL" },
      { key: "", name: "aktif", type: "BOOLEAN" },
      { key: "", name: "diperbarui_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "log_harga_mutu", group: "master",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "kode_mutu", type: "VARCHAR(20)" },
      { key: "", name: "harga_lama", type: "DECIMAL" },
      { key: "", name: "harga_baru", type: "DECIMAL" },
      { key: "FK", name: "diubah_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "kendaraan", group: "kendaraan",
    fields: [
      { key: "PK", name: "no_polisi", type: "VARCHAR(20)" },
      { key: "", name: "jenis", type: "VARCHAR(20)" },
      { key: "", name: "kapasitas_m3", type: "DECIMAL" },
      { key: "", name: "nama_pengemudi", type: "VARCHAR(100)" },
      { key: "", name: "no_hp_pengemudi", type: "VARCHAR(20)" },
      { key: "", name: "status", type: "VARCHAR(20)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "bahan_baku", group: "kendaraan",
    fields: [
      { key: "PK", name: "nama", type: "VARCHAR(50)" },
      { key: "", name: "satuan", type: "VARCHAR(20)" },
      { key: "", name: "stok_saat_ini", type: "DECIMAL" },
      { key: "", name: "stok_minimum", type: "DECIMAL" }
    ]
  },
  {
    name: "pesanan", group: "pesanan",
    fields: [
      { key: "PK", name: "id", type: "VARCHAR(20)" },
      { key: "FK", name: "pelanggan_id", type: "INT" },
      { key: "FK", name: "lokasi_id", type: "INT" },
      { key: "FK", name: "kode_mutu", type: "VARCHAR(20)" },
      { key: "", name: "harga_snapshot_per_m3", type: "DECIMAL" },
      { key: "", name: "nama_proyek", type: "VARCHAR(255)" },
      { key: "", name: "volume_m3", type: "DECIMAL" },
      { key: "", name: "perlu_survei", type: "BOOLEAN" },
      { key: "", name: "jadwal_survei", type: "DATETIME" },
      { key: "", name: "perlu_uji_lab", type: "BOOLEAN" },
      { key: "", name: "perlu_uji_slump", type: "BOOLEAN" },
      { key: "", name: "perlu_pompa", type: "BOOLEAN" },
      { key: "", name: "tambahan_obat_liter", type: "DECIMAL" },
      { key: "", name: "biaya_pompa_snapshot", type: "DECIMAL" },
      { key: "", name: "biaya_obat_snapshot", type: "DECIMAL" },
      { key: "", name: "metode_bayar", type: "VARCHAR(20)" },
      { key: "", name: "dp_jumlah", type: "DECIMAL" },
      { key: "", name: "dp_persentase", type: "INT" },
      { key: "", name: "tenggat_pelunasan", type: "DATE" },
      { key: "", name: "status", type: "VARCHAR(50)" },
      { key: "FK", name: "dibuat_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" },
      { key: "", name: "diperbarui_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "log_status_pesanan", group: "pesanan",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "pesanan_id", type: "VARCHAR(20)" },
      { key: "", name: "status_dari", type: "VARCHAR(50)" },
      { key: "", name: "status_ke", type: "VARCHAR(50)" },
      { key: "FK", name: "diubah_oleh", type: "VARCHAR(50)" },
      { key: "", name: "keterangan", type: "TEXT" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "pembayaran", group: "pesanan",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "pesanan_id", type: "VARCHAR(20)" },
      { key: "", name: "jenis", type: "VARCHAR(20)" },
      { key: "", name: "jumlah", type: "DECIMAL" },
      { key: "", name: "file_bukti", type: "VARCHAR(255)" },
      { key: "", name: "status", type: "VARCHAR(20)" },
      { key: "", name: "nomor_invoice", type: "VARCHAR(50)" },
      { key: "", name: "file_invoice", type: "VARCHAR(255)" },
      { key: "FK", name: "diverifikasi_oleh", type: "VARCHAR(50)" },
      { key: "", name: "diverifikasi_pada", type: "DATETIME" },
      { key: "", name: "catatan_verifikator", type: "TEXT" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "produksi", group: "produksi",
    fields: [
      { key: "PFK", name: "pesanan_id", type: "VARCHAR(20)" },
      { key: "", name: "semen_terpakai_kg", type: "DECIMAL" },
      { key: "", name: "pasir_terpakai_kg", type: "DECIMAL" },
      { key: "", name: "split_terpakai_kg", type: "DECIMAL" },
      { key: "", name: "obat_terpakai", type: "DECIMAL" },
      { key: "", name: "air_terpakai", type: "DECIMAL" },
      { key: "", name: "hasil_uji_lab", type: "VARCHAR(255)" },
      { key: "", name: "file_uji_lab", type: "VARCHAR(255)" },
      { key: "", name: "uji_lab_pada", type: "DATETIME" },
      { key: "FK", name: "uji_lab_oleh", type: "VARCHAR(50)" },
      { key: "FK", name: "dikerjakan_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dimulai_pada", type: "DATETIME" },
      { key: "", name: "selesai_pada", type: "DATETIME" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "pengiriman", group: "produksi",
    fields: [
      { key: "PFK", name: "pesanan_id", type: "VARCHAR(20)" },
      { key: "PK", name: "nomor_surat_jalan", type: "VARCHAR(30)" },
      { key: "", name: "file_surat_jalan", type: "VARCHAR(255)" },
      { key: "FK", name: "pic_lapangan", type: "VARCHAR(50)" },
      { key: "FK", name: "no_polisi_pompa", type: "VARCHAR(20)" },
      { key: "", name: "hasil_uji_slump", type: "VARCHAR(50)" },
      { key: "", name: "foto_uji_slump", type: "VARCHAR(255)" },
      { key: "", name: "uji_slump_pada", type: "DATETIME" },
      { key: "", name: "selesai_bongkar", type: "DATETIME" },
      { key: "FK", name: "selesai_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "detail_kendaraan_kirim", group: "produksi",
    fields: [
      { key: "PFK", name: "pesanan_id", type: "VARCHAR(20)" },
      { key: "PFK", name: "no_polisi", type: "VARCHAR(20)" },
      { key: "", name: "volume_muatan_m3", type: "DECIMAL" },
      { key: "", name: "status", type: "VARCHAR(20)" },
      { key: "", name: "berangkat_pada", type: "DATETIME" },
      { key: "", name: "tiba_pada", type: "DATETIME" },
      { key: "", name: "selesai_bongkar", type: "DATETIME" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "pengajuan_stok", group: "stok",
    fields: [
      { key: "PK", name: "nomor_pengajuan", type: "VARCHAR(30)" },
      { key: "FK", name: "diajukan_oleh", type: "VARCHAR(50)" },
      { key: "", name: "status", type: "VARCHAR(20)" },
      { key: "", name: "alasan_tolak", type: "TEXT" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" },
      { key: "", name: "diperbarui_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "item_pengajuan_stok", group: "stok",
    fields: [
      { key: "PFK", name: "nomor_pengajuan", type: "VARCHAR(30)" },
      { key: "PFK", name: "nama_bahan", type: "VARCHAR(50)" },
      { key: "", name: "qty_diajukan", type: "DECIMAL" },
      { key: "", name: "alasan", type: "TEXT" },
      { key: "", name: "qty_dibeli", type: "DECIMAL" },
      { key: "", name: "qty_diterima", type: "DECIMAL" }
    ]
  },
  {
    name: "pembelian_stok", group: "stok",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "nomor_pengajuan", type: "VARCHAR(30)" },
      { key: "FK", name: "nama_bahan", type: "VARCHAR(50)" },
      { key: "", name: "qty_dibeli", type: "DECIMAL" },
      { key: "", name: "total_biaya", type: "DECIMAL" },
      { key: "", name: "tanggal_beli", type: "DATE" },
      { key: "", name: "catatan", type: "TEXT" },
      { key: "FK", name: "dibuat_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "penerimaan_stok", group: "stok",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "pembelian_stok_id", type: "INT" },
      { key: "", name: "qty_diterima", type: "DECIMAL" },
      { key: "", name: "tanggal_terima", type: "DATE" },
      { key: "", name: "catatan", type: "TEXT" },
      { key: "FK", name: "diterima_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  },
  {
    name: "mutasi_stok", group: "stok",
    fields: [
      { key: "PK", name: "id", type: "INT" },
      { key: "FK", name: "nama_bahan", type: "VARCHAR(50)" },
      { key: "", name: "jenis_mutasi", type: "VARCHAR(20)" },
      { key: "", name: "jumlah", type: "DECIMAL" },
      { key: "", name: "referensi_tipe", type: "VARCHAR(20)" },
      { key: "", name: "referensi_id", type: "VARCHAR(30)" },
      { key: "FK", name: "dicatat_oleh", type: "VARCHAR(50)" },
      { key: "", name: "dibuat_pada", type: "TIMESTAMP" }
    ]
  }
];

const relations = [
  { from: "log_aktivitas", to: "pengguna" },
  { from: "lokasi_proyek", to: "pelanggan" },
  { from: "log_harga_mutu", to: "mutu_beton" },
  { from: "log_harga_mutu", to: "pengguna" },
  { from: "pesanan", to: "pelanggan" },
  { from: "pesanan", to: "mutu_beton" },
  { from: "pesanan", to: "lokasi_proyek" },
  { from: "pesanan", to: "pengguna" },
  { from: "log_status_pesanan", to: "pesanan" },
  { from: "log_status_pesanan", to: "pengguna" },
  { from: "pembayaran", to: "pesanan" },
  { from: "pembayaran", to: "pengguna" },
  { from: "produksi", to: "pesanan" },
  { from: "produksi", to: "pengguna" },
  { from: "pengiriman", to: "pesanan" },
  { from: "pengiriman", to: "pengguna" },
  { from: "pengiriman", to: "kendaraan" },
  { from: "detail_kendaraan_kirim", to: "pengiriman" },
  { from: "detail_kendaraan_kirim", to: "kendaraan" },
  { from: "pengajuan_stok", to: "pengguna" },
  { from: "item_pengajuan_stok", to: "pengajuan_stok" },
  { from: "item_pengajuan_stok", to: "bahan_baku" },
  { from: "pembelian_stok", to: "pengajuan_stok" },
  { from: "pembelian_stok", to: "bahan_baku" },
  { from: "pembelian_stok", to: "pengguna" },
  { from: "penerimaan_stok", to: "pembelian_stok" },
  { from: "penerimaan_stok", to: "pengguna" },
  { from: "mutasi_stok", to: "bahan_baku" },
  { from: "mutasi_stok", to: "pengguna" }
];

const colors = {
  pengguna: "fillColor=#f8cecc;strokeColor=#b85450;",
  master: "fillColor=#ffe6cc;strokeColor=#d79b00;",
  kendaraan: "fillColor=#fff2cc;strokeColor=#d6b656;",
  pesanan: "fillColor=#dae8fc;strokeColor=#6c8ebf;",
  produksi: "fillColor=#e1d5e7;strokeColor=#9673a6;",
  stok: "fillColor=#d5e8d4;strokeColor=#82b366;"
};

const CELL_W = 280;
const ROW_H = 30;

let xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<mxfile host="app.diagrams.net">\n' +
  '  <diagram name="ERD">\n' +
  '    <mxGraphModel dx="1422" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="3000" pageHeight="2000" math="0" shadow="0">\n' +
  '      <root>\n' +
  '        <mxCell id="0" />\n' +
  '        <mxCell id="1" parent="0" />\n';

let idCounter = 10;
const getNextId = () => (idCounter++).toString();

const tableIds = {};

const groupCols = {
  pengguna: 0,
  master: 1,
  pesanan: 2,
  produksi: 3,
  stok: 4,
  kendaraan: 5
};

const currentRows = [0, 0, 0, 0, 0, 0];

tables.forEach(table => {
  const col = groupCols[table.group];
  const x = 50 + col * (CELL_W + 150);
  const y = 50 + currentRows[col];

  const h = 30 + (table.fields.length * ROW_H);
  currentRows[col] += h + 80;

  const tableId = getNextId();
  tableIds[table.name] = tableId;

  const style = 'shape=table;startSize=30;container=1;collapsible=0;childLayout=tableLayout;fontStyle=1;align=center;' + colors[table.group];

  xml += '        <mxCell id="' + tableId + '" value="' + table.name + '" style="' + style + '" vertex="1" parent="1">\n' +
    '          <mxGeometry x="' + x + '" y="' + y + '" width="' + CELL_W + '" height="' + h + '" as="geometry" />\n' +
    '        </mxCell>\n';

  let ry = 30;
  table.fields.forEach(field => {
    const rowId = getNextId();
    xml += '        <mxCell id="' + rowId + '" value="" style="shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;top=0;left=0;bottom=0;right=0;collapsible=0;dropTarget=0;fillColor=none;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;" vertex="1" parent="' + tableId + '">\n' +
      '          <mxGeometry y="' + ry + '" width="' + CELL_W + '" height="' + ROW_H + '" as="geometry" />\n' +
      '        </mxCell>\n';

    const c1 = getNextId();
    xml += '        <mxCell id="' + c1 + '" value="' + field.key + '" style="shape=partialRectangle;html=1;whiteSpace=wrap;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;fontStyle=1;" vertex="1" parent="' + rowId + '">\n' +
      '          <mxGeometry width="50" height="' + ROW_H + '" as="geometry" />\n' +
      '        </mxCell>\n';

    const c2 = getNextId();
    const isKey = field.key !== "" ? "fontStyle=1;" : "";
    xml += '        <mxCell id="' + c2 + '" value="' + field.name + '" style="shape=partialRectangle;html=1;whiteSpace=wrap;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;' + isKey + '" vertex="1" parent="' + rowId + '">\n' +
      '          <mxGeometry x="50" width="130" height="' + ROW_H + '" as="geometry" />\n' +
      '        </mxCell>\n';

    const c3 = getNextId();
    xml += '        <mxCell id="' + c3 + '" value="' + field.type + '" style="shape=partialRectangle;html=1;whiteSpace=wrap;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;overflow=hidden;" vertex="1" parent="' + rowId + '">\n' +
      '          <mxGeometry x="180" width="100" height="' + ROW_H + '" as="geometry" />\n' +
      '        </mxCell>\n';
    ry += ROW_H;
  });
});

relations.forEach(rel => {
  const edgeId = getNextId();
  const sourceId = tableIds[rel.from];
  const targetId = tableIds[rel.to];

  const style = "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=ERmandOne;startArrow=ERmany;endFill=0;";

  xml += '        <mxCell id="' + edgeId + '" style="' + style + '" edge="1" parent="1" source="' + sourceId + '" target="' + targetId + '">\n' +
    '          <mxGeometry relative="1" as="geometry" />\n' +
    '        </mxCell>\n';
});

xml += '      </root>\n' +
  '    </mxGraphModel>\n' +
  '  </diagram>\n' +
  '</mxfile>\n';

fs.writeFileSync('ERD_ReadyMix.drawio', xml);
console.log('Done!');

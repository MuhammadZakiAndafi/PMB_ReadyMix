const pool = require('./config/database');

async function fixData() {
  try {
    console.log('--- Memperbaiki data pengiriman yang hilang ---');
    
    // Cari pesanan yang statusnya sedang_kirim tapi belum punya data pengiriman
    const [orders] = await pool.query(`
      SELECT id, dibuat_oleh FROM pesanan 
      WHERE status IN ('sedang_kirim', 'menunggu_pelunasan', 'selesai')
      AND id NOT IN (SELECT pesanan_id FROM pengiriman)
    `);

    console.log(`Ditemukan ${orders.length} pesanan bermasalah.`);

    for (const o of orders) {
      const nomorSJ = `SJ-${o.id.split('-')[1]}-${Math.floor(Math.random() * 9000) + 1000}`;
      
      // 1. Buat data pengiriman
      await pool.query(
        'INSERT INTO pengiriman (nomor_surat_jalan, pesanan_id, pic_lapangan) VALUES (?, ?, ?)',
        [nomorSJ, o.id, 'timlapangan']
      );

      // 2. Tugaskan minimal 1 truk (biar tidak 0 armada)
      // Ambil 1 truk mixer siaga
      const [v] = await pool.query("SELECT no_polisi FROM kendaraan WHERE jenis = 'mixer' LIMIT 1");
      if (v.length > 0) {
        await pool.query(
          'INSERT INTO detail_kendaraan_kirim (pesanan_id, no_polisi) VALUES (?, ?)',
          [o.id, v[0].no_polisi]
        );
      }
      
      console.log(`✓ Pesanan ${o.id} diperbaiki dengan SJ: ${nomorSJ}`);
    }

    console.log('--- Selesai ---');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

fixData();

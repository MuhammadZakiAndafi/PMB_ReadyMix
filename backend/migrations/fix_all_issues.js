/**
 * Migrasi: Perbaikan menyeluruh PMB Ready-Mix
 * 1. Tambah kolom jadwal_produksi ke tabel pesanan
 * 2. Perbaiki ENUM status pesanan (tambah menunggu_konfirmasi_selesai)
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const pool = require('../config/database');

async function runMigration() {
    const conn = await pool.getConnection();
    try {
        console.log('🔄 Memulai migrasi database...');

        // 1. Tambah kolom jadwal_produksi jika belum ada
        const [cols] = await conn.query(`
            SELECT COLUMN_NAME FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pesanan' AND COLUMN_NAME = 'jadwal_produksi'
        `);
        if (cols.length === 0) {
            await conn.query(`
                ALTER TABLE pesanan
                ADD COLUMN jadwal_produksi DATETIME NULL
                    COMMENT 'Target jadwal produksi beton (kapan pesanan harus diproduksi)'
                AFTER tambahan_obat_liter
            `);
            console.log('✅ Kolom jadwal_produksi berhasil ditambahkan');
        } else {
            console.log('⏭️  Kolom jadwal_produksi sudah ada, dilewati');
        }

        // 2. Perbaiki ENUM status pesanan — tambah menunggu_konfirmasi_selesai
        await conn.query(`
            ALTER TABLE pesanan MODIFY COLUMN status ENUM(
                'menunggu_survei',
                'menunggu_pembayaran',
                'review_pembayaran',
                'antrian_produksi',
                'sedang_produksi',
                'sedang_kirim',
                'menunggu_pelunasan',
                'review_pelunasan',
                'menunggu_konfirmasi_selesai',
                'selesai',
                'dibatalkan'
            ) DEFAULT 'menunggu_survei'
        `);
        console.log('✅ ENUM status pesanan diperbarui (menunggu_konfirmasi_selesai ditambahkan)');

        console.log('\n✅ Semua migrasi selesai!');
    } catch (err) {
        console.error('❌ Error:', err.message);
        throw err;
    } finally {
        conn.release();
        process.exit(0);
    }
}

runMigration();

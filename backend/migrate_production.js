const mysql = require('mysql2/promise');
(async () => {
    try {
        const c = await mysql.createConnection({host:'localhost', user:'root', database:'readymix_db'});
        
        console.log('Adding "accepted" to status enum...');
        await c.query(`
            ALTER TABLE orders 
            MODIFY COLUMN status ENUM(
                'pending_survey',
                'pending_payment',
                'payment_review',
                'accepted',
                'queued',
                'in_production',
                'in_delivery',
                'pending_pelunasan',
                'payment_review_pelunasan',
                'completed',
                'cancelled'
            ) DEFAULT 'pending_survey'
        `);

        console.log('Adding scheduling columns...');
        try { await c.query("ALTER TABLE orders ADD COLUMN confirmed_production_date DATE DEFAULT NULL"); } catch(e) { console.log('confirmed_production_date already exists'); }
        try { await c.query("ALTER TABLE orders ADD COLUMN production_time TIME DEFAULT NULL"); } catch(e) { console.log('production_time already exists'); }

        console.log('Migration completed successfully');
    } catch(e) {
        console.error('Migration failed:', e);
    }
    process.exit();
})();

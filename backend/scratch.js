const mysql = require('mysql2/promise');
(async () => {
    try {
        const c = await mysql.createConnection({host:'localhost', user:'root', database:'readymix_db'});
        
        try { await c.query("ALTER TABLE invoices ADD COLUMN status ENUM('paid', 'unpaid') DEFAULT 'unpaid'"); } catch(e) {}
        try { await c.query("ALTER TABLE invoices ADD COLUMN nominal_paid DECIMAL(15,2) DEFAULT 0"); } catch(e) {}
        
        await c.query("UPDATE invoices SET status='paid', nominal_paid=amount");
        
        // Also fix the payment type empty string issue if any exists
        await c.query("UPDATE payments SET type='dp' WHERE type=''");
        
        console.log('Database fixes applied successfully');
    } catch(e) {
        console.error(e);
    }
    process.exit();
})();

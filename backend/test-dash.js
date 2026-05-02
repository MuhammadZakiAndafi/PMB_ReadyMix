const pool = require('./config/database');
(async () => {
    try {
        const [[{total_revenue}]] = await pool.query("SELECT COALESCE(SUM(total_price),0) as total_revenue FROM orders WHERE status = 'completed'");
        const [[{total_piutang}]] = await pool.query("SELECT COALESCE(SUM(amount - nominal_paid),0) as total_piutang FROM invoices WHERE status = 'unpaid'");
        const [[{total_paid}]] = await pool.query("SELECT COALESCE(SUM(nominal_paid),0) as total_paid FROM invoices");
        const [[{unpaid_invoices}]] = await pool.query("SELECT COUNT(*) as unpaid_invoices FROM invoices WHERE status = 'unpaid'");
        const [[{pending_verif}]] = await pool.query("SELECT COUNT(*) as pending_verif FROM orders WHERE status = 'payment_review'");
        const [[{pending_completion}]] = await pool.query("SELECT COUNT(*) as pending_completion FROM orders WHERE status IN ('in_delivery', 'pending_pelunasan')");
        const [[{monthly_income}]] = await pool.query("SELECT COALESCE(SUM(nominal_paid),0) as monthly_income FROM invoices WHERE MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())");
        const [recent_invoices] = await pool.query("SELECT i.*, o.project_name, c.name as customer_name FROM invoices i LEFT JOIN orders o ON i.order_id = o.id LEFT JOIN customers c ON o.customer_id = c.id ORDER BY i.created_at DESC LIMIT 6");
        const [action_orders] = await pool.query("SELECT o.id, o.project_name, o.status, o.total_price, o.payment_method, c.name as customer_name FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE o.status IN ('payment_review', 'pending_pelunasan') ORDER BY o.updated_at DESC LIMIT 5");
        console.log('SUCCESS');
    } catch(e) {
        console.error('ERROR:', e.message);
    }
    process.exit(0);
})();

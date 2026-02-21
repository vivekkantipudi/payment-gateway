const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const {
    isValidVpa,
    luhnCheck,
    detectCardNetwork,
    isValidExpiry,
    generateRandomString,
    sleep
} = require('../utils/validation');

// --- Test Endpoints ---
router.get('/test/merchant', async (req, res) => {
    try {
        const result = await db.query(
            "SELECT id, email, api_key, api_secret FROM merchants WHERE email = 'test@example.com'"
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND_ERROR', description: 'Test merchant not found' } });
        }
        const m = result.rows[0];
        res.status(200).json({
            id: m.id,
            email: m.email,
            api_key: m.api_key,
            seeded: true
        });
    } catch (error) {
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: error.message } });
    }
});

// --- Public Endpoints for Checkout Page ---
router.get('/orders/:order_id/public', async (req, res) => {
    const { order_id } = req.params;
    try {
        const result = await db.query('SELECT id, amount, currency, status FROM orders WHERE id = $1', [order_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND_ERROR', description: 'Order not found' } });
        }
        res.status(200).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: error.message } });
    }
});

router.post('/payments/public', async (req, res) => {
    return handlePaymentCreation(req, res, true);
});

router.get('/payments/:payment_id/public', async (req, res) => {
    const { payment_id } = req.params;
    try {
        const result = await db.query(
            'SELECT id, order_id, amount, currency, method, status, error_code, error_description FROM payments WHERE id = $1',
            [payment_id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND_ERROR', description: 'Payment not found' } });
        }
        res.status(200).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: error.message } });
    }
});

// --- Protected Endpoints ---

router.post('/orders', authenticate, async (req, res) => {
    const { amount, currency = 'INR', receipt, notes = {} } = req.body;
    const merchant_id = req.merchant.id;

    if (typeof amount !== 'number' || amount < 100) {
        return res.status(400).json({
            error: { code: 'BAD_REQUEST_ERROR', description: 'amount must be at least 100' }
        });
    }

    // Generate unique order ID
    let orderId = `order_${generateRandomString(16)}`;

    try {
        const result = await db.query(
            `INSERT INTO orders (id, merchant_id, amount, currency, receipt, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'created')
       RETURNING id, merchant_id, amount, currency, receipt, notes, status, created_at, updated_at`,
            [orderId, merchant_id, amount, currency, receipt, notes]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Create order error:', err);
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: 'Could not create order' } });
    }
});

router.get('/orders/:order_id', authenticate, async (req, res) => {
    const { order_id } = req.params;
    const merchant_id = req.merchant.id;

    try {
        const result = await db.query(
            'SELECT id, merchant_id, amount, currency, receipt, notes, status, created_at, updated_at FROM orders WHERE id = $1 AND merchant_id = $2',
            [order_id, merchant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: { code: 'NOT_FOUND_ERROR', description: 'Order not found' }
            });
        }

        res.status(200).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: err.message } });
    }
});

router.post('/payments', authenticate, async (req, res) => {
    return handlePaymentCreation(req, res, false);
});

router.get('/payments/:payment_id', authenticate, async (req, res) => {
    const { payment_id } = req.params;
    const merchant_id = req.merchant.id;

    try {
        const result = await db.query(
            'SELECT id, order_id, amount, currency, method, status, vpa, card_network, card_last4, error_code, error_description, created_at, updated_at FROM payments WHERE id = $1 AND merchant_id = $2',
            [payment_id, merchant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND_ERROR', description: 'Payment not found' } });
        }

        const p = result.rows[0];

        // Clean up nulls
        const response = {
            id: p.id,
            order_id: p.order_id,
            amount: p.amount,
            currency: p.currency,
            method: p.method,
            status: p.status,
            created_at: p.created_at,
            updated_at: p.updated_at
        };
        if (p.method === 'upi') response.vpa = p.vpa;
        if (p.method === 'card') {
            response.card_network = p.card_network;
            response.card_last4 = p.card_last4;
        }
        if (p.error_code) response.error_code = p.error_code;
        if (p.error_description) response.error_description = p.error_description;

        res.status(200).json(response);
    } catch (err) {
        res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: err.message } });
    }
});

async function handlePaymentCreation(req, res, isPublic) {
    const { order_id, method, vpa, card } = req.body;

    try {
        // Verify order exists
        const orderQuery = await db.query('SELECT merchant_id, amount, currency FROM orders WHERE id = $1', [order_id]);

        if (orderQuery.rows.length === 0) {
            return res.status(404).json({ error: { code: 'NOT_FOUND_ERROR', description: 'Order not found' } });
        }

        const order = orderQuery.rows[0];

        // Check merchant ownership if not public endpoint
        if (!isPublic) {
            if (order.merchant_id !== req.merchant.id) {
                return res.status(404).json({ error: { code: 'NOT_FOUND_ERROR', description: 'Order not found' } });
            }
        }

        let card_network = null;
        let card_last4 = null;

        if (method === 'upi') {
            if (!isValidVpa(vpa)) {
                return res.status(400).json({ error: { code: 'INVALID_VPA', description: 'Invalid VPA format' } });
            }
        } else if (method === 'card') {
            if (!card || !card.number || !card.expiry_month || !card.expiry_year || !card.cvv || !card.holder_name) {
                return res.status(400).json({ error: { code: 'BAD_REQUEST_ERROR', description: 'Missing card details' } });
            }
            if (!luhnCheck(card.number)) {
                return res.status(400).json({ error: { code: 'INVALID_CARD', description: 'Invalid card number' } });
            }
            if (!isValidExpiry(card.expiry_month, card.expiry_year)) {
                return res.status(400).json({ error: { code: 'EXPIRED_CARD', description: 'Card has expired' } });
            }

            card_network = detectCardNetwork(card.number);
            const cleanNum = card.number.replace(/[\s-]/g, '');
            card_last4 = cleanNum.slice(-4);
        } else {
            return res.status(400).json({ error: { code: 'BAD_REQUEST_ERROR', description: 'Invalid method' } });
        }

        // Generate Payment ID
        const paymentId = `pay_${generateRandomString(16)}`;

        // Create payment in DB
        const insertResult = await db.query(
            `INSERT INTO payments (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4)
       VALUES ($1, $2, $3, $4, $5, $6, 'processing', $7, $8, $9)
       RETURNING id, order_id, amount, currency, method, vpa, card_network, card_last4, status, created_at`,
            [paymentId, order_id, order.merchant_id, order.amount, order.currency, method, vpa || null, card_network, card_last4]
        );

        const paymentResponse = insertResult.rows[0];

        // Clean up nulls
        if (paymentResponse.vpa === null) delete paymentResponse.vpa;
        if (paymentResponse.card_network === null) delete paymentResponse.card_network;
        if (paymentResponse.card_last4 === null) delete paymentResponse.card_last4;

        // Determine simulation settings
        let delay = Math.floor(Math.random() * 5000) + 5000;
        const isTestMode = process.env.TEST_MODE === 'true';
        if (isTestMode && process.env.TEST_PROCESSING_DELAY) {
            delay = parseInt(process.env.TEST_PROCESSING_DELAY, 10);
        }

        // Delay
        await sleep(delay);

        let isSuccess = false;
        if (isTestMode && process.env.TEST_PAYMENT_SUCCESS !== undefined) {
            isSuccess = process.env.TEST_PAYMENT_SUCCESS === 'true';
        } else {
            const successRate = method === 'upi' ? parseFloat(process.env.UPI_SUCCESS_RATE || '0.90') : parseFloat(process.env.CARD_SUCCESS_RATE || '0.95');
            isSuccess = Math.random() < successRate;
        }

        const newStatus = isSuccess ? 'success' : 'failed';
        const errorCode = isSuccess ? null : 'PAYMENT_FAILED';
        const errorDesc = isSuccess ? null : 'Payment processing failed';

        // Update DB
        await db.query(
            "UPDATE payments SET status = $1, error_code = $2, error_description = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4",
            [newStatus, errorCode, errorDesc, paymentId]
        );

        // Return the response with 'processing' status
        res.status(201).json(paymentResponse);

    } catch (err) {
        console.error('Create payment error:', err);
        if (!res.headersSent) res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', description: err.message } });
    }
}

module.exports = router;

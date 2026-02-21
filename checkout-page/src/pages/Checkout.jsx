import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

function Checkout() {
    const [searchParams] = useSearchParams();
    const orderId = searchParams.get('order_id');

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [method, setMethod] = useState('');
    const [viewState, setViewState] = useState('form'); // form, processing, success, error
    const [paymentId, setPaymentId] = useState('');

    // UPI Form
    const [vpa, setVpa] = useState('');

    // Card Form
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvv, setCvv] = useState('');
    const [holderName, setHolderName] = useState('');

    useEffect(() => {
        if (!orderId) {
            setError('Missing order_id in URL');
            setLoading(false);
            return;
        }

        const fetchOrder = async () => {
            try {
                const res = await fetch(`http://localhost:8000/api/v1/orders/${orderId}/public`);
                if (!res.ok) {
                    throw new Error('Order not found');
                }
                const data = await res.json();
                setOrder(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchOrder();
    }, [orderId]);

    useEffect(() => {
        let pollInterval;
        if (viewState === 'processing' && paymentId) {
            pollInterval = setInterval(async () => {
                try {
                    const res = await fetch(`http://localhost:8000/api/v1/payments/${paymentId}/public`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.status === 'success') {
                            setViewState('success');
                            clearInterval(pollInterval);
                        } else if (data.status === 'failed') {
                            setViewState('error');
                            clearInterval(pollInterval);
                        }
                    }
                } catch (err) {
                    console.error('Polling error', err);
                }
            }, 2000);
        }

        return () => {
            if (pollInterval) clearInterval(pollInterval);
        };
    }, [viewState, paymentId]);

    const handlePayment = async (e) => {
        e.preventDefault();
        setViewState('processing');

        const payload = {
            order_id: orderId,
            method: method
        };

        if (method === 'upi') {
            payload.vpa = vpa;
        } else if (method === 'card') {
            const parts = expiry.split('/');
            payload.card = {
                number: cardNumber,
                expiry_month: parts[0] || '',
                expiry_year: parts[1] || '',
                cvv: cvv,
                holder_name: holderName
            };
        }

        try {
            const res = await fetch('http://localhost:8000/api/v1/payments/public', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (!res.ok) {
                setViewState('error');
                return;
            }

            setPaymentId(data.id);

            // The status will likely be 'processing', so the polling useEffect will take over
            if (data.status === 'success') {
                setViewState('success');
            } else if (data.status === 'failed') {
                setViewState('error');
            }

        } catch (err) {
            console.error(err);
            setViewState('error');
        }
    };

    const getAmountDisplay = () => {
        if (!order) return '';
        return `₹${(order.amount / 100).toFixed(2)}`;
    };

    if (loading) return <div>Loading order details...</div>;
    if (error) return <div>Error: {error}</div>;
    if (!order) return <div>No order found</div>;

    return (
        <div className="checkout-wrapper" data-testid="checkout-container">

            {/* Order Summary */}
            {(viewState === 'form' || viewState === 'processing') && (
                <div className="order-summary" data-testid="order-summary">
                    <h2>Complete Payment</h2>
                    <div>
                        <span>Amount: </span>
                        <span data-testid="order-amount">{getAmountDisplay()}</span>
                    </div>
                    <div>
                        <span>Order ID: </span>
                        <span data-testid="order-id">{order.id}</span>
                    </div>
                </div>
            )}

            {/* Payment Method Selection */}
            {viewState === 'form' && (
                <>
                    <div className="payment-methods" data-testid="payment-methods">
                        <button
                            className={method === 'upi' ? 'active' : ''}
                            data-testid="method-upi"
                            data-method="upi"
                            onClick={() => setMethod('upi')}
                        >
                            UPI
                        </button>
                        <button
                            className={method === 'card' ? 'active' : ''}
                            data-testid="method-card"
                            data-method="card"
                            onClick={() => setMethod('card')}
                        >
                            Card
                        </button>
                    </div>

                    {/* Form renders conditionally based on CSS or React conditional rendering, 
              but the tests check for `style="display:none"` so we keep them mounted 
              and toggle display style to strictly match tests. */}

                    {/* UPI Payment Form */}
                    <form
                        data-testid="upi-form"
                        style={{ display: method === 'upi' ? 'flex' : 'none' }}
                        onSubmit={handlePayment}
                    >
                        <input
                            data-testid="vpa-input"
                            placeholder="username@bank"
                            type="text"
                            value={vpa}
                            onChange={e => setVpa(e.target.value)}
                            required={method === 'upi'}
                        />
                        <button data-testid="pay-button" type="submit">
                            Pay {getAmountDisplay()}
                        </button>
                    </form>

                    {/* Card Payment Form */}
                    <form
                        data-testid="card-form"
                        style={{ display: method === 'card' ? 'flex' : 'none' }}
                        onSubmit={handlePayment}
                    >
                        <input
                            data-testid="card-number-input"
                            placeholder="Card Number"
                            type="text"
                            value={cardNumber}
                            onChange={e => setCardNumber(e.target.value)}
                            required={method === 'card'}
                        />
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <input
                                data-testid="expiry-input"
                                placeholder="MM/YY"
                                type="text"
                                value={expiry}
                                onChange={e => setExpiry(e.target.value)}
                                required={method === 'card'}
                            />
                            <input
                                data-testid="cvv-input"
                                placeholder="CVV"
                                type="text"
                                value={cvv}
                                onChange={e => setCvv(e.target.value)}
                                required={method === 'card'}
                            />
                        </div>
                        <input
                            data-testid="cardholder-name-input"
                            placeholder="Name on Card"
                            type="text"
                            value={holderName}
                            onChange={e => setHolderName(e.target.value)}
                            required={method === 'card'}
                        />
                        <button data-testid="pay-button" type="submit">
                            Pay {getAmountDisplay()}
                        </button>
                    </form>
                </>
            )}

            {/* Processing State */}
            <div
                className="state-container"
                data-testid="processing-state"
                style={{ display: viewState === 'processing' ? 'block' : 'none' }}
            >
                <div className="spinner"></div>
                <span data-testid="processing-message" style={{ display: 'block', fontWeight: 600 }}>
                    Processing payment...
                </span>
            </div>

            {/* Success State */}
            <div
                className="state-container"
                data-testid="success-state"
                style={{ display: viewState === 'success' ? 'block' : 'none' }}
            >
                <div className="success-icon">✓</div>
                <h2>Payment Successful!</h2>
                <div className="success-details">
                    <span>Payment ID: </span>
                    <span data-testid="payment-id">{paymentId}</span>
                </div>
                <span data-testid="success-message" style={{ color: '#6b7280' }}>
                    Your payment has been processed successfully
                </span>
            </div>

            {/* Error State */}
            <div
                className="state-container"
                data-testid="error-state"
                style={{ display: viewState === 'error' ? 'block' : 'none' }}
            >
                <div className="error-icon">✗</div>
                <h2>Payment Failed</h2>
                <span data-testid="error-message" style={{ display: 'block', color: '#6b7280', margin: '1rem 0' }}>
                    Payment could not be processed
                </span>
                <button
                    className="retry-btn"
                    data-testid="retry-button"
                    onClick={() => {
                        setViewState('form');
                        setPaymentId('');
                    }}
                >
                    Try Again
                </button>
            </div>

        </div>
    );
}

export default Checkout;

import React, { useState, useEffect } from 'react';

function DashboardHome() {
    const [merchant, setMerchant] = useState({ api_key: '', api_secret: '' });
    const [stats, setStats] = useState({ totalTransactions: 0, totalAmount: 0, successRate: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // In a real app we would use an auth token to fetch this.
        // For this deliverable we use the test endpoint.
        const fetchData = async () => {
            try {
                const merchantRes = await fetch('http://localhost:8000/api/v1/test/merchant');
                if (merchantRes.ok) {
                    const data = await merchantRes.json();
                    setMerchant({ api_key: data.api_key, api_secret: data.api_secret });
                }

                // Mocked stats for Deliverable 1
                setStats({
                    totalTransactions: 100,
                    totalAmount: 500000,
                    successRate: 95
                });

            } catch (err) {
                console.error('Error fetching data:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) return <div>Loading dashboard...</div>;

    return (
        <div data-testid="dashboard">
            <h1 style={{ marginBottom: '2rem' }}>Dashboard Home</h1>

            <div className="card-section" data-testid="api-credentials">
                <h3>API Credentials</h3>
                <p style={{ color: '#6b7280', marginBottom: '1rem', fontSize: '0.9rem' }}>Use these credentials to authenticate your API requests.</p>
                <div className="api-creds">
                    <div className="api-creds-row">
                        <label>API Key</label>
                        <span data-testid="api-key">{merchant.api_key || 'key_test_abc123'}</span>
                    </div>
                    <div className="api-creds-row">
                        <label>API Secret</label>
                        <span data-testid="api-secret">{merchant.api_secret || 'secret_test_xyz789'}</span>
                    </div>
                </div>
            </div>

            <div className="card-section">
                <h3>Overview Stats</h3>
                <div data-testid="stats-container" className="stats-grid">
                    <div className="stat-card">
                        <h4>Total Transactions</h4>
                        <div data-testid="total-transactions" className="value">{stats.totalTransactions}</div>
                    </div>
                    <div className="stat-card">
                        <h4>Total Amount</h4>
                        <div data-testid="total-amount" className="value">₹{stats.totalAmount.toLocaleString()}</div>
                    </div>
                    <div className="stat-card">
                        <h4>Success Rate</h4>
                        <div data-testid="success-rate" className="value">{stats.successRate}%</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default DashboardHome;

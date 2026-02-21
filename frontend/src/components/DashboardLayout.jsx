import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';

function DashboardLayout() {
    const navigate = useNavigate();

    const handleLogout = () => {
        navigate('/login');
    };

    return (
        <div className="dashboard-layout">
            <aside className="sidebar">
                <h2>Payment Gateway</h2>
                <nav className="sidebar-nav">
                    <NavLink
                        to="/dashboard"
                        end
                        className={({ isActive }) => (isActive ? 'active' : '')}
                    >
                        Dashboard Home
                    </NavLink>
                    <NavLink
                        to="/dashboard/transactions"
                        className={({ isActive }) => (isActive ? 'active' : '')}
                    >
                        Transactions
                    </NavLink>
                </nav>
                <button style={{ marginTop: 'auto', background: 'transparent', color: '#ef4444', textAlign: 'left', padding: '0.75rem 1rem', width: '100%' }} onClick={handleLogout}>
                    Logout
                </button>
            </aside>
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}

export default DashboardLayout;

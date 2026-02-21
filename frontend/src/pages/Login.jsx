import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        if (email && password) {
            // Basic mock login for phase 1 requirements
            navigate('/dashboard');
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h1>Gateway Merchant Login</h1>
                <form data-testid="login-form" onSubmit={handleLogin} className="login-form">
                    <input
                        data-testid="email-input"
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <input
                        data-testid="password-input"
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <button data-testid="login-button" type="submit" className="login-btn">
                        Login
                    </button>
                </form>
            </div>
        </div>
    );
}

export default Login;

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = 'http://localhost:4000';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('client@example.com');
  const [phone, setPhone] = useState('0412345678');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Login failed');
      }

      const data = await res.json();
      if (typeof window !== 'undefined') {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('customerName', data.customer.name || '');
      }

      router.push('/bookings');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        justifyContent: 'center'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 520,
          backgroundColor: 'white',
          padding: '2rem 2.25rem',
          borderRadius: 12,
          boxShadow: '0 12px 30px rgba(15,23,42,0.12)'
        }}
      >
        <h1
          style={{
            margin: 0,
            marginBottom: '0.4rem',
            fontSize: 28,
            fontWeight: 700
          }}
        >
          Customer Login
        </h1>
        <p
          style={{
            margin: 0,
            marginBottom: '1.5rem',
            fontSize: 14,
            color: '#6b7280'
          }}
        >
          Enter the email and phone number associated with your bookings.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
        >
          <label style={{ fontSize: 14 }}>
            <div style={{ marginBottom: 4 }}>Email</div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.7rem',
                borderRadius: 8,
                border: '1px solid #d1d5db',
                fontSize: 14,
                outline: 'none'
              }}
            />
          </label>

          <label style={{ fontSize: 14 }}>
            <div style={{ marginBottom: 4 }}>Phone</div>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.7rem',
                borderRadius: 8,
                border: '1px solid #d1d5db',
                fontSize: 14,
                outline: 'none'
              }}
            />
          </label>

          {error && (
            <div
              style={{
                color: '#b91c1c',
                fontSize: 13,
                marginTop: 2
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.8rem',
              padding: '0.7rem 1rem',
              borderRadius: 999,
              border: 'none',
              background:
                'linear-gradient(90deg, #2563eb 0%, #1d4ed8 50%, #1d4ed8 100%)',
              color: 'white',
              fontWeight: 600,
              fontSize: 14,
              cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.75 : 1,
              boxShadow: '0 6px 18px rgba(37,99,235,0.45)'
            }}
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>
      </div>
    </div>
  );
}

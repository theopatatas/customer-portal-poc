'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = 'http://localhost:4000';

async function apiFetch(path, options = {}) {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

function statusStyles(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('complete')) {
    return {
      label: status,
      backgroundColor: '#dcfce7',
      color: '#166534'
    };
  }
  if (s.includes('schedule') || s.includes('book')) {
    return {
      label: status,
      backgroundColor: '#dbeafe',
      color: '#1d4ed8'
    };
  }
  return {
    label: status || 'Unknown',
    backgroundColor: '#e5e7eb',
    color: '#374151'
  };
}

export default function BookingsPage() {
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customerName, setCustomerName] = useState('');

  // 1) Mark as mounted on client
  useEffect(() => {
    setMounted(true);
  }, []);

  // 2) Once mounted, load name + bookings
  useEffect(() => {
    if (!mounted) return;

    if (typeof window !== 'undefined') {
      const name = window.localStorage.getItem('customerName') || '';
      setCustomerName(name);
    }

    async function load() {
      try {
        const data = await apiFetch('/api/bookings');
        setBookings(data);
      } catch (err) {
        if (err.message.toLowerCase().includes('unauthorized')) {
          router.push('/login');
        } else {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [mounted, router]);

  function handleLogout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('customerName');
    }
    router.push('/login');
  }

  // While the page is mounting, show a simple skeleton instead of a blank white page
  if (!mounted) {
    return (
      <div
        style={{
          fontSize: 14,
          color: '#6b7280'
        }}
      >
        Loading bookings…
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '1.5rem',
          alignItems: 'center'
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 28,
              fontWeight: 700
            }}
          >
            My Bookings
          </h1>
          {customerName && (
            <div
              style={{
                fontSize: 13,
                color: '#6b7280',
                marginTop: 4
              }}
            >
              Signed in as <span style={{ fontWeight: 500 }}>{customerName}</span>
            </div>
          )}
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: '0.45rem 0.9rem',
            borderRadius: 999,
            border: '1px solid #d1d5db',
            backgroundColor: 'white',
            fontSize: 13,
            cursor: 'pointer'
          }}
        >
          Log out
        </button>
      </div>

      {loading && <div>Loading bookings…</div>}
      {error && (
        <div
          style={{
            color: '#b91c1c',
            marginBottom: '0.75rem',
            fontSize: 14
          }}
        >
          {error}
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <div
          style={{
            padding: '0.85rem 1rem',
            backgroundColor: '#f9fafb',
            borderRadius: 8,
            border: '1px dashed #e5e7eb',
            fontSize: 14,
            color: '#6b7280'
          }}
        >
          You do not have any bookings yet.
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
          maxWidth: 720
        }}
      >
        {bookings.map((b) => {
          const status = statusStyles(b.status);
          return (
            <div
              key={b.uuid}
              style={{
                backgroundColor: 'white',
                padding: '0.9rem 1.1rem',
                borderRadius: 10,
                border: '1px solid #e5e7eb',
                cursor: 'pointer',
                transition: 'box-shadow 120ms ease, transform 120ms ease',
                boxShadow: '0 1px 2px rgba(15,23,42,0.04)'
              }}
              onClick={() => router.push(`/bookings/${b.uuid}`)}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow =
                  '0 8px 20px rgba(15,23,42,0.12)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow =
                  '0 1px 2px rgba(15,23,42,0.04)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 2
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 15
                  }}
                >
                  Job #{b.generated_job_id || b.uuid}
                </div>
              </div>

              <div
                style={{
                  fontSize: 13,
                  color: '#4b5563',
                  marginBottom: 2
                }}
              >
                {(b.contact_first || '') + ' ' + (b.contact_last || '')}
              </div>

              <div
                style={{
                  fontSize: 14,
                  marginTop: 2,
                  marginBottom: 2
                }}
              >
                {b.description || 'No description'}
              </div>

              <div
                style={{
                  fontSize: 12,
                  color: '#6b7280',
                  marginBottom: 6
                }}
              >
                {b.job_address}
              </div>

              <span
                style={{
                  display: 'inline-block',
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 999,
                  backgroundColor: status.backgroundColor,
                  color: status.color,
                  fontWeight: 500,
                  textTransform: 'capitalize'
                }}
              >
                {status.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

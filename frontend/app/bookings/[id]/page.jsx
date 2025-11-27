'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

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

export default function BookingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobUuid = params.id;

  const [booking, setBooking] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingBooking, setLoadingBooking] = useState(true);
  const [loadingAttachments, setLoadingAttachments] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [messageBody, setMessageBody] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!jobUuid) return;
    async function loadAll() {
      try {
        const [b, a, m] = await Promise.all([
          apiFetch(`/api/bookings/${jobUuid}`),
          apiFetch(`/api/bookings/${jobUuid}/attachments`),
          apiFetch(`/api/bookings/${jobUuid}/messages`)
        ]);
        setBooking(b);
        setAttachments(a);
        setMessages(m);
      } catch (err) {
        if (err.message.toLowerCase().includes('unauthorized')) {
          router.push('/login');
        } else {
          setError(err.message);
        }
      } finally {
        setLoadingBooking(false);
        setLoadingAttachments(false);
        setLoadingMessages(false);
      }
    }
    loadAll();
  }, [jobUuid, router]);

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!messageBody.trim()) return;
    try {
      const newMessage = await apiFetch(
        `/api/bookings/${jobUuid}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ body: messageBody.trim() })
        }
      );
      setMessages((prev) => [...prev, newMessage]);
      setMessageBody('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ marginTop: '1rem' }}>
      <button
        onClick={() => router.push('/bookings')}
        style={{
          marginBottom: '1rem',
          padding: '0.3rem 0.6rem',
          borderRadius: 4,
          border: '1px solid #d1d5db',
          backgroundColor: 'white',
          cursor: 'pointer'
        }}
      >
        ← Back to bookings
      </button>

      {error && (
        <div style={{ color: '#b91c1c', marginBottom: '0.75rem' }}>{error}</div>
      )}

      {loadingBooking && <div>Loading booking…</div>}
      {!loadingBooking && booking && (
        <section
          style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: 8,
            border: '1px solid #e5e7eb',
            marginBottom: '1rem'
          }}
        >
          <h1 style={{ marginTop: 0, marginBottom: '0.25rem' }}>
            Booking Detail
          </h1>
          <div style={{ fontSize: 14, color: '#4b5563' }}>
            Job UUID: {jobUuid}
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            <strong>Description:</strong>{' '}
            {booking.description || 'No description'}
          </div>
          <div style={{ marginTop: '0.25rem' }}>
            <strong>Address:</strong> {booking.job_address}
          </div>
          <div style={{ marginTop: '0.25rem' }}>
            <strong>Status:</strong> {booking.status}
          </div>
          <div style={{ marginTop: '0.25rem' }}>
            <strong>Contact:</strong>{' '}
            {(booking.contact_first || '') + ' ' + (booking.contact_last || '')}
          </div>
        </section>
      )}

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr',
          gap: '1rem',
          alignItems: 'flex-start'
        }}
      >
        {/* Attachments */}
        <div
          style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: 8,
            border: '1px solid #e5e7eb'
          }}
        >
          <h2 style={{ marginTop: 0 }}>Attachments</h2>
          {loadingAttachments && <div>Loading attachments…</div>}
          {!loadingAttachments && attachments.length === 0 && (
            <div>No attachments.</div>
          )}
          <ul style={{ paddingLeft: '1.1rem', fontSize: 14 }}>
            {attachments.map((att) => (
              <li key={att.uuid} style={{ marginBottom: '0.35rem' }}>
                <a
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#2563eb', textDecoration: 'underline' }}
                >
                  {att.filename || att.attachment_name || att.uuid}
                </a>{' '}
                <span style={{ color: '#6b7280' }}>
                  ({att.mime_type || 'file'})
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Messages */}
        <div
          style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: 8,
            border: '1px solid #e5e7eb'
          }}
        >
          <h2 style={{ marginTop: 0 }}>Messages</h2>
          {loadingMessages && <div>Loading messages…</div>}
          {!loadingMessages && messages.length === 0 && (
            <div style={{ fontSize: 14, color: '#6b7280' }}>
              No messages yet. Use the form below to send one.
            </div>
          )}
          <div
            style={{
              maxHeight: 200,
              overflowY: 'auto',
              marginBottom: '0.75rem',
              border: '1px solid #e5e7eb',
              borderRadius: 6,
              padding: '0.5rem'
            }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  marginBottom: '0.5rem',
                  fontSize: 14,
                  padding: '0.4rem 0.6rem',
                  borderRadius: 4,
                  backgroundColor:
                    m.from === 'customer' ? '#eff6ff' : '#f3f4f6'
                }}
              >
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  {m.from} • {new Date(m.createdAt).toLocaleString()}
                </div>
                <div>{m.body}</div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendMessage}>
            <textarea
              rows={3}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder="Type your message about this booking…"
              style={{
                width: '100%',
                padding: 8,
                borderRadius: 4,
                border: '1px solid #d1d5db',
                marginBottom: '0.5rem',
                fontFamily: 'inherit',
                fontSize: 14
              }}
            />
            <button
              type="submit"
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: 4,
                border: 'none',
                backgroundColor: '#16a34a',
                color: 'white',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              Send message
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

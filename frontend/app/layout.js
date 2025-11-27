export const metadata = {
  title: 'Customer Portal POC',
  description: 'Minimal customer portal using Next.js + Express'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: 0,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, system-ui, -system-ui, sans-serif',
          backgroundColor: '#f3f4f6',
          color: '#111827'
        }}
      >
        <header
          style={{
            backgroundColor: '#020617',
            color: 'white',
            padding: '0.9rem 1.5rem',
            fontWeight: 600,
            fontSize: 16,
            letterSpacing: 0.3
          }}
        >
          Customer Portal
        </header>
        <main
          style={{
            minHeight: 'calc(100vh - 56px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: '2.5rem 1rem'
          }}
        >
          <div style={{ width: '100%', maxWidth: 900 }}>{children}</div>
        </main>
      </body>
    </html>
  );
}

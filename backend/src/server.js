require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const app = express();

const PORT = process.env.PORT || 4000;
const SERVICEM8_BASE_URL =
  process.env.SERVICEM8_BASE_URL || 'https://api.servicem8.com/api_1.0';
const SERVICEM8_API_KEY = process.env.SERVICEM8_API_KEY;

if (!SERVICEM8_API_KEY) {
  console.warn(
    '[WARN] SERVICEM8_API_KEY is not set. ServiceM8 calls will fail if used.'
  );
}

app.use(express.json());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000'
  })
);
app.use(morgan('dev'));

/**
 * In-memory demo stores
 */
const customers = [
  {
    id: 'cust-1',
    email: 'client@example.com', // login email (adjust if you want)
    phone: '0412345678',         // login phone (adjust if you want)
    name: 'Demo Customer'
  }
];

const sessions = new Map(); // token -> customer object
const messages = [];        // { id, jobUuid, customerId, body, from, createdAt }

/**
 * Utility: normalize phone comparison
 */
function normalizePhone(phone) {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
}

/**
 * ServiceM8 HTTP client helpers (kept for later real integration)
 */
function sm8Headers() {
  return {
    'X-Api-Key': SERVICEM8_API_KEY,
    Accept: 'application/json',
    'Content-Type': 'application/json'
  };
}

async function fetchJobsFromServiceM8() {
  if (!SERVICEM8_API_KEY) {
    throw new Error('ServiceM8 API key not configured');
  }

  const url = `${SERVICEM8_BASE_URL}/job.json?cursor=-1`;

  try {
    const res = await axios.get(url, { headers: sm8Headers() });
    return res.data;
  } catch (err) {
    console.error(
      'ServiceM8 job fetch failed:',
      err.response?.status,
      err.response?.data || err.message
    );
    throw err;
  }
}

async function fetchJobByUuid(jobUuid) {
  const url = `${SERVICEM8_BASE_URL}/job/${encodeURIComponent(jobUuid)}.json`;
  const res = await axios.get(url, { headers: sm8Headers() });
  return res.data;
}

async function fetchAttachmentsForJob(jobUuid) {
  const filter = encodeURIComponent(`related_object_uuid eq '${jobUuid}'`);
  const url = `${SERVICEM8_BASE_URL}/attachment.json?$filter=${filter}`;
  const res = await axios.get(url, { headers: sm8Headers() });
  return res.data;
}

/**
 * Auth middleware
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const [, token] = authHeader.split(' ');
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.customer = sessions.get(token);
  return next();
}

/**
 * Routes
 */

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Login using email + phone
app.post('/api/auth/login', (req, res) => {
  console.log('POST /api/auth/login body:', req.body);

  const { email, phone } = req.body || {};
  if (!email || !phone) {
    return res.status(400).json({ error: 'Email and phone are required' });
  }

  const normalizedPhone = normalizePhone(phone);
  const customer = customers.find(
    (c) =>
      c.email.toLowerCase() === String(email).toLowerCase() &&
      normalizePhone(c.phone) === normalizedPhone
  );

  if (!customer) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = uuidv4();
  sessions.set(token, customer);

  return res.json({
    token,
    customer: {
      id: customer.id,
      email: customer.email,
      phone: customer.phone,
      name: customer.name
    }
  });
});

// List bookings – TEMPORARY FAKE DATA to prove UI + auth work
app.get('/api/bookings', authMiddleware, (req, res) => {
  const fakeJobs = [
    {
      uuid: 'job-1',
      status: 'Scheduled',
      description: 'Test job 1',
      job_address: '123 Example St',
      contact_first: 'Demo',
      contact_last: 'Customer',
      generated_job_id: '1001'
    },
    {
      uuid: 'job-2',
      status: 'Completed',
      description: 'Test job 2',
      job_address: '456 Sample Ave',
      contact_first: 'Demo',
      contact_last: 'Customer',
      generated_job_id: '1002'
    }
  ];

  res.json(fakeJobs);
});

// Get specific booking detail – currently just returns a simple object for fake jobs
app.get('/api/bookings/:jobUuid', authMiddleware, async (req, res) => {
  const { jobUuid } = req.params;

  // For now, just echo some minimal detail for the fake jobs:
  res.json({
    uuid: jobUuid,
    description: `Details for booking ${jobUuid}`,
    job_address: '123 Example St',
    status: 'Scheduled',
    contact_first: 'Demo',
    contact_last: 'Customer'
  });

  // Later, when using ServiceM8 for real:
  // try {
  //   const job = await fetchJobByUuid(jobUuid);
  //   res.json(job);
  // } catch (err) {
  //   console.error('Error fetching job detail:', err.message);
  //   res.status(500).json({ error: 'Failed to fetch booking detail' });
  // }
});

// Get attachments – currently returns empty list (no real ServiceM8 yet)
app.get('/api/bookings/:jobUuid/attachments', authMiddleware, async (req, res) => {
  // For now, no attachments
  res.json([]);

  // Later:
  // const { jobUuid } = req.params;
  // try {
  //   const attachments = await fetchAttachmentsForJob(jobUuid);
  //   res.json(attachments);
  // } catch (err) {
  //   console.error('Error fetching attachments:', err.message);
  //   res.status(500).json({ error: 'Failed to fetch attachments' });
  // }
});

// Get messages
app.get('/api/bookings/:jobUuid/messages', authMiddleware, (req, res) => {
  const { jobUuid } = req.params;
  const customerId = req.customer.id;
  const filtered = messages.filter(
    (m) => m.jobUuid === jobUuid && m.customerId === customerId
  );
  res.json(filtered);
});

// Post message
app.post('/api/bookings/:jobUuid/messages', authMiddleware, (req, res) => {
  const { jobUuid } = req.params;
  const { body } = req.body || {};

  if (!body) {
    return res.status(400).json({ error: 'Message body is required' });
  }

  const message = {
    id: uuidv4(),
    jobUuid,
    customerId: req.customer.id,
    body,
    from: 'customer',
    createdAt: new Date().toISOString()
  };

  messages.push(message);

  res.status(201).json(message);
});

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});

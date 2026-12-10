import { put } from '@vercel/blob';

const FIELDS = ['name', 'role', 'email', 'whatsapp', 'linkedin', 'sells', 'website', 'buyers', 'model', 'where', 'value', 'customers', 'team'];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false });

  // Bots fill the hidden field. Pretend it worked and store nothing.
  if (body.company_url) return res.status(200).json({ ok: true });

  const entry = {};
  for (const k of FIELDS) {
    if (typeof body[k] === 'string' && body[k].trim()) entry[k] = body[k].trim().slice(0, 600);
  }
  if (!Object.keys(entry).length) return res.status(400).json({ ok: false });
  entry.at = new Date().toISOString();

  const who = (entry.name || entry.email || 'someone').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'someone';
  try {
    await put(`inquiries/${entry.at.slice(0, 19).replace(/[:T]/g, '-')}-${who}.json`, JSON.stringify(entry, null, 2), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: true,
    });
  } catch (err) {
    console.error('inquiry not stored', err && err.message);
    return res.status(500).json({ ok: false });
  }
  return res.status(200).json({ ok: true });
}

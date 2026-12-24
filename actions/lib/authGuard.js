const crypto = require('crypto');

function getSecret(params) {
  return (
    params.APP_TOKEN_SECRET ||
    params.TOKEN_SECRET ||
    process.env.APP_TOKEN_SECRET ||
    process.env.TOKEN_SECRET ||
    'dev-local-secret-change-me'
  );
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object') return null;
    if (payload.exp && Math.floor(Date.now() / 1000) >= payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function authenticateRequest(params) {
  const headers = params.__ow_headers || {};
  const authHeader = headers.authorization || headers.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Unauthorized. Please log in again.'
    };
  }

  const session = verifyToken(authHeader.slice(7).trim(), getSecret(params));
  if (!session) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Unauthorized. Please log in again.'
    };
  }

  return { ok: true, session };
}

module.exports = { authenticateRequest, getSecret, verifyToken };

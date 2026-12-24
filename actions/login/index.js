const crypto = require('crypto');
const { Core } = require('@adobe/aio-sdk');
const { findOneOrNull, getCollection } = require('../lib/db');

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  const originalBuf = Buffer.from(originalHex, 'hex');
  const candidateBuf = crypto.scryptSync(password, salt, 64);
  if (originalBuf.length !== candidateBuf.length) return false;
  return crypto.timingSafeEqual(originalBuf, candidateBuf);
}

function getSigningSecret(params) {
  return (
    params.APP_TOKEN_SECRET ||
    params.TOKEN_SECRET ||
    process.env.APP_TOKEN_SECRET ||
    process.env.TOKEN_SECRET ||
    'dev-local-secret-change-me'
  );
}

function signToken(payload, secret) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body
  };
}

function parseRequestBody(params) {
  let parsedBody = {};

  if (typeof params.__ow_body === 'string' && params.__ow_body.trim()) {
    const rawBody = params.__ow_isBase64
      ? Buffer.from(params.__ow_body, 'base64').toString('utf8')
      : params.__ow_body;
    parsedBody = JSON.parse(rawBody);
  } else if (params.__ow_body && typeof params.__ow_body === 'object') {
    parsedBody = params.__ow_body;
  }

  return {
    ...params,
    ...parsedBody
  };
}

async function main(params) {
  const logger = Core.Logger('user-login', { level: params.LOG_LEVEL || 'info' });

  try {
    let body;
    try {
      body = parseRequestBody(params);
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body' });
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return jsonResponse(400, { error: 'email and password are required' });
    }

    const usersCol = await getCollection(params, 'users');
    const user = await findOneOrNull(usersCol, { email });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonResponse(401, { error: 'Invalid email or password' });
    }

    const secret = getSigningSecret(params);
    const nowSec = Math.floor(Date.now() / 1000);
    const token = signToken(
      {
        sub: String(user._id || user.email),
        email: user.email,
        name: user.name,
        iat: nowSec,
        exp: nowSec + 60 * 60 * 24
      },
      secret
    );

    logger.info(`User logged in: ${email}`);

    return jsonResponse(200, {
      token,
      user: {
        id: String(user._id || user.email),
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    logger.error(error);
    return jsonResponse(500, { error: error.message || 'Login failed' });
  }
}

exports.main = main;
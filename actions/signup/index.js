const crypto = require('crypto');
const { Core } = require('@adobe/aio-sdk');
const { findOneOrNull, getCollection } = require('../lib/db');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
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
  const logger = Core.Logger('user-signup', { level: params.LOG_LEVEL || 'info' });

  try {
    let body;
    try {
      body = parseRequestBody(params);
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body' });
    }

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email || !password) {
      return jsonResponse(400, { error: 'name, email, and password are required' });
    }

    if (password.length < 6) {
      return jsonResponse(400, { error: 'Password must be at least 6 characters' });
    }

    const usersCol = await getCollection(params, 'users');
    const existing = await findOneOrNull(usersCol, { email });
    if (existing) {
      return jsonResponse(409, { error: 'An account with this email already exists' });
    }

    const userDoc = {
      name,
      email,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString()
    };

    const insertResult = await usersCol.insertOne(userDoc);
    const userId = insertResult?.insertedId || crypto.randomUUID();

    logger.info(`Created user ${email}`);

    return jsonResponse(201, {
      message: 'Account created successfully',
      user: {
        id: String(userId),
        name,
        email
      }
    });
  } catch (error) {
    logger.error(error);
    return jsonResponse(500, { error: error.message || 'Failed to create account' });
  }
}

exports.main = main;
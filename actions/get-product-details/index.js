const { Core } = require('@adobe/aio-sdk');
const { getCollection } = require('../lib/db');
const { getSecret, verifyToken } = require('../lib/authGuard');

function getBearerToken(params) {
  const headers = params.__ow_headers || {};
  const authHeader = headers.authorization || headers.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

async function main(params) {
  const logger = Core.Logger('get-product-details', { level: params.LOG_LEVEL || 'info' });

  try {
    const token = getBearerToken(params);
    const session = verifyToken(token, getSecret(params));
    if (!session) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: { error: 'Unauthorized. Please log in again.' }
      };
    }

    const sku = (params.sku || '').trim();
    const id = (params.id || '').trim();
    if (!sku && !id) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: { error: 'sku or id is required' }
      };
    }

    const productsCol = await getCollection(params, 'products');
    const product = sku
      ? await productsCol.findOne({ sku })
      : await productsCol.findOne({ _id: id });

    if (!product) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: { error: 'Product not found' }
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: { product }
    };
  } catch (error) {
    logger.error(error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: { error: error.message || 'Failed to fetch product details' }
    };
  }
}

exports.main = main;
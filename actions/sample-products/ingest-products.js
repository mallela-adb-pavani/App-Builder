const { Core } = require('@adobe/aio-sdk');
const { getCollection } = require('../lib/db');
const { authenticateRequest } = require('../lib/authGuard');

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
    const raw = params.__ow_isBase64
      ? Buffer.from(params.__ow_body, 'base64').toString('utf8')
      : params.__ow_body;
    parsedBody = JSON.parse(raw);
  } else if (params.__ow_body && typeof params.__ow_body === 'object') {
    parsedBody = params.__ow_body;
  }
  return { ...params, ...parsedBody };
}

function validateProduct(product, index) {
  const errors = [];
  if (!product || typeof product !== 'object' || Array.isArray(product)) {
    return [`products[${index}] must be an object`];
  }
  if (!product.sku || typeof product.sku !== 'string') {
    errors.push(`products[${index}].sku is required`);
  }
  if (!product.name || typeof product.name !== 'string') {
    errors.push(`products[${index}].name is required`);
  }
  if (!product.category || typeof product.category !== 'string') {
    errors.push(`products[${index}].category is required`);
  }
  if (typeof product.price !== 'number' || Number.isNaN(product.price) || product.price < 0) {
    errors.push(`products[${index}].price must be a non-negative number`);
  }
  return errors;
}

async function main(params) {
  const logger = Core.Logger('ingest-products', { level: params.LOG_LEVEL || 'info' });

  try {
    const auth = authenticateRequest(params);
    if (!auth.ok) {
      return jsonResponse(auth.statusCode, { error: auth.error });
    }

    const body = parseRequestBody(params);
    const products = body.products;

    if (!Array.isArray(products) || products.length === 0) {
      return jsonResponse(400, { error: 'products must be a non-empty array' });
    }

    const validationErrors = products.flatMap((item, idx) => validateProduct(item, idx));
    if (validationErrors.length > 0) {
      return jsonResponse(400, {
        error: 'Product validation failed',
        details: validationErrors
      });
    }

    const col = await getCollection(params, 'products');
    const now = new Date().toISOString();
    let inserted = 0;
    let updated = 0;

    for (const item of products) {
      const sku = item.sku.trim();
      const doc = {
        sku,
        name: item.name.trim(),
        category: item.category.trim(),
        price: Number(item.price),
        description: typeof item.description === 'string' ? item.description.trim() : '',
        image: typeof item.image === 'string' ? item.image.trim() : '',
        source: 'ingested',
        updatedAt: now
      };

      let existing = null;
      try {
        existing = await col.findOne({ sku });
      } catch (err) {
        const msg = String(err?.message || '');
        if (!msg.includes('Document not found') && !msg.includes('findOne')) {
          throw err;
        }
      }

      if (existing) {
        if (typeof col.updateOne === 'function') {
          await col.updateOne({ sku }, { $set: doc });
        } else if (typeof col.upsert === 'function') {
          await col.upsert({ sku }, { ...doc, createdAt: existing.createdAt || now });
        } else {
          await col.insertOne({ ...doc, createdAt: existing.createdAt || now });
        }
        updated += 1;
      } else {
        await col.insertOne({ ...doc, createdAt: now });
        inserted += 1;
      }
    }

    logger.info(`Bulk ingest complete: inserted=${inserted}, updated=${updated}`);
    return jsonResponse(200, {
      message: 'Bulk product ingestion completed',
      total: products.length,
      inserted,
      updated
    });
  } catch (error) {
    logger.error(error);
    return jsonResponse(500, { error: error.message || 'Bulk ingest failed' });
  }
}

exports.main = main;
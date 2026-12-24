const { Core } = require('@adobe/aio-sdk');
const { buildSchema, graphql } = require('graphql');
const { getCollection } = require('../lib/db');
const { authenticateRequest } = require('../lib/authGuard');

const schema = buildSchema(`
  type Product {
    sku: String!
    name: String!
    category: String!
    price: Float!
    description: String
    image: String
    source: String
    createdAt: String
    updatedAt: String
  }

  type ProductPage {
    items: [Product!]!
    total: Int!
    page: Int!
    limit: Int!
  }

  type Query {
    products(
      search: String
      category: String
      sort: String
      page: Int = 1
      limit: Int = 20
      ingestedOnly: Boolean = true
    ): ProductPage!
    product(sku: String!): Product
  }
`);

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    },
    body
  };
}

function parseBody(params) {
  if (typeof params.__ow_body === 'string' && params.__ow_body.trim()) {
    const raw = params.__ow_isBase64
      ? Buffer.from(params.__ow_body, 'base64').toString('utf8')
      : params.__ow_body;
    return JSON.parse(raw);
  }
  if (params.__ow_body && typeof params.__ow_body === 'object') {
    return params.__ow_body;
  }
  return params;
}

async function fetchAllProducts(col) {
  if (typeof col.find === 'function') {
    const cursor = col.find({});
    if (typeof cursor.toArray === 'function') return cursor.toArray();
    if (Array.isArray(cursor)) return cursor;
  }
  if (typeof col.getAll === 'function') {
    const res = await col.getAll();
    return Array.isArray(res) ? res : (res?.documents || []);
  }
  return [];
}

function isIngestedProduct(p) {
  const sku = String(p?.sku || '').toUpperCase();
  return p?.source === 'ingested' || sku.startsWith('INGEST-') || sku.startsWith('GQL-');
}

async function main(params) {
  const logger = Core.Logger('graphql', { level: params.LOG_LEVEL || 'info' });

  if (params.__ow_method === 'OPTIONS') {
    return jsonResponse(200, { ok: true }, params);
  }

  try {
    const auth = authenticateRequest(params);
    if (!auth.ok) {
      return jsonResponse(auth.statusCode, { error: auth.error }, params);
    }

    const { query, variables, operationName } = parseBody(params);
    if (!query || typeof query !== 'string') {
      return jsonResponse(400, { error: 'GraphQL query string is required' }, params);
    }

    const col = await getCollection(params, 'products');

    const rootValue = {
      products: async ({ search, category, sort, page = 1, limit = 20, ingestedOnly = true }) => {
        let items = await fetchAllProducts(col);

        if (ingestedOnly) {
          items = items.filter(isIngestedProduct);
        }

        if (category && category !== 'All Categories') {
          const catLower = category.trim().toLowerCase();
          items = items.filter((p) => String(p.category || '').toLowerCase() === catLower);
        }

        if (search && search.trim()) {
          const q = search.trim().toLowerCase();
          items = items.filter(
            (p) =>
              String(p.sku || '').toLowerCase().includes(q) ||
              String(p.name || '').toLowerCase().includes(q) ||
              String(p.description || '').toLowerCase().includes(q)
          );
        }

        if (sort === 'price_asc') {
          items.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
        } else if (sort === 'price_desc') {
          items.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
        }

        const total = items.length;
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 20));
        const safePage = Math.max(1, Number(page) || 1);
        const start = (safePage - 1) * safeLimit;

        return {
          items: items.slice(start, start + safeLimit),
          total,
          page: safePage,
          limit: safeLimit
        };
      },

      product: async ({ sku }) => {
        const cleanSku = String(sku || '').trim();
        if (!cleanSku) return null;
        try {
          return await col.findOne({ sku: cleanSku });
        } catch (err) {
          const msg = String(err?.message || '');
          if (msg.includes('Document not found')) return null;
          throw err;
        }
      }
    };

    const result = await graphql({
      schema,
      source: query,
      rootValue,
      variableValues: variables || {},
      operationName
    });

    if (result.errors?.length) {
      logger.warn('GraphQL errors:', result.errors);
      return jsonResponse(
        400,
        {
          data: result.data || null,
          errors: result.errors.map((e) => ({ message: e.message }))
        },
        params
      );
    }

    return jsonResponse(200, { data: result.data }, params);
  } catch (error) {
    logger.error(error);
    return jsonResponse(500, { error: error.message || 'GraphQL execution failed' }, params);
  }
}

exports.main = main;
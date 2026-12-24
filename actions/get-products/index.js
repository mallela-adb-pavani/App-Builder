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
  const logger = Core.Logger('get-products', { level: params.LOG_LEVEL || 'info' });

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

    const productsCol = await getCollection(params, 'products');
    let items = await productsCol.find({}).toArray();

    const category = (params.category || '').trim();
    const search = (params.search || '').trim().toLowerCase();
    const sort = (params.sort || '').trim();
    const page = Math.max(1, parseInt(params.page || '1', 10) || 1);
    const pageSize = Math.max(1, parseInt(params.pageSize || '8', 10) || 8);

    if (category && category.toLowerCase() !== 'all') {
      items = items.filter(
        (item) => (item.category || '').toLowerCase() === category.toLowerCase()
      );
    }

    if (search) {
      items = items.filter((item) => {
        const hay = `${item.name || ''} ${item.sku || ''} ${item.description || ''}`.toLowerCase();
        return hay.includes(search);
      });
    }

    if (sort === 'price_asc') {
      items.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sort === 'price_desc') {
      items.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sort === 'name_asc') {
      items.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const pagedItems = items.slice(start, start + pageSize);

    logger.info(`Returned ${pagedItems.length} products for ${session.email}`);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: {
        products: pagedItems,
        page,
        pageSize,
        total,
        totalPages
      }
    };
  } catch (error) {
    logger.error(error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: { error: error.message || 'Failed to fetch products' }
    };
  }
}

exports.main = main;
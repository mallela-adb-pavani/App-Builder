const { Core } = require('@adobe/aio-sdk');
const { getCollection } = require('../lib/db');

const SAMPLE_PRODUCTS = [
  {
    sku: 'SH-101',
    name: 'Classic Running Shoes',
    category: 'Footwear',
    price: 2499,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
    description: 'Lightweight mesh running shoes with cushioned sole for daily training.'
  },
  {
    sku: 'BG-204',
    name: 'Everyday Laptop Backpack',
    category: 'Bags',
    price: 1799,
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600',
    description: 'Water-resistant backpack with padded 16-inch laptop sleeve.'
  },
  {
    sku: 'HD-309',
    name: 'Wireless Over-Ear Headphones',
    category: 'Electronics',
    price: 3999,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
    description: 'Comfortable Bluetooth headphones with up to 30 hours of battery life.'
  },
  {
    sku: 'WT-412',
    name: 'Minimalist Analog Watch',
    category: 'Accessories',
    price: 2999,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
    description: 'Clean stainless-steel dial paired with a durable everyday strap.'
  }
];

async function main(params) {
  const logger = Core.Logger('sample-products', { level: params.LOG_LEVEL || 'info' });

  try {
    const productsCol = await getCollection(params, 'products');

    for (const item of SAMPLE_PRODUCTS) {
      await productsCol.replaceOne({ sku: item.sku }, item, { upsert: true });
    }

    const storedItems = await productsCol.find({}).toArray();
    logger.info(`Stored and verified ${storedItems.length} products`);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: {
        message: 'Sample products loaded successfully',
        count: storedItems.length,
        products: storedItems
      }
    };
  } catch (error) {
    logger.error(error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: { error: error.message || 'Failed to load sample products' }
    };
  }
}

exports.main = main;
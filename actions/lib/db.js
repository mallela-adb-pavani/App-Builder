const { Core } = require('@adobe/aio-sdk')
const libDb = require('@adobe/aio-lib-db')

async function getCollection(params, collectionName) {
  const tokenResponse = await Core.AuthClient.generateAccessToken(params)
  const accessToken = tokenResponse && tokenResponse.access_token
  if (!accessToken) {
    throw new Error('Missing IMS access token for Database Storage')
  }

  const region = params.AIO_DB_REGION || process.env.AIO_DB_REGION || 'amer'
  const db = await libDb.init({ token: accessToken, region })
  const client = await db.connect()
  const collections = await client.listCollections({ name: collectionName })
  const exists = collections.some((collection) => collection.name === collectionName)

  return exists
    ? client.collection(collectionName)
    : client.createCollection(collectionName)
}

async function findOneOrNull(collection, filter) {
  try {
    return await collection.findOne(filter)
  } catch (error) {
    if (error && error.message && error.message.includes('Document not found')) {
      return null
    }
    throw error
  }
}

module.exports = { findOneOrNull, getCollection }
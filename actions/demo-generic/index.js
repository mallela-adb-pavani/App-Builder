const { Core } = require('@adobe/aio-sdk')
const { errorResponse, stringParameters } = require('../utils')

async function main (params) {
  const logger = Core.Logger('main', { level: params.LOG_LEVEL || 'info' })

  try {
    logger.info('Calling demo-generic smoke test')
    const target = params.name || 'World'

    const response = {
      statusCode: 200,
      body: {
        message: `Hello, ${target}!`,
        receivedParams: stringParameters(params)
      }
    }

    logger.info(`${response.statusCode}: successful request`)
    return response
  } catch (error) {
    logger.error(error)
    return errorResponse(500, 'server error', logger)
  }
}

exports.main = main
/* 
* <license header>
*/

/* global fetch */

import allActions from './config.json';

const INGESTED_CATALOG_QUERY = `
  fragment IngestedProductFields on Product {
    sku
    name
    category
    price
    description
    image
    source
    createdAt
    updatedAt
  }

  query IngestedCatalog(
    $search: String
    $category: String
    $sort: String
    $page: Int
    $limit: Int
    $ingestedOnly: Boolean!
  ) {
    products(
      search: $search
      category: $category
      sort: $sort
      page: $page
      limit: $limit
      ingestedOnly: $ingestedOnly
    ) {
      items {
        ...IngestedProductFields
      }
      total
      page
      limit
    }
  }
`;

/**
 *
 * Invokes a web action
 *
 * @param  {string} actionUrl
 * @param {object} headers
 * @param  {object} params
 *
 * @returns {Promise<string|object>} the response
 *
 */

async function actionWebInvoke (actionUrl, headers = {}, params = {}, options = { method: 'POST' }) {
  const actionHeaders = {
    'Content-Type': 'application/json',
    ...headers
  }

  const fetchConfig = {
    headers: actionHeaders
  }

  if (window.location.hostname === 'localhost') {
    actionHeaders['x-ow-extra-logging'] = 'on'
  }

  fetchConfig.method = options.method.toUpperCase()

  if (fetchConfig.method === 'GET') {
    actionUrl = new URL(actionUrl)
    Object.keys(params).forEach(key => actionUrl.searchParams.append(key, params[key]))
  } else if (fetchConfig.method === 'POST') {
    fetchConfig.body = JSON.stringify(params)
  }

  const response = await fetch(actionUrl, fetchConfig)

  let content = await response.text()

  if (!response.ok) {
    throw new Error(`failed request to '${actionUrl}' with status: ${response.status} and message: ${content}`)
  }
  try {
    content = JSON.parse(content)
  } catch (e) {
    // response is not json
  }
  return content
}

function getGraphqlActionUrl(getProductsUrl) {
  const url = getProductsUrl || allActions['get-products'];

  if (url) {
    try {
      const parsedUrl = new URL(url);
      parsedUrl.pathname = parsedUrl.pathname.replace(/\/get-products\/?$/, '/graphql');
      return parsedUrl.toString();
    } catch (e) {
      const derivedUrl = String(url).replace(/\/get-products\/?$/, '/graphql');
      if (derivedUrl !== String(url)) return derivedUrl;
    }
  }

  return allActions.graphql || '';
}

function logCatalogFetch({ channel, status, durationMs, count }) {
  const source = channel === 'graphql' ? 'GraphQL' : 'IO REST';
  console.info(
    `[Catalog] ${source} | status=${status} | count=${count} | duration=${durationMs}ms`
  );
}

async function fetchIngestedProductsGraphQL({
  graphqlUrl,
  token,
  search = '',
  category = '',
  sort = '',
  page = 1,
  limit = 8,
  ingestedOnly = true,
  onLog = logCatalogFetch
}) {
  const baseUrl = graphqlUrl || getGraphqlActionUrl();
  if (!baseUrl) throw new Error('GraphQL action URL is not configured');
  if (!token) throw new Error('Please log in again.');

  const startedAt = Date.now();
  let status = 0;

  try {
    const requestUrl = new URL(baseUrl);
    requestUrl.searchParams.set('_cacheBust', String(Date.now()));

    const response = await fetch(requestUrl.toString(), {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        operationName: 'IngestedCatalog',
        query: INGESTED_CATALOG_QUERY,
        variables: {
          search,
          category,
          sort,
          page,
          limit,
          ingestedOnly
        }
      })
    });

    status = response.status;
    const content = await response.json();

    if (!response.ok) {
      throw new Error(content.error || `GraphQL request failed with status ${status}`);
    }

    if (Array.isArray(content.errors) && content.errors.length > 0) {
      throw new Error(content.errors[0].message || 'GraphQL query failed');
    }

    const productsPage = content.data && content.data.products;
    const items = productsPage && Array.isArray(productsPage.items)
      ? productsPage.items
      : [];
    const durationMs = Date.now() - startedAt;
    const result = {
      items,
      total: Number(productsPage && productsPage.total) || 0,
      page: Number(productsPage && productsPage.page) || page,
      limit: Number(productsPage && productsPage.limit) || limit,
      source: 'GraphQL',
      durationMs
    };

    if (onLog) {
      onLog({
        channel: 'graphql',
        status,
        durationMs,
        count: items.length
      });
    }

    return result;
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    if (onLog) {
      onLog({
        channel: 'graphql',
        status,
        durationMs,
        count: 0
      });
    }
    throw error;
  }
}

export {
  fetchIngestedProductsGraphQL,
  getGraphqlActionUrl,
  logCatalogFetch
};

export default actionWebInvoke

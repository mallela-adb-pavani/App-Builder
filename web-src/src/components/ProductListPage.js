import React, { useEffect, useState } from 'react';
import { getAuthToken } from '../services/authStorage';
import {
  fetchIngestedProductsGraphQL,
  getGraphqlActionUrl
} from '../utils';
import ProductCard from './ProductCard';

export default function ProductListPage({ onSelectProduct }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setError('');

      try {
        const result = await fetchIngestedProductsGraphQL({
          graphqlUrl: getGraphqlActionUrl(),
          token: getAuthToken(),
          search: search.trim(),
          category,
          sort,
          page,
          limit: 8,
          ingestedOnly: true
        });

        if (!active) return;

        setProducts(result.items);
        setTotalPages(Math.max(1, Math.ceil(result.total / result.limit)));
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to load products');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, [search, category, sort, page]);

  return (
    <section className="catalog-page">
      <div className="catalog-toolbar">
        <input
          type="search"
          placeholder="Search products..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="catalog-search"
        />

        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="catalog-select"
        >
          <option value="">All Categories</option>
          <option value="Footwear">Footwear</option>
          <option value="Bags">Bags</option>
          <option value="Electronics">Electronics</option>
          <option value="Accessories">Accessories</option>
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setPage(1);
            setSort(e.target.value);
          }}
          className="catalog-select"
        >
          <option value="">Default Sort</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>

      {loading && <p className="catalog-state">Loading products...</p>}
      {error && <p className="catalog-state catalog-error">{error}</p>}

      {!loading && !error && products.length === 0 && (
        <p className="catalog-state">No products matched your filters.</p>
      )}

      <div className="product-grid">
        {products.map((product) => (
          <ProductCard
            key={product.sku || product.id || product.name}
            product={product}
            onSelect={onSelectProduct}
          />
        ))}
      </div>

      <div className="catalog-pagination">
        <button
          type="button"
          className="pagination-button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </button>
        <span className="pagination-label">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="pagination-button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}
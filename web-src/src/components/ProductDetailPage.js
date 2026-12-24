import React, { useEffect, useState } from 'react';
import { callAction } from '../services/apiClient';

export default function ProductDetailPage({ sku, onBack }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      if (!sku) return;
      setLoading(true);
      setError('');

      try {
        const result = await callAction('get-product-details', {
          method: 'GET',
          requiresAuth: true,
          params: { sku }
        });

        if (!active) return;
        setProduct(result.product || result);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to load product details');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [sku]);

  return (
    <section className="detail-page">
      <button className="detail-back" type="button" onClick={onBack}>
        <span aria-hidden="true">←</span> Back to catalog
      </button>

      {loading && <p className="detail-state">Loading product details...</p>}
      {error && <p className="detail-state detail-error">{error}</p>}

      {!loading && !error && product && (
        <div className="detail-card">
          <div className="detail-media">
            {product.image ? (
              <img src={product.image} alt={product.name || sku} />
            ) : (
              <span className="detail-placeholder">No image available</span>
            )}
          </div>
          <div className="detail-content">
            <span className="detail-category">{product.category || 'Catalog'}</span>
            <span className="detail-sku">SKU {product.sku || sku}</span>
            <h1>{product.name}</h1>
            <div className="detail-price">
              {typeof product.price === 'number'
                ? `$${product.price.toFixed(2)}`
                : product.price || 'N/A'}
            </div>
            {product.description && (
              <p className="detail-description">{product.description}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
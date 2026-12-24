import React from 'react';

export default function ProductCard({ product, onSelect }) {
  const sku = product.sku || product.id || '';
  const price =
    typeof product.price === 'number'
      ? `$${product.price.toFixed(2)}`
      : product.price || 'N/A';

  return (
    <article
      onClick={() => sku && onSelect(sku)}
      className="product-card"
      tabIndex={sku ? 0 : -1}
      onKeyDown={(event) => {
        if (sku && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onSelect(sku);
        }
      }}
    >
      <div className="product-card-media">
        {product.image ? (
          <img src={product.image} alt={product.name || sku} />
        ) : (
          <span className="product-placeholder">No image</span>
        )}
        <span className="product-category">{product.category || 'Catalog'}</span>
      </div>
      <div className="product-card-body">
        <span className="product-sku">{sku ? `SKU ${sku}` : 'No SKU'}</span>
        <h3>{product.name || 'Untitled Product'}</h3>
        <div className="product-card-footer">
          <strong>{price}</strong>
          <span>View details →</span>
        </div>
      </div>
    </article>
  );
}
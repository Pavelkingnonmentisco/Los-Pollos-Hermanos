import type { Product } from '../types';
import { formatPrice } from '../lib/format';

type Props = {
  product: Product;
  categoryName?: string;
};

export default function ProductCard({ product, categoryName }: Props) {
  return (
    <article className="product-card" data-reveal>
      <div className="product-card__media">
        <img src={product.image} alt={product.name} loading="lazy" decoding="async" />
        <div className="product-card__shade" aria-hidden="true" />
        {product.badge && <span className="product-card__badge">{product.badge}</span>}
        {product.featured && <span className="product-card__star">Della casa</span>}
      </div>
      <div className="product-card__body">
        <span className="product-card__kicker">
          {categoryName ?? 'La Mesa'}
          {product.groupLabel ? ` · ${product.groupLabel}` : ''}
        </span>
        <h3>{product.name}</h3>
        <p className="product-card__desc">{product.description}</p>
        <p className="product-card__ingredients">
          <strong>Ingredienti</strong>
          {product.ingredients}
        </p>
        <div className="product-card__footer">
          <span className="product-card__price">{formatPrice(product.priceCents)}</span>
          <span className="product-card__note">Disponibile in loco</span>
        </div>
      </div>
    </article>
  );
}

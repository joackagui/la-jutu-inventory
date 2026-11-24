import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { catToken, defaultSweetener, SWEETENERS } from '../lib/brand'
import { formatPrice, formatQuantity, isSoldOut, useChangeStock, type Product } from '../lib/inventory'
import { Package } from './Package'

export function ProductCard({ product }: { product: Product }) {
  const change = useChangeStock()
  const soldOut = isSoldOut(product)
  const tok = catToken(product.category_id)
  const ink = `var(--color-cat-${tok}-ink)`

  return (
    <article
      className="stitch relative flex flex-col rounded-lg bg-cream p-4 shadow-paper"
      style={{ '--stitch': soldOut ? 'var(--color-disabled)' : ink } as CSSProperties}
    >
      {soldOut && (
        <span className="shout absolute right-4 top-4 z-10 -rotate-12 rounded-sm border-[3px] border-error bg-white px-3 py-1 text-lg text-error">
          Agotado
        </span>
      )}
      <div className={`flex items-start gap-4 ${soldOut ? 'opacity-55 grayscale-[.4]' : ''}`}>
        {product.photo_url ? (
          <img src={product.photo_url} alt="" className="size-24 shrink-0 rounded-md border-[3px] border-navy object-cover" />
        ) : (
          <Package category={product.category_id} color={product.color} size="sm" />
        )}
        <div className={`min-w-0 flex-1 pt-1 ${soldOut ? 'pr-24' : ''}`}>
          <h3 className="font-title text-xl font-bold leading-tight">{product.name}</h3>
          {product.sweetener !== defaultSweetener(product.category_id) && (
            <span className="mt-1 inline-block rounded-pill border-2 border-navy bg-white px-2 text-sm font-bold">
              {SWEETENERS.find((s) => s.id === product.sweetener)?.label}
            </span>
          )}
          {product.note && <p className="mt-1 text-base">{product.note}</p>}
        </div>
      </div>

      <ul className="mt-3 divide-y-2 divide-dashed divide-disabled">
        {product.variants.map((v) => {
          const label = `${formatQuantity(v.quantity, v.unit)} — ${formatPrice(v.price_bs)}`
          return (
            <li key={v.id} className="flex flex-wrap items-center justify-end gap-x-2 py-2">
              <span className={`min-w-40 flex-1 font-hand text-2xl font-bold leading-tight ${v.stock === 0 ? 'opacity-60' : ''}`} style={{ color: ink }}>
                {label}
              </span>
              <button
                type="button"
                aria-label={`Quitar uno: ${product.name}, ${label}`}
                disabled={v.stock === 0}
                onClick={() => change.mutate({ variantId: v.id, delta: -1 })}
                className="btn btn-secondary size-14 shrink-0 px-0 text-3xl"
              >
                −
              </button>
              <output
                aria-label={`Quedan ${v.stock}`}
                className="w-14 shrink-0 text-center font-title text-price font-bold tabular-nums"
              >
                {v.stock}
              </output>
              <button
                type="button"
                aria-label={`Agregar uno: ${product.name}, ${label}`}
                onClick={() => change.mutate({ variantId: v.id, delta: 1 })}
                className="btn btn-primary size-14 shrink-0 px-0 text-3xl"
              >
                +
              </button>
            </li>
          )
        })}
      </ul>

      <Link
        to={`/products/${product.id}/edit`}
        className="mt-2 inline-flex min-h-12 items-center self-start rounded-sm px-2 text-lg font-semibold text-teal underline decoration-2 underline-offset-4"
      >
        Editar
      </Link>
    </article>
  )
}

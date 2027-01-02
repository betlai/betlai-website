import { useCmsProducts, type DisplayProduct } from "../cms";
import { Img, Tag, Tilt } from "./ui";
import { Link } from "../router";
import { scrollToId } from "../hooks";

function trackProductClick(p: DisplayProduct) {
  (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.("event", "select_item", {
    item_list_id: "products",
    item_list_name: "Products",
    items: [{ item_id: p.id, item_name: p.name }],
  });
}

/** 3D product card: sand disc, packs floating forward on the Z axis, glare following the pointer. */
export function ProductCard({ p, to, anchor }: { p: DisplayProduct; to?: string; anchor?: boolean }) {
  const inner = (
    <Tilt className="pcard" max={10} style={{ ["--accent" as string]: p.accent }}>
      <div className="pcard__stage">
        <span className="pcard__disc" aria-hidden="true" />
        <div className={`pcard__packs pcard__packs--${p.remoteImage ? 1 : p.images.length}`}>
          {p.remoteImage ? (
            <img src={p.remoteImage} alt={p.name} className="pcard__pack pcard__pack--0" loading="lazy" decoding="async" />
          ) : (
            p.images.map((im, i) => (
              <Img key={im.name} name={im.name} alt={im.alt} sizes="(max-width: 700px) 60vw, 22vw" className={`pcard__pack pcard__pack--${i}`} />
            ))
          )}
        </div>
      </div>
      <div className="pcard__body">
        <Tag>{p.category}</Tag>
        <h3>{p.name}</h3>
        <p className="pcard__sub">{p.tagline}</p>
        <p className="pcard__text">{p.description.split(". ")[0].replace(/\.$/, "")}.</p>
        {anchor && <span className="pcard__more">See product<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
      </div>
    </Tilt>
  );
  if (anchor) {
    return (
      <a href={`#${p.id}`} className="pcard-link" aria-label={`${p.name}: jump to details`} onClick={(e) => { e.preventDefault(); trackProductClick(p); scrollToId(p.id); }}>
        {inner}
      </a>
    );
  }
  return <Link to={to ?? "/products"} className="pcard-link" aria-label={`${p.name}: view products`} onClick={() => trackProductClick(p)}>{inner}</Link>;
}

export function ProductCards({ anchor }: { anchor?: boolean }) {
  const products = useCmsProducts();
  return (
    <div className="pcards">
      {products.map((p) => <ProductCard key={p.id} p={p} anchor={anchor} />)}
    </div>
  );
}

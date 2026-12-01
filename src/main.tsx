import { hydrateRoot, createRoot } from "react-dom/client";
import "./styles/index.css";
import { App } from "./App";
import { readPath } from "./router";
import { HASH_ROUTER } from "./config";

const container = document.getElementById("root")!;
const path = readPath();

if (!HASH_ROUTER && container.firstElementChild) {
  // prerendered markup is present: attach React to it (the prerendered route is on <body data-initial>)
  const initial = document.body.dataset.initial || path;
  hydrateRoot(container, <App initialPath={initial} />);
} else {
  createRoot(container).render(<App initialPath={path} />);
}

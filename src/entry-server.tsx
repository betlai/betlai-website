import { renderToString } from "react-dom/server";
import { App } from "./App";
import { ROUTES } from "./routes";

export { ROUTES };
export function render(path: string): string {
  return renderToString(<App initialPath={path} />);
}

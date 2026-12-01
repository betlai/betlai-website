import { Router, Stage } from "./router";
import { Header, LiveRegion, SkipLink } from "./components/Layout";
import { ContactProvider } from "./components/Contact";
import { LeafCursor } from "./components/LeafCursor";

export function App({ initialPath }: { initialPath: string }) {
  return (
    <Router initialPath={initialPath}>
      <ContactProvider>
        <SkipLink />
        <Header />
        <Stage />
        <LiveRegion />
        <LeafCursor />
      </ContactProvider>
    </Router>
  );
}

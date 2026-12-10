import type { Dict } from "@/content/ar";
import type { Locale } from "@/lib/site";
import { Header } from "./header";
import { Footer } from "./footer";
import { WhatsAppFab } from "./whatsapp-fab";

/** Page chrome. `dark` = the page opens on a dark hero, so the header starts light-on-dark. */
export function Shell({ d, path, dark = true, children }: { d: Dict; path: string; dark?: boolean; children: React.ReactNode }) {
  return (
    <>
      <Header l={d.locale as Locale} path={path} dark={dark} />
      <main className="overflow-x-clip">{children}</main>
      <Footer d={d} />
      <WhatsAppFab label={d.common.whatsapp} text={d.common.waHello} />
    </>
  );
}

import { ru as d } from "@/content/ru";
import { pageMeta } from "@/lib/meta";
import { ContactPage } from "@/components/pages/contact-page";

export const metadata = pageMeta(d, "/contact", d.contact.meta);
export default function Page() {
  return <ContactPage d={d} />;
}

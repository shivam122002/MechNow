import { FAQS } from "@/constants/faq";
import { FaqList } from "@/components/public/FaqList";
import { GuidePage } from "@/components/public/GuidePage";
import { pageMeta } from "@/lib/seo";

const label = "Frequently asked questions";
const summary = "Learn how to find a mechanic, review a repair estimate, pay for a completed job and control location sharing on MechNow.";
export function generateMetadata() {
  return pageMeta("/faq", "Booking, payments and tracking FAQs | MechNow", summary);
}
export default function FAQ() {
  return <GuidePage path="/faq" label={label} summary={summary} href="/find-mechanic">
    <FaqList items={FAQS}/>
  </GuidePage>;
}

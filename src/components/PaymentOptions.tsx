import { DEFAULT_SITE_CONFIG as pay } from '../lib/constants';

export function PaymentOptions() {
  return <section className="space-y-3 text-sm text-[#38292E]">
    <p>Pay the exact amount now. Include your order number or booking name if prompted. Already paid? Please wait for verification. Do not pay twice.</p>
    <a className="block rounded-full bg-[#C91852] text-white p-3 text-center font-semibold" href={pay.stripePaymentLinkUrl!} target="_blank" rel="noopener noreferrer">Pay by card with Square</a>
    <p>Venmo · Kathryn Antonelli · @Kathryn-Antonelli-1<br/>Tag the payment as a purchase. If that option is unavailable, use Square.</p>
    <a className="block rounded-full border border-current p-3 text-center font-semibold" href={pay.venmoUrl!} target="_blank" rel="noopener noreferrer">Open Venmo</a>
  </section>;
}

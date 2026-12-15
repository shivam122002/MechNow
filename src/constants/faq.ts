export const FAQS: [string, string][] = [
  ["How does MechNow find a mechanic for me?", "We look for verified, online mechanics near you who have the right skills and support your vehicle type. We start within 5 km and expand to 10 and 20 km if needed, ranking by distance, rating, experience and estimated arrival time."],
  ["Can I see the price before work starts?", "Yes. After the mechanic inspects your vehicle they submit an itemised estimate (labour, parts, additional charges). Paid repair work only starts after you approve it, and revisions need your consent."],
  ["Are the mechanics verified?", "Mechanics upload identity and qualification documents which an administrator reviews. Only approved mechanics can go online and receive bookings."],
  ["How do I pay?", "Online (UPI / card through the configured payment provider) or cash. In this version payments run on a mock provider for testing; no real money moves until a live gateway is configured."],
  ["Is my location shared with everyone?", "No. Mechanics only see an approximate area until they accept your request, and your exact location is shown only to the assigned mechanic. Your phone number is revealed only to the counterpart of an active booking."],
  ["What if the mechanic cancels or no one is available?", "If a mechanic withdraws we automatically search for another one. If nobody accepts within the search window, the request expires and you can try again."],
  ["Does tracking work when my browser is closed?", "On the web, live location is shared only while the page is open and permission is granted. Native Android/iOS apps will support background location in the future."],
];

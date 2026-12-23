export type Guide = {
  slug: string; label: string; category: string; vehicle?: string;
  summary: string; details: string; estimate: string;
};

export const guides: Guide[] = [
  {
    slug: "car-repair", label: "Car repair", category: "General Repair", vehicle: "Car",
    summary: "Find a car mechanic for starting trouble, unusual noises or a fault you cannot identify. Compare local options before requesting an inspection.",
    details: "Include the model year, fuel type and transmission. Note whether the issue appears on a cold start, after a long drive or only when turning.",
    estimate: "Ask which tests are included in the inspection fee and whether the proposed repair needs a workshop visit."
  },
  {
    slug: "bike-repair", label: "Bike repair", category: "General Repair", vehicle: "Bike",
    summary: "Compare bike mechanics for starting, chain or clutch problems. Share your motorcycle model and symptoms to help narrow down the repair.",
    details: "Tell the mechanic if the starter turns, the clutch slips or the chain makes noise. Mention recent servicing and any modifications.",
    estimate: "Check whether the quote covers adjustment, replacement parts or both. Confirm the part matches your bike variant."
  },
  {
    slug: "battery-problems", label: "Battery problems", category: "Battery Problems",
    summary: "Request help with a weak battery or a vehicle that will not start. Ask about testing, charging and replacement options before approving parts.",
    details: "Describe dim lights, a clicking sound or a recent jump start. Include the battery age if known and mention any remaining warranty.",
    estimate: "Ask for the test result before agreeing to replacement. Compare capacity, warranty, installation and any credit for the old battery."
  },
  {
    slug: "puncture-repair", label: "Tyre puncture repair", category: "Tyre Puncture",
    summary: "Look for puncture repair near your parked vehicle. Tell the mechanic which tyre is affected and whether a spare is available.",
    details: "Include the wheel position, tyre size if known, and whether it uses a tube. Describe any visible sidewall damage so the mechanic can assess repair options.",
    estimate: "Confirm whether the price includes wheel removal, a patch or tube, refitting and the visit charge."
  },
  {
    slug: "engine-repair", label: "Engine inspection and repair", category: "Engine Repair",
    summary: "Find engine repair specialists and describe warning lights, changes in performance or recurring faults before arranging diagnostics.",
    details: "Note the dashboard message, when it first appeared and any recent work. Ask if the mechanic has diagnostic equipment for your vehicle model.",
    estimate: "Separate the diagnostic fee from the repair quote. Ask what evidence supports each part replacement and whether further testing costs extra."
  },
  {
    slug: "brake-repair", label: "Brake repair", category: "Brake Repair",
    summary: "Request a brake inspection for unusual noise, vibration or a change in pedal feel. Review parts and labour before approving repairs.",
    details: "Describe what you have already noticed, including warning lights and the affected wheel if known. Ask whether workshop transport is required.",
    estimate: "Check which wheels the estimate covers and whether pads, discs, fluid and labour are listed separately."
  },
  {
    slug: "oil-change", label: "Oil change", category: "Oil Change",
    summary: "Compare oil change services for your vehicle. Check oil specification, quantity, filter costs and labour in the mechanic’s estimate.",
    details: "Share your engine variant, odometer reading and last service date. Include the oil specification from the owner’s manual if available.",
    estimate: "Compare the quoted grade and volume with the manual. Confirm whether a filter, drain washer and used oil collection are included."
  },
  {
    slug: "emergency-roadside-assistance", label: "Emergency roadside assistance", category: "Emergency Assistance",
    summary: "Find available roadside mechanics for a breakdown. Share the vehicle type, symptoms and a clear meeting point to request help.",
    details: "Include the road name, direction of travel, nearest exit or landmark and any access restrictions. MechNow connects you with mechanics and does not dispatch emergency responders.",
    estimate: "Confirm the visit fee and whether towing would be quoted separately. A booking request still needs acceptance by a mechanic."
  },
  {
    slug: "scooter-repair", label: "Scooter repair", category: "General Repair", vehicle: "Scooter",
    summary: "Find help for a scooter that stalls, struggles to start or loses power. Check whether the mechanic works on your model.",
    details: "Share the model, fuel or electric drive type and any warning displayed. Explain whether the issue occurs at startup or during acceleration.",
    estimate: "Ask which checks are included and whether the scooter needs workshop equipment. Confirm parts compatibility before authorising a replacement."
  },
  {
    slug: "towing", label: "Vehicle towing", category: "Towing",
    summary: "Plan a tow for a vehicle that cannot continue its journey. Confirm pickup access, destination and the basis of the quote.",
    details: "Give the vehicle model, whether the wheels roll, parking clearance and the receiving workshop. Ask which recovery method is suitable for the vehicle.",
    estimate: "Check the included distance, extra kilometre rate, loading charges, tolls and waiting fees before confirming."
  },
  {
    slug: "vehicle-maintenance", label: "Vehicle maintenance", category: "Vehicle Maintenance",
    summary: "Prepare for routine maintenance using your service history, current mileage and the maintenance schedule for your vehicle.",
    details: "Share the last service date, work already completed and any recurring issues. Ask which checks are due by time or mileage.",
    estimate: "Separate scheduled work from optional recommendations. Confirm consumables, labour and whether a service record will be provided."
  },
  {
    slug: "electrical-issues", label: "Vehicle electrical issues", category: "Electrical Issues",
    summary: "Request an inspection for intermittent lights, failing accessories or other electrical faults. Describe when the problem occurs.",
    details: "List which accessories fail together, recent wiring changes and any warning messages. Mention if the symptom only occurs after rain or overnight parking.",
    estimate: "Ask what diagnostic time is covered and whether the quote includes wiring repairs or replacement components."
  },
  {
    slug: "ac-repair", label: "Vehicle AC repair", category: "AC Repair",
    summary: "Describe weak cooling, unusual air flow or noise from your vehicle air conditioner and compare repair options.",
    details: "Mention which vents are affected, whether the fan works at all speeds and when the AC was last serviced.",
    estimate: "Ask whether the inspection includes leak testing. Check what the quote covers for refrigerant, filters and any component replacement."
  }
];

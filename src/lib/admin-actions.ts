const decisions = new Map<string, string[]>([
  ["PENDING_VERIFICATION", ["UNDER_REVIEW", "APPROVED", "REJECTED", "DRAFT"]],
  ["UNDER_REVIEW", ["APPROVED", "REJECTED", "DRAFT"]],
  ["APPROVED", ["SUSPENDED"]],
  ["SUSPENDED", ["APPROVED"]],
]);

export function applicationOptions(status: string) {
  return decisions.get(status) ?? [];
}

const complaintSteps = new Map([
  ["OPEN", "UNDER_REVIEW"],
  ["UNDER_REVIEW", "RESOLVED"],
  ["RESOLVED", "CLOSED"],
]);

export function nextComplaintStatus(status: string) {
  return complaintSteps.get(status);
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBillingHistory } from "./billing";

const { findMany, listSessions } = vi.hoisted(() => ({ findMany: vi.fn(), listSessions: vi.fn() }));
vi.mock("./db", () => ({ prisma: { enrollment: { findMany } } }));
vi.mock("./stripe", () => ({ stripe: { checkout: { sessions: { list: listSessions } } } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("STRIPE_SECRET_KEY", "test-provider-key");
  findMany.mockResolvedValue([{ id: "enrollment-1", courseId: "course-1", paidAt: new Date("2026-01-01"), course: { title: "TypeScript" } }]);
});
afterEach(() => vi.unstubAllEnvs());

describe("billing history", () => {
  it("restricts enrollments and actual paid receipts to the authenticated user", async () => {
    listSessions.mockResolvedValue({ data: [
      { id: "paid-own", status: "complete", payment_status: "paid", metadata: { userId: "user-1", courseId: "course-1" }, amount_total: 1250, currency: "usd", created: 1, payment_intent: { latest_charge: { receipt_url: "https://pay.stripe.com/receipts/own" } } },
      { id: "paid-other", status: "complete", payment_status: "paid", metadata: { userId: "other-user" }, amount_total: 9999 },
      { id: "unpaid-own", status: "complete", payment_status: "unpaid", metadata: { userId: "user-1" } },
    ] });
    const history = await getBillingHistory("user-1");
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-1" } }));
    expect(listSessions).toHaveBeenCalledWith({ limit: 100, status: "complete", expand: ["data.payment_intent.latest_charge"] }, { timeout: 10_000, maxNetworkRetries: 0 });
    expect(history.payments).toEqual([{ id: "paid-own", courseTitle: "TypeScript", amount: 1250, currency: "usd", created: 1, receiptUrl: "https://pay.stripe.com/receipts/own" }]);
    expect(history.receiptsAvailable).toBe(true);
  });

  it("keeps enrollment history and reports unavailable receipts when Stripe fails", async () => {
    listSessions.mockRejectedValue(new Error("Provider unavailable"));
    const history = await getBillingHistory("user-1");
    expect(history.enrollments).toHaveLength(1);
    expect(history.payments).toEqual([]);
    expect(history.receiptsAvailable).toBe(false);
  });

  it("does not contact Stripe when it is not configured or invent historical amounts", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    const history = await getBillingHistory("user-1");
    expect(listSessions).not.toHaveBeenCalled();
    expect(history.enrollments[0]).not.toHaveProperty("amount");
    expect(history.receiptsAvailable).toBe(false);
  });
});

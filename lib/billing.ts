import { prisma } from "./db";

type Payment = {
  id: string;
  courseTitle: string;
  amount: number | null;
  currency: string | null;
  created: number;
  receiptUrl: string | null;
};

export async function getBillingHistory(userId: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId }, include: { course: { select: { title: true } } }, orderBy: { paidAt: "desc" },
  });
  let payments: Payment[] = [];
  let receiptsAvailable = false;
  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const { stripe } = await import("./stripe");
      const sessions = await stripe.checkout.sessions.list({
        limit: 100, status: "complete", expand: ["data.payment_intent.latest_charge"],
      }, { timeout: 10_000, maxNetworkRetries: 0 });
      payments = sessions.data.filter((session) => session.metadata?.userId === userId && session.payment_status === "paid")
        .map((session) => {
          const intent = typeof session.payment_intent === "object" ? session.payment_intent : null;
          const charge = typeof intent?.latest_charge === "object" ? intent.latest_charge : null;
          return { id: session.id, amount: session.amount_total, currency: session.currency, created: session.created,
            courseTitle: enrollments.find((enrollment) => enrollment.courseId === session.metadata?.courseId)?.course.title || "Course payment",
            receiptUrl: charge?.receipt_url || null };
        });
      receiptsAvailable = true;
    } catch {
      // Enrollment history remains available during a payment-provider outage.
    }
  }
  return { enrollments, payments, receiptsAvailable };
}

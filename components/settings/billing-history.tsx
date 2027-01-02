import Link from "next/link";
import { getBillingHistory } from "@/lib/billing";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export async function BillingHistory({ userId }: { userId: string }) {
  const { enrollments, payments, receiptsAvailable } = await getBillingHistory(userId);
  return <Card>
    <CardHeader><CardTitle>Billing history</CardTitle><CardDescription>Your enrollments and recent payment receipts.</CardDescription></CardHeader>
    <CardContent className="space-y-6">
      <section aria-labelledby="enrollment-history">
        <h3 id="enrollment-history" className="font-medium mb-3">Enrollments</h3>
        {enrollments.length ? <ul className="divide-y divide-border">
          {enrollments.map((enrollment) => <li key={enrollment.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <Link className="text-primary hover:underline" href={`/course/${enrollment.courseId}`}>{enrollment.course.title}</Link>
            <span className="text-muted-foreground">Enrolled {enrollment.paidAt.toLocaleDateString("en-US", { timeZone: "UTC" })}</span>
          </li>)}
        </ul> : <p className="text-sm text-muted-foreground">You have no enrollments yet.</p>}
      </section>
      <section aria-labelledby="payment-receipts">
        <h3 id="payment-receipts" className="font-medium mb-2">Recent Stripe payments</h3>
        <p className="text-sm text-muted-foreground mb-3">Receipts from the latest 100 completed checkouts. Enrollment dates do not establish a payment amount.</p>
        {!receiptsAvailable ? <p role="status" className="text-sm text-muted-foreground">Payment receipts are temporarily unavailable. Your enrollment history is shown above.</p>
          : payments.length ? <ul className="divide-y divide-border">
            {payments.map((payment) => <li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div><p>{payment.courseTitle}</p><p className="text-muted-foreground">{new Date(payment.created * 1000).toLocaleDateString("en-US", { timeZone: "UTC" })}</p></div>
              <span className="tabular-nums">{payment.amount !== null && payment.currency ? new Intl.NumberFormat("en-US", { style: "currency", currency: payment.currency.toUpperCase() }).format(payment.amount / 100) : "Amount unavailable"}</span>
              {payment.receiptUrl ? <a className="text-primary hover:underline" href={payment.receiptUrl} target="_blank" rel="noopener noreferrer">View receipt</a> : <span className="text-muted-foreground">Receipt unavailable</span>}
            </li>)}
          </ul> : <p className="text-sm text-muted-foreground">No recent payment receipts are available for your account.</p>}
      </section>
    </CardContent>
  </Card>;
}

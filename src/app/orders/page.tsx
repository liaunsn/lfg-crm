import { createManualOrder, updateOrderStatus } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDate, formatVnd } from "@/lib/format";

const statuses = [
  ORDER_STATUS.pending,
  ORDER_STATUS.paid,
  ORDER_STATUS.needReview,
  ORDER_STATUS.canceled
];

export default async function OrdersPage() {
  await requireAdmin();
  const [orders, clients, products] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        client: true,
        plan: true,
        payments: {
          orderBy: { createdAt: "desc" }
        }
      }
    }),
    prisma.client.findMany({
      orderBy: { name: "asc" }
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      include: {
        plans: {
          where: { isActive: true },
          orderBy: { code: "asc" }
        }
      }
    })
  ]);

  const plans = products.flatMap((product) =>
    product.plans.map((plan) => ({
      ...plan,
      product
    }))
  );

  return (
    <>
      <section className="page-title">
        <div>
          <h1>Orders</h1>
          <p>Track payment intent, review mismatches, and test order states before PayOS.</p>
        </div>
      </section>

      <form className="panel form-panel" action={createManualOrder}>
        <h2>Create Test Order</h2>
        <div className="form-grid wide">
          <label>
            MT5 Account ID
            <input name="accountId" required />
          </label>
          <label>
            Client
            <select name="clientId">
              <option value="">No client yet</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Product & Plan
            <select name="planId" required>
              <option value="">Select plan</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.product.code} - {plan.code} - {formatVnd(plan.priceVnd)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit">Create order</button>
      </form>

      <section className="panel">
        <h2>Order List</h2>
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Client</th>
              <th>Product</th>
              <th>Plan</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Payments</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{order.orderCode}</strong>
                  <span className="muted">{formatDate(order.createdAt)}</span>
                  <span className="muted">{order.paymentNote}</span>
                </td>
                <td>{order.client?.name ?? "No client"}</td>
                <td>{order.productCode}</td>
                <td>{order.plan.name}</td>
                <td>{formatVnd(order.amountVnd)}</td>
                <td>
                  <form className="row-actions compact" action={updateOrderStatus}>
                    <input name="id" type="hidden" value={order.id} />
                    <select name="status" defaultValue={order.status}>
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <button type="submit">Save</button>
                  </form>
                </td>
                <td>
                  <span className={order.status === "PAID" ? "badge" : "badge danger"}>
                    {order.status}
                  </span>
                  <span className="muted">{order.payments.length} payment logs</span>
                </td>
              </tr>
            ))}
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7}>No orders yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </>
  );
}

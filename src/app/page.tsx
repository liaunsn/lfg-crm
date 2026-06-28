import { prisma } from "@/lib/db";
import { LICENSE_STATUS, ORDER_STATUS } from "@/lib/constants";
import { requireAdmin } from "@/lib/auth";

export default async function DashboardPage() {
  await requireAdmin();

  const [products, clients, agents, licenses, pendingOrders, recentLicenses] =
    await Promise.all([
      prisma.product.count(),
      prisma.client.count(),
      prisma.agent.count(),
      prisma.license.count(),
      prisma.order.count({ where: { status: ORDER_STATUS.pending } }),
      prisma.license.findMany({
        orderBy: { updatedAt: "desc" },
        take: 8,
        include: {
          client: true,
          product: true
        }
      })
    ]);

  const expiringSoon = await prisma.license.count({
    where: {
      status: LICENSE_STATUS.active,
      expiryDate: {
        lte: addDays(new Date(), 3)
      }
    }
  });

  return (
    <>
      <section className="page-title">
        <div>
          <h1>Dashboard</h1>
          <p>MVP foundation for MT5 license CRM, agents, products, and payments.</p>
        </div>
      </section>

      <section className="stats">
        <div className="stat">
          <span>Products</span>
          <strong>{products}</strong>
        </div>
        <div className="stat">
          <span>Clients</span>
          <strong>{clients}</strong>
        </div>
        <div className="stat">
          <span>Agents</span>
          <strong>{agents}</strong>
        </div>
        <div className="stat">
          <span>Licenses</span>
          <strong>{licenses}</strong>
        </div>
      </section>

      <section className="grid">
        <div className="panel">
          <h2>Recent Licenses</h2>
          <table>
            <thead>
              <tr>
                <th>MT5 ID</th>
                <th>Product</th>
                <th>Client</th>
                <th>Status</th>
                <th>Expiry</th>
              </tr>
            </thead>
            <tbody>
              {recentLicenses.map((license) => (
                <tr key={license.id}>
                  <td>{license.accountId}</td>
                  <td>{license.product.name}</td>
                  <td>{license.client.name}</td>
                  <td>
                    <span className={license.status === "ACTIVE" ? "badge" : "badge danger"}>
                      {license.status}
                    </span>
                  </td>
                  <td>{license.expiryDate.toLocaleDateString("vi-VN")}</td>
                </tr>
              ))}
              {recentLicenses.length === 0 ? (
                <tr>
                  <td colSpan={5}>No license data yet. Run seed and migrate/import data.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <h2>Operations</h2>
          <div className="list">
            <div className="list-item">
              <strong>{pendingOrders} pending orders</strong>
              <span>PayOS webhook will mark exact payments as paid and renew licenses.</span>
            </div>
            <div className="list-item">
              <strong>{expiringSoon} licenses expiring soon</strong>
              <span>Use this as the source for Telegram renewal reminders.</span>
            </div>
            <div className="list-item">
              <strong>License check URL</strong>
              <span>/api/license/NIGHTFURY?id=MT5_ID&amp;hwid=HWID&amp;v=VERSION</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

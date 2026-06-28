import {
  manualCreateOrRenewLicense,
  resetLicenseHwid,
  updateLicenseStatus
} from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { LICENSE_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

const statuses = [
  LICENSE_STATUS.active,
  LICENSE_STATUS.trial,
  LICENSE_STATUS.expired,
  LICENSE_STATUS.blocked
];

export default async function LicensesPage() {
  await requireAdmin();
  const [licenses, clients, products] = await Promise.all([
    prisma.license.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        client: {
          include: {
            agent: {
              include: { user: true }
            }
          }
        },
        product: true,
        histories: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    }),
    prisma.client.findMany({
      orderBy: { name: "asc" },
      include: {
        agent: {
          include: { user: true }
        }
      }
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

  const activePlans = products.flatMap((product) =>
    product.plans.map((plan) => ({
      ...plan,
      product
    }))
  );

  return (
    <>
      <section className="page-title">
        <div>
          <h1>Licenses</h1>
          <p>Manually create, renew, block, and reset MT5 HWID bindings.</p>
        </div>
      </section>

      <form className="panel form-panel hero-form" action={manualCreateOrRenewLicense}>
        <h2>Create or Renew License</h2>
        <div className="form-grid wide">
          <label>
            MT5 Account ID
            <input name="accountId" placeholder="12345678" required />
          </label>
          <label>
            Client
            <select name="clientId" required>
              <option value="">Select client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name} {client.agent ? `- ${client.agent.code}` : "- SYSTEM"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Product & Plan
            <select name="planId" required>
              <option value="">Select plan</option>
              {activePlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.product.code} - {plan.code} - {plan.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            HWID
            <input name="hwid" placeholder="Leave empty to auto-bind on first run" />
          </label>
          <label className="full-span">
            Note
            <input name="note" placeholder="Manual activation, renewal reason, payment reference..." />
          </label>
        </div>
        <button type="submit">Create / renew license</button>
      </form>

      <section className="panel">
        <h2>License List</h2>
        <table>
          <thead>
            <tr>
              <th>MT5</th>
              <th>Product</th>
              <th>Client</th>
              <th>HWID</th>
              <th>Expiry</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {licenses.map((license) => (
              <tr key={license.id}>
                <td>
                  <strong>{license.accountId}</strong>
                  <span className="muted">Updated {formatDate(license.updatedAt)}</span>
                </td>
                <td>{license.product.name}</td>
                <td>
                  {license.client.name}
                  <span className="muted">
                    {license.client.agent
                      ? `${license.client.agent.code} - ${license.client.agent.user.name}`
                      : "SYSTEM"}
                  </span>
                </td>
                <td>
                  <code>{license.hwid ?? "AUTO-BIND"}</code>
                </td>
                <td>{formatDate(license.expiryDate)}</td>
                <td>
                  <span className={license.status === "ACTIVE" ? "badge" : "badge danger"}>
                    {license.status}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <form action={updateLicenseStatus}>
                      <input name="id" type="hidden" value={license.id} />
                      <select name="status" defaultValue={license.status}>
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <button type="submit">Save</button>
                    </form>
                    <form action={resetLicenseHwid}>
                      <input name="id" type="hidden" value={license.id} />
                      <button className="secondary-button" type="submit">
                        Reset HWID
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {licenses.length === 0 ? (
              <tr>
                <td colSpan={7}>No licenses yet. Create a client first, then create a license.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </>
  );
}

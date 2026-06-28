import { createAgent, updateAgent } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPercent } from "@/lib/format";

const modes = ["REFERRAL", "RESELLER", "BOTH"];
const statuses = ["ACTIVE", "INACTIVE"];

export default async function AgentsPage() {
  await requireAdmin();
  const agents = await prisma.agent.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: true,
      clients: true,
      commissionLedger: true
    }
  });

  return (
    <>
      <section className="page-title">
        <div>
          <h1>Agents</h1>
          <p>Manage reseller/referral agents and commission settings.</p>
        </div>
      </section>

      <form className="panel form-panel" action={createAgent}>
        <h2>Create Agent</h2>
        <div className="form-grid wide">
          <label>
            Name
            <input name="name" placeholder="Agent name" required />
          </label>
          <label>
            Code
            <input name="code" placeholder="SALE_A" required />
          </label>
          <label>
            Email
            <input name="email" type="email" />
          </label>
          <label>
            Telegram ID
            <input name="telegramId" />
          </label>
          <label>
            Mode
            <select name="mode" defaultValue="REFERRAL">
              {modes.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </label>
          <label>
            Discount %
            <input name="discountPercent" type="number" min="0" max="100" step="0.01" defaultValue="0" />
          </label>
          <label>
            Commission %
            <input
              name="commissionPercent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              defaultValue="0"
            />
          </label>
        </div>
        <button type="submit">Create agent</button>
      </form>

      <section className="panel stack-panel">
        <h2>Agent List</h2>
        <div className="stack">
          {agents.map((agent) => {
            const balance = agent.commissionLedger.reduce((total, entry) => {
              if (entry.type === "DEBIT") {
                return total - entry.amountVnd;
              }

              return total + entry.amountVnd;
            }, 0);

            return (
              <form className="record inline-form" action={updateAgent} key={agent.id}>
                <input name="id" type="hidden" value={agent.id} />
                <input name="userId" type="hidden" value={agent.userId} />
                <label>
                  Name
                  <input name="name" defaultValue={agent.user.name} required />
                </label>
                <label>
                  Code
                  <input value={agent.code} readOnly />
                </label>
                <label>
                  Email
                  <input name="email" type="email" defaultValue={agent.user.email ?? ""} />
                </label>
                <label>
                  Telegram ID
                  <input name="telegramId" defaultValue={agent.user.telegramId ?? ""} />
                </label>
                <label>
                  Mode
                  <select name="mode" defaultValue={agent.mode}>
                    {modes.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Discount %
                  <input
                    name="discountPercent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    defaultValue={String(agent.discountPercent)}
                  />
                </label>
                <label>
                  Commission %
                  <input
                    name="commissionPercent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    defaultValue={String(agent.commissionPercent)}
                  />
                </label>
                <label>
                  Status
                  <select name="status" defaultValue={agent.status}>
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="metric-mini">
                  <span>{agent.clients.length} clients</span>
                  <strong>{balance.toLocaleString("vi-VN")} VND</strong>
                  <span>
                    {formatPercent(agent.discountPercent)} / {formatPercent(agent.commissionPercent)}
                  </span>
                </div>
                <button type="submit">Save</button>
              </form>
            );
          })}
          {agents.length === 0 ? <p className="empty">No agents yet.</p> : null}
        </div>
      </section>
    </>
  );
}

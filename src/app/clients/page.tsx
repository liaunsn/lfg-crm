import { createClient, updateClient } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function ClientsPage() {
  await requireAdmin();
  const [clients, agents] = await Promise.all([
    prisma.client.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        agent: {
          include: { user: true }
        },
        licenses: true
      }
    }),
    prisma.agent.findMany({
      where: { status: "ACTIVE" },
      orderBy: { code: "asc" },
      include: { user: true }
    })
  ]);

  return (
    <>
      <section className="page-title">
        <div>
          <h1>Clients</h1>
          <p>Manage customer identity and optional agent ownership.</p>
        </div>
      </section>

      <form className="panel form-panel" action={createClient}>
        <h2>Create Client</h2>
        <div className="form-grid wide">
          <label>
            Name
            <input name="name" placeholder="Customer name" required />
          </label>
          <label>
            Telegram ID
            <input name="telegramId" />
          </label>
          <label>
            Agent
            <select name="agentId" defaultValue="">
              <option value="">Direct sale</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.code} - {agent.user.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit">Create client</button>
      </form>

      <section className="panel stack-panel">
        <h2>Client List</h2>
        <div className="stack">
          {clients.map((client) => (
            <form className="record inline-form" action={updateClient} key={client.id}>
              <input name="id" type="hidden" value={client.id} />
              <label>
                Name
                <input name="name" defaultValue={client.name} required />
              </label>
              <label>
                Telegram ID
                <input name="telegramId" defaultValue={client.telegramId ?? ""} />
              </label>
              <label>
                Agent
                <select name="agentId" defaultValue={client.agentId ?? ""}>
                  <option value="">Direct sale</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.code} - {agent.user.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="metric-mini">
                <span>{client.licenses.length} licenses</span>
                <strong>{client.agent?.code ?? "SYSTEM"}</strong>
                <span>{client.agent?.user.name ?? "Direct sale"}</span>
              </div>
              <button type="submit">Save</button>
            </form>
          ))}
          {clients.length === 0 ? <p className="empty">No clients yet.</p> : null}
        </div>
      </section>
    </>
  );
}

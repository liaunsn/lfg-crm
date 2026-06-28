import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatVnd } from "@/lib/format";
import {
  createPricePlan,
  createProduct,
  updatePricePlan,
  updateProduct
} from "@/app/actions";

export default async function ProductsPage() {
  await requireAdmin();
  const products = await prisma.product.findMany({
    orderBy: { code: "asc" },
    include: {
      plans: {
        orderBy: { code: "asc" }
      }
    }
  });

  return (
    <>
      <section className="page-title">
        <div>
          <h1>Products</h1>
          <p>Manage bot product codes, latest versions, and sellable plans.</p>
        </div>
      </section>

      <section className="grid">
        <form className="panel form-panel" action={createProduct}>
          <h2>Create Product</h2>
          <div className="form-grid">
            <label>
              Code
              <input name="code" placeholder="NIGHTFURY" required />
            </label>
            <label>
              Name
              <input name="name" placeholder="NightFuryxAI" required />
            </label>
            <label>
              Latest version
              <input name="latestVersion" placeholder="1.0" />
            </label>
            <label className="check-row">
              <input name="isActive" type="checkbox" defaultChecked />
              Active
            </label>
          </div>
          <button type="submit">Create product</button>
        </form>

        <form className="panel form-panel" action={createPricePlan}>
          <h2>Create Price Plan</h2>
          <div className="form-grid">
            <label>
              Product
              <select name="productId" required>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.code}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Code
              <input name="code" placeholder="1M" required />
            </label>
            <label>
              Name
              <input name="name" placeholder="1 month" required />
            </label>
            <label>
              Duration days
              <input name="durationDays" type="number" min="0" defaultValue="30" />
            </label>
            <label>
              Price VND
              <input name="priceVnd" type="number" min="0" defaultValue="0" />
            </label>
            <label className="check-row">
              <input name="isTrial" type="checkbox" />
              Trial
            </label>
            <label className="check-row">
              <input name="isLifetime" type="checkbox" />
              Lifetime
            </label>
            <label className="check-row">
              <input name="isActive" type="checkbox" defaultChecked />
              Active
            </label>
          </div>
          <button type="submit">Create plan</button>
        </form>
      </section>

      <section className="panel stack-panel">
        <h2>Product Catalog</h2>
        <div className="stack">
          {products.map((product) => (
            <div className="record" key={product.id}>
              <form className="inline-form" action={updateProduct}>
                <input name="id" type="hidden" value={product.id} />
                <label>
                  Code
                  <input value={product.code} readOnly />
                </label>
                <label>
                  Name
                  <input name="name" defaultValue={product.name} required />
                </label>
                <label>
                  Latest version
                  <input name="latestVersion" defaultValue={product.latestVersion ?? ""} />
                </label>
                <label className="check-row">
                  <input name="isActive" type="checkbox" defaultChecked={product.isActive} />
                  Active
                </label>
                <button type="submit">Save</button>
              </form>

              <div className="plan-list">
                {product.plans.map((plan) => (
                  <form className="plan-row" action={updatePricePlan} key={plan.id}>
                    <input name="id" type="hidden" value={plan.id} />
                    <div>
                      <strong>{plan.code}</strong>
                      <span className="muted">{formatVnd(plan.priceVnd)}</span>
                    </div>
                    <label>
                      Name
                      <input name="name" defaultValue={plan.name} required />
                    </label>
                    <label>
                      Days
                      <input
                        name="durationDays"
                        type="number"
                        min="0"
                        defaultValue={plan.durationDays ?? 0}
                      />
                    </label>
                    <label>
                      Price
                      <input name="priceVnd" type="number" min="0" defaultValue={plan.priceVnd} />
                    </label>
                    <label className="check-row">
                      <input name="isTrial" type="checkbox" defaultChecked={plan.isTrial} />
                      Trial
                    </label>
                    <label className="check-row">
                      <input name="isLifetime" type="checkbox" defaultChecked={plan.isLifetime} />
                      Lifetime
                    </label>
                    <label className="check-row">
                      <input name="isActive" type="checkbox" defaultChecked={plan.isActive} />
                      Active
                    </label>
                    <button type="submit">Save plan</button>
                  </form>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

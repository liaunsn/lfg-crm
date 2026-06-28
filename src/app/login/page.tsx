import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [session, params] = await Promise.all([getCurrentAdmin(), searchParams]);

  if (session) {
    redirect("/");
  }

  return (
    <section className="auth-wrap">
      <form className="auth-box" action="/api/auth/login" method="post">
        <h1>LFG CRM</h1>
        <p>Admin sign in</p>
        {params.error ? <div className="alert">Email or password is not correct.</div> : null}
        <label>
          Email
          <input name="email" type="email" defaultValue="admin@lfg.local" required />
        </label>
        <label>
          Password
          <input name="password" type="password" defaultValue="admin123" required />
        </label>
        <button type="submit">Sign in</button>
      </form>
    </section>
  );
}

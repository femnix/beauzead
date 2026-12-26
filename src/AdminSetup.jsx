import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CheckCircle2, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { supabase } from "./supabase";

export default function AdminSetup() {
  const navigate = useNavigate();
  const [status, setStatus] = useState({ loading: true, initialized: false, setupSecretConfigured: false });
  const [form, setForm] = useState({ fullName: "", userId: "", password: "", confirmPassword: "", setupKey: "" });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  const checkStatus = async () => {
    const { data, error } = await supabase.functions.invoke("admin-auth", { body: { action: "bootstrap-status" } });
    if (error) throw error;
    setStatus({ loading: false, ...data });
  };

  useEffect(() => {
    checkStatus().catch(() => setStatus({ loading: false, initialized: false, setupSecretConfigured: false, unavailable: true }));
  }, []);

  const update = (event) => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setFeedback("");
    if (form.password !== form.confirmPassword) {
      setFeedback("The passwords do not match.");
      return;
    }
    if (form.password.length < 14) {
      setFeedback("Use a password with at least 14 characters.");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-auth", {
        body: {
          action: "bootstrap",
          fullName: form.fullName,
          userId: form.userId,
          password: form.password,
          setupKey: form.setupKey,
        },
      });
      if (error) {
        let message = error.message || "Administrator setup failed.";
        try {
          const payload = await error.context?.json?.();
          if (payload?.error) message = payload.error;
        } catch {}
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || "Administrator setup failed.");
      setFeedback("Administrator account created. You can now sign in.");
      setStatus(current => ({ ...current, initialized: true }));
      setForm({ fullName: "", userId: "", password: "", confirmPassword: "", setupKey: "" });
    } catch (error) {
      setFeedback(error.message || "Administrator setup could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="ad-setup-page">
      <section className="ad-setup-card">
        <Link className="ad-setup-back" to="/admin/sign-in"><ArrowLeft size={15}/> Back to admin sign in</Link>
        <div className="ad-setup-brand"><img src="/beauzead-wordmark.png" alt="BEAUZEAD"/><span>ADMINISTRATOR INITIALISATION</span></div>
        <div className="ad-setup-icon"><ShieldCheck size={25}/></div>
        <span className="ad-eyebrow">SECURE ACCOUNT SETUP</span>
        <h1>Create the first administrator</h1>
        <p className="ad-setup-intro">This one-time process creates the initial BEAUZEAD super administrator. Registration is closed after the first account is created.</p>

        {status.loading ? (
          <div className="ad-setup-state"><LoaderCircle className="ad-auth-spinner" size={20}/> Checking setup status…</div>
        ) : status.initialized ? (
          <div className="ad-setup-complete"><CheckCircle2 size={23}/><div><b>Initial administrator already exists</b><span>For security, a second initial administrator cannot be created here.</span></div><button className="ad-button primary" onClick={() => navigate("/admin/sign-in")}>Go to sign in <ArrowUpRight size={15}/></button></div>
        ) : status.unavailable || !status.setupSecretConfigured ? (
          <div className="ad-setup-warning"><KeyRound size={20}/><div><b>Setup secret is not configured</b><span>In Supabase Dashboard → Edge Functions → Secrets, add <code>BEAUZEAD_ADMIN_BOOTSTRAP_KEY</code> with a long, random secret. Then reload this page.</span><a href="https://supabase.com/dashboard/project/defimtsjzrkatgcojvsz/functions/secrets" target="_blank" rel="noreferrer">Open Supabase function secrets <ArrowUpRight size={13}/></a></div></div>
        ) : (
          <form className="ad-setup-form" onSubmit={submit}>
            <label>Full name<input name="fullName" value={form.fullName} onChange={update} required minLength={2} maxLength={100} placeholder="Administrator name"/></label>
            <label>User ID<input name="userId" value={form.userId} onChange={update} required minLength={3} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,39}" autoCapitalize="characters" placeholder="Choose your administrator User ID"/></label>
            <label>Password<input type="password" name="password" value={form.password} onChange={update} required minLength={14} maxLength={128} autoComplete="new-password" placeholder="At least 14 characters"/></label>
            <label>Confirm password<input type="password" name="confirmPassword" value={form.confirmPassword} onChange={update} required minLength={14} maxLength={128} autoComplete="new-password" placeholder="Re-enter your password"/></label>
            <label>One-time setup secret<input type="password" name="setupKey" value={form.setupKey} onChange={update} required autoComplete="off" placeholder="Paste the secret saved in Supabase"/></label>
            <p className="ad-setup-security">Your password is sent over HTTPS and stored only by Supabase Auth as a salted password hash. It is not saved in this website.</p>
            <button className="ad-button primary ad-setup-submit" type="submit" disabled={busy}>{busy ? <><LoaderCircle className="ad-auth-spinner" size={16}/> Creating administrator…</> : <>Create super administrator <ArrowUpRight size={15}/></>}</button>
          </form>
        )}
        {feedback && <p className="ad-setup-feedback" role="status">{feedback}</p>}
      </section>
    </main>
  );
}

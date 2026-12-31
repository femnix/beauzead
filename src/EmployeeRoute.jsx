import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { supabase } from "./supabase";

export default function EmployeeRoute({ children }) {
  const [state, setState] = useState({ loading: true, profile: null, redirect: false, error: "" });
  useEffect(() => {
    let current = true;
    const verify = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { if (current) setState({ loading: false, profile: null, redirect: true, error: "" }); return; }
      const { data: profile, error } = await supabase.from("user_profiles").select("id,full_name,role_code,is_active,employee_id,must_change_password").eq("id", session.user.id).maybeSingle();
      if (!current) return;
      if (error || !profile || !profile.is_active || profile.role_code !== "employee") {
        await supabase.auth.signOut();
        setState({ loading: false, profile: null, redirect: true, error: "This account does not have employee portal access." });
        return;
      }
      if (profile.must_change_password) { setState({ loading: false, profile: null, redirect: true, error: "Set your new password before accessing the employee workspace." }); return; }
      if (!profile.employee_id) { setState({ loading: false, profile: null, redirect: false, error: "Your login is not linked to an employee record. Contact Human Resources." }); return; }
      setState({ loading: false, profile, redirect: false, error: "" });
    };
    verify().catch(() => { if (current) setState({ loading: false, profile: null, redirect: false, error: "Could not verify your employee access. Please try again." }); });
    return () => { current = false; };
  }, []);
  if (state.loading) return <div className="employee-auth-loading"><LoaderCircle className="employee-spin" size={25}/>Verifying employee access…</div>;
  if (state.redirect) return <Navigate to="/sign-in" replace state={{ message: state.error }} />;
  if (!state.profile) return <main className="employee-auth-error"><h1>Employee access unavailable</h1><p>{state.error}</p><button onClick={() => supabase.auth.signOut().then(() => window.location.assign("/sign-in"))}>Return to sign in</button></main>;
  return typeof children === "function" ? children(state.profile) : children;
}

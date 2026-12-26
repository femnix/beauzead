import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import { supabase } from "./supabase";

const ADMIN_ROLES = ["super_admin", "company_admin", "hr_manager", "recruiter", "finance_manager"];

export default function AdminRoute({ children }) {
  const [state, setState] = useState({ loading: true, profile: null, error: "" });

  useEffect(() => {
    let mounted = true;

    const verifyAccess = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        if (mounted) setState({ loading: false, profile: null, error: "" });
        return;
      }

      const { data: profile, error } = await supabase
        .from("user_profiles")
        .select("id,user_id,full_name,role_code,is_active,company_id,branch_id,department_id")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!mounted) return;
      if (error || !profile || !profile.is_active || !ADMIN_ROLES.includes(profile.role_code)) {
        await supabase.auth.signOut();
        setState({ loading: false, profile: null, error: "This account does not have administrator access." });
        return;
      }
      setState({ loading: false, profile, error: "" });
    };

    verifyAccess().catch(() => {
      if (mounted) setState({ loading: false, profile: null, error: "Could not verify your access. Please sign in again." });
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        if (mounted) setState({ loading: false, profile: null, error: "" });
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (state.loading) {
    return <div className="ad-auth-state"><LoaderCircle className="ad-auth-spinner" size={24}/><span>Verifying administrator access…</span></div>;
  }
  if (!state.profile) {
    return <Navigate to="/admin/sign-in" replace state={{ message: state.error }} />;
  }
  return typeof children === "function" ? children(state.profile) : children;
}

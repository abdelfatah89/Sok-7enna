import { Account, Password } from "./Account";
import { ico } from "./icons";
import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { client } from "./hostedLedger";

const pendingInvite = "sok:invite-user";

export function InviteSetup() {
  const [session, setSession] = useState<Session | null>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fragment = new URLSearchParams(location.hash.slice(1));
    const access_token = fragment.get("access_token");
    const refresh_token = fragment.get("refresh_token");
    if (location.hash)
      history.replaceState(null, "", location.pathname + location.search);

    async function openInvite() {
      if (fragment.get("type") === "invite" && access_token && refresh_token) {
        sessionStorage.removeItem(pendingInvite);
        const { data, error } = await client!.auth.setSession({
          access_token,
          refresh_token,
        });
        if (error || !data.session) throw Error();
        sessionStorage.setItem(pendingInvite, data.session.user.id);
        setSession(data.session);
        return;
      }
      if (fragment.size) sessionStorage.removeItem(pendingInvite);
      const invitedUser = sessionStorage.getItem(pendingInvite);
      const { data } = await client!.auth.getSession();
      if (!invitedUser || data.session?.user.id !== invitedUser) throw Error();
      setSession(data.session);
    }

    void openInvite().catch(() => {
      setSession(null);
      setError("تعذّر فتح الدعوة. تحقّق من صلاحية الرابط.");
    });
  }, []);

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !session) return;
    const password = String(new FormData(event.currentTarget).get("password"));
    setSaving(true);
    setError("");
    try {
      const { data } = await client!.auth.getSession();
      if (data.session?.user.id !== session.user.id) throw Error();
      const { error } = await client!.auth.updateUser({ password });
      if (error) throw error;
      sessionStorage.removeItem(pendingInvite);
      location.replace(location.pathname);
    } catch {
      setError(
        "تعذّر حفظ كلمة المرور. جرّب كلمة أطول تتضمّن حروفًا وأرقامًا ورموزًا.",
      );
      setSaving(false);
    }
  }

  return (
    <Account
      title="إعداد حساب سوق"
      subtitle={
        session ? "اختر كلمة مرور لتتمكن من تسجيل الدخول إلى المحل." : undefined
      }
    >
      <form className="account-form" onSubmit={savePassword}>
        {session === undefined && <p role="status">جارٍ التحقق من الدعوة…</p>}
        {session && (
          <>
            <Password create />
            <button className="btn pri" disabled={saving}>
              {saving ? "جارٍ الحفظ…" : "حفظ كلمة المرور"}
              {ico("left")}
            </button>
          </>
        )}
        {error && (
          <p className="notice neg" role="alert">
            {ico("alert")}
            {error}
          </p>
        )}
        {session === null && (
          <a className="btn pri" href={location.pathname}>
            العودة إلى تسجيل الدخول{ico("left")}
          </a>
        )}
      </form>
    </Account>
  );
}

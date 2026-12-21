import { SaveFeedback } from "./Forms";
import { Account, Loading, Password } from "./Account";
import { ico } from "./icons";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { activateLedger, client, isPosting, readLedger } from "./hostedLedger";
import { ShopAccess, ShopOnboarding } from "./ShopOnboarding";

type Shop = { id: string; name: string };

function ShopLedger({
  shop,
  user,
  children,
}: {
  shop: Shop;
  user: string;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [recover, setRecover] = useState<() => void>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    let deactivate: (() => void) | undefined;
    readLedger(shop.id, abort.signal)
      .then((data) => {
        if (abort.signal.aborted) return;
        deactivate = activateLedger(
          {
            shopId: shop.id,
            userId: user,
            report: (text, retry) => {
              setMessage(text);
              setRecover(() => retry);
            },
          },
          data,
        );
        setReady(true);
      })
      .catch(() => {
        if (!abort.signal.aborted) setMessage("تعذّر تحميل سجلات المحل.");
      });
    return () => {
      abort.abort();
      deactivate?.();
    };
  }, [shop.id, user, attempt]);

  const feedback = message && (
    <div className="notice warn save-feedback" role="alert">
      {ico("alert")}
      <span>{message}</span>
      {recover && (
        <button type="button" className="btn ghost sm" onClick={recover}>
          تأكيد العملية
        </button>
      )}
    </div>
  );
  if (!ready)
    return message ? (
      <div className="load-error shell">
        {feedback}
        <button
          className="btn pri"
          onClick={() => {
            setMessage("");
            retry(attempt + 1);
          }}
        >
          إعادة المحاولة
        </button>
      </div>
    ) : (
      <Loading>جارٍ تحميل السجل…</Loading>
    );
  return (
    <SaveFeedback.Provider value={feedback}>
      <div className="shell save-banner">{feedback}</div>
      {children}
    </SaveFeedback.Provider>
  );
}

function Shops({ user, children }: { user: string; children: ReactNode }) {
  const [shops, setShops] = useState<Shop[]>();
  const [selection, setSelection] = useState("");
  const [ownerShop, setOwnerShop] = useState("");
  const [accessOpen, setAccessOpen] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    void client!
      .from("shops")
      .select("id,name")
      .order("name")
      .abortSignal(abort.signal)
      .then(({ data, error }) => {
        if (abort.signal.aborted) return;
        if (error) setError("تعذّر تحميل المحلات.");
        else setShops(data);
      });
    return () => abort.abort();
  }, [attempt, user]);

  const shop = shops?.find(({ id }) => id === selection) ?? shops?.[0];
  const shopId = shop?.id;
  useEffect(() => {
    setAccessOpen(false);
    if (!shopId) return;
    const abort = new AbortController();
    void client!
      .from("shop_members")
      .select("is_owner")
      .eq("shop_id", shopId)
      .eq("user_id", user)
      .abortSignal(abort.signal)
      .maybeSingle()
      .then(({ data }) => {
        if (!abort.signal.aborted) setOwnerShop(data?.is_owner ? shopId : "");
      });
    return () => abort.abort();
  }, [shopId, user]);
  return (
    <>
      <div className="shop-strip">
        <div className="shell toolbar shop-tools">
          {shop && (
            <label className="shop-select">
              {ico("store")}
              <select
                aria-label="المحل"
                title={shop.name}
                value={shop.id}
                onChange={(event) => {
                  if (!isPosting()) setSelection(event.target.value);
                }}
              >
                {shops?.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              {ico("down", 15)}
            </label>
          )}
          {shopId && ownerShop === shopId && (
            <button
              className="shop-tool"
              aria-label="الوصول إلى المحل"
              title="الوصول إلى المحل"
              onClick={() => setAccessOpen(true)}
            >
              {ico("users")}
              <span>الوصول إلى المحل</span>
            </button>
          )}
          <button
            className="shop-tool exit-shop"
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            onClick={async () => {
              if (isPosting()) return;
              const { error } = await client!.auth.signOut({ scope: "local" });
              if (error) setError("تعذّر تسجيل الخروج.");
            }}
          >
            {ico("logout")}
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
      {error && (
        <div className="shell notice warn shop-error" role="alert">
          {error}{" "}
          <button
            className="btn ghost"
            onClick={() => {
              setError("");
              retry(attempt + 1);
            }}
          >
            إعادة المحاولة
          </button>
        </div>
      )}
      {accessOpen && shopId && ownerShop === shopId && (
        <ShopAccess
          key={"access-" + shopId}
          shop={shopId}
          close={() => setAccessOpen(false)}
        />
      )}
      {shop ? (
        <ShopLedger key={shop.id} shop={shop} user={user}>
          {children}
        </ShopLedger>
      ) : (
        !error &&
        (shops ? (
          <ShopOnboarding
            refresh={(newShop) => {
              if (newShop) {
                setSelection(newShop);
                setShops(undefined);
              }
              retry((current) => current + 1);
            }}
          />
        ) : (
          <Loading>جارٍ تحميل المحلات…</Loading>
        ))
      )}
    </>
  );
}

export function HostedApp({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const { data } = client!.auth.onAuthStateChange((_event, current) =>
      setSession(current),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const { error } = await client!.auth.signInWithPassword({
        email: String(fields.get("email")).trim(),
        password: String(fields.get("password")),
      });
      if (error) throw error;
    } catch {
      setError("تعذّر تسجيل الدخول. تحقّق من الحساب والاتصال.");
    } finally {
      setPending(false);
    }
  }
  if (session === undefined) return <Loading>جارٍ التحقق من الجلسة…</Loading>;
  if (session)
    return (
      <Shops key={session.user.id} user={session.user.id}>
        {children}
      </Shops>
    );
  return (
    <Account
      title="تسجيل الدخول"
      subtitle="أدخل بيانات حسابك للوصول إلى سجلات المحل."
    >
      <form className="account-form" onSubmit={signIn}>
        <div className="f">
          <label htmlFor="account-email">البريد الإلكتروني</label>
          <div className="account-input">
            {ico("mail")}
            <input
              id="account-email"
              name="email"
              type="email"
              dir="ltr"
              placeholder="name@example.com"
              autoComplete="username"
              required
            />
          </div>
        </div>
        <Password />
        {error && (
          <p className="notice neg" role="alert">
            {ico("alert")}
            {error}
          </p>
        )}
        <button className="btn pri" disabled={pending}>
          {pending ? "جارٍ تسجيل الدخول…" : "دخول"}
          {ico("left")}
        </button>
      </form>
    </Account>
  );
}

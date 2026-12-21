import { useState, type ReactNode } from "react";
import { Brand } from "./Brand";
import { ico } from "./icons";
import valley from "./valley.svg";

export function Account({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className="account-page">
      <div className="account-panel">
        <div className="account-content">
          <div className="wordmark">
            <Brand />
          </div>
          <h1>{title}</h1>
          {subtitle && <p className="account-caption">{subtitle}</p>}
          {children}
        </div>
        <img className="account-art" src={valley} alt="" />
      </div>
    </main>
  );
}

export function Password({ create = false }: { create?: boolean }) {
  const [shown, setShown] = useState(false);
  const label = shown ? "إخفاء كلمة المرور" : "إظهار كلمة المرور";
  return (
    <div className="f">
      <label htmlFor="account-password">
        {create ? "كلمة مرور جديدة" : "كلمة المرور"}
      </label>
      <div className="account-input">
        {ico("lock")}
        <input
          id="account-password"
          name="password"
          type={shown ? "text" : "password"}
          required
          autoComplete={create ? "new-password" : "current-password"}
          dir="ltr"
          minLength={create ? 8 : undefined}
          placeholder="••••••••"
          aria-describedby={create ? "password-help" : undefined}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={label}
          title={label}
        >
          {ico(shown ? "hiddenEye" : "eye", 20)}
        </button>
      </div>
      {create && (
        <p className="help" id="password-help">
          استخدم ٨ أحرف على الأقل.
        </p>
      )}
    </div>
  );
}
export function Loading({ children }: { children: ReactNode }) {
  return (
    <div className="loading-state" role="status">
      <span className="wordmark">
        <Brand />
      </span>
      {children}
    </div>
  );
}

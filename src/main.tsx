import { Brand } from "./Brand";
import {
  useState,
  useSyncExternalStore,
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  S,
  hostedLedger,
  saveState,
  subscribe,
  getRevision,
  storageError,
  readyShips,
  activeShips,
  localDay,
} from "./core";
import { ico } from "./icons";
import { Dashboard } from "./Dashboard";
import { Dialog, Sale, Payment, Trip, Settlement } from "./Forms";
import { Search, Settings, Backup } from "./Utilities";
import { HostedApp } from "./HostedApp";
import { InviteSetup } from "./InviteSetup";
import { client, isPosting } from "./hostedLedger";
import { Shipments } from "./pages/Shipments";
import { Sales } from "./pages/Sales";
import { Finance } from "./pages/Finance";
import { More } from "./pages/More";
import { Reports } from "./pages/Reports";
import type { ViewState } from "./pages/recordUi";
import {
  ShipDetail,
  InvoiceDetail,
  CustomerDetail,
  AlertsDialog,
} from "./pages/RecordDetails";

const tabs = [
  ["home", "الرئيسية", "grid"],
  ["trip", "وصول رحلة", "truck"],
  ["shipments", "الشحنات", "sacks"],
  ["sales", "المبيعات", "receipt"],
  ["collections", "التحصيلات", "cash"],
  ["customers", "الزبائن", "users"],
  ["settlements", "التسويات", "handshake"],
  ["reports", "التقارير", "chart"],
];
const mobile = [
  ["home", "الرئيسية", "home"],
  ["shipments", "الشحنات", "sacks"],
  ["sales", "المبيعات", "receipt"],
  ["finance", "المالية", "wallet"],
  ["more", "المزيد", "grid"],
];
const titles: Record<string, string> = {
  ...Object.fromEntries([...tabs, ...mobile]),
  trips: "الرحلات",
  carriers: "الناقلون",
  farmers: "الفلاحون",
  audit: "سجل التدقيق",
  settings: "إعدادات المحل",
  backup: "النسخة الاحتياطية",
};
function route(view: string, filter = "all", query = ""): ViewState {
  return {
    view: Object.hasOwn(titles, view) ? view : "home",
    filter,
    query,
  };
}
function Header({ view }: { view: string }) {
  const mobileView =
    (
      {
        trip: "shipments",
        trips: "shipments",
        customers: "sales",
        settlements: "finance",
        collections: "finance",
      } as Record<string, string>
    )[view] || (mobile.some(([id]) => id === view) ? view : "more");
  const item =
    (current: string) =>
    ([id, label, icon]: string[]) => (
      <button
        key={id}
        {...(id === "trip" && !hostedLedger
          ? { "data-open": "trip" }
          : { "data-go": id })}
        aria-current={id === current ? "page" : undefined}
      >
        {ico(icon, icon === "sacks" ? 25 : 19)}
        {label}
      </button>
    );
  const count = readyShips().length;
  const dark = S.settings.theme === "dark";
  return (
    <>
      <header className="mast">
        <div className="shell mast-inner">
          <a className="wordmark" href="#home" aria-label="سوق، الرئيسية">
            <Brand />
          </a>
          <nav id="railNav" aria-label="التنقل الرئيسي">
            {tabs.map(item(view === "trips" ? "shipments" : view))}
          </nav>
          <div className="tools">
            <button
              className="ib"
              id="searchBtn"
              aria-label="بحث"
              title="بحث (/)"
              data-open="search"
            >
              {ico("search")}
            </button>
            <button
              className="ib"
              id="themeBtn"
              aria-label="تبديل المظهر"
              title="تبديل المظهر"
              onClick={() => {
                S.settings.theme = dark ? "light" : "dark";
                saveState();
              }}
            >
              {ico(dark ? "sun" : "moon")}
            </button>
            <button
              className="ib"
              id="alertsBtn"
              data-open="alerts"
              aria-label={"تنبيهات التسوية " + count}
              title="التنبيهات"
            >
              {ico("bell")}
              <span className="cnt" id="alertCount" hidden={!count}>
                {count}
              </span>
            </button>
            <button
              className="ib"
              id="optionsBtn"
              aria-label="المزيد والإعدادات"
              title="المزيد والإعدادات"
              data-go="more"
              aria-pressed={mobileView === "more" && view !== "reports"}
            >
              {ico("settings")}
            </button>
          </div>
        </div>
      </header>
      <nav className="tabbar" id="tabbar" aria-label="التنقل السفلي">
        {mobile.map(item(mobileView))}
      </nav>
    </>
  );
}

function App() {
  useSyncExternalStore(subscribe, getRevision);
  const [state, setState] = useState(() => route(location.hash.slice(1)));
  const [modal, setModal] = useState<{ kind: string; id: string } | null>(null);
  const [toast, setToast] = useState({ message: "", warn: false });
  const timeout = useRef(0);
  const { view } = state;
  const theme = S.settings.theme;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme || "light";
  }, [theme]);
  useEffect(() => {
    const navigate = () => {
      setState(route(location.hash.slice(1)));
      setModal(null);
    };
    function shortcut(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !document.querySelector("dialog[open]") &&
        !(event.target as Element).matches("input,textarea,select")
      ) {
        event.preventDefault();
        open("search");
      }
    }
    let day = localDay();
    function refresh() {
      if (day !== localDay() && !document.hidden) {
        day = localDay();
        setState((s) => ({ ...s }));
      }
    }
    const timer = setInterval(refresh, 60000);
    window.addEventListener("hashchange", navigate);
    window.addEventListener("popstate", navigate);
    document.addEventListener("keydown", shortcut);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("popstate", navigate);
      document.removeEventListener("keydown", shortcut);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  function go(name: string, filter = "all", query = "") {
    const next = route(name, filter, query);
    if (location.hash !== "#" + next.view)
      history.pushState(null, "", "#" + next.view);
    setModal(null);
    setState(next);
    window.scrollTo(0, 0);
  }
  function notify(message: string, warn = false) {
    setToast({ message, warn });
    clearTimeout(timeout.current);
    timeout.current = window.setTimeout(
      () => setToast({ message: "", warn: false }),
      3100,
    );
  }
  function open(kind: string, id = "") {
    if (hostedLedger && kind === "trip") {
      go("trip");
      return;
    }
    if (kind === "pay" && !S.customers.length)
      return notify("أضف زبونًا عند تسجيل أول فاتورة قبل التحصيل.", true);
    if (kind === "sale" && !activeShips().length)
      return notify("لا توجد شحنات متاحة للبيع. سجّل وصول رحلة أولًا.", true);
    if (kind === "settle" && !readyShips().length)
      return notify("لا توجد شحنات جاهزة للتسوية", true);
    if (kind === "claim" && !S.ships.length)
      return notify("سجّل وصول رحلة أولًا", true);
    setModal({ kind, id });
  }
  function done(message: string, next?: string) {
    saveState();
    setModal(null);
    if (next) go(next, "active");
    notify(
      storageError
        ? "سُجّلت العملية في الذاكرة فقط. نزّل نسخة احتياطية."
        : message,
      storageError,
    );
  }
  function action(event: MouseEvent) {
    const target = (event.target as Element).closest<HTMLElement>(
      "button,tr.clickable,[data-ship-detail]",
    );
    if (!target) return;
    const d = target.dataset;
    if (d.go || d.moreSub) go((d.go || d.moreSub)!);
    else if ("close" in d && !modal && view === "trip") go("shipments");
    else if (d.open) open(d.open);
    else if (d.group) go("shipments", d.group);
    else if (d.sf || d.vf) setState({ ...state, filter: (d.sf || d.vf)! });
    else if (d.tripSearch) go("trips", "all", d.tripSearch);
    else if (d.sellShip) open("sale", d.sellShip);
    else if (d.settleShip) open("settle", d.settleShip);
    else if (d.collectCust) open("pay", d.collectCust);
    else if (d.shipDetail) open("ship", d.shipDetail);
    else if (d.invDetail) open("invoice", d.invDetail);
    else if (d.custDetail) open("customer", d.custDetail);
  }
  function search(query: string) {
    setState({ ...state, query });
  }
  function page() {
    switch (view) {
      case "home":
        return <Dashboard />;
      case "trip":
        return <Trip id="" done={done} standalone />;
      case "shipments":
      case "trips":
        return <Shipments state={state} search={search} />;
      case "sales":
      case "customers":
        return <Sales state={state} search={search} />;
      case "finance":
      case "collections":
      case "settlements":
        return <Finance state={state} />;
      case "reports":
        return <Reports />;
      case "settings":
      case "backup":
        return (
          <>
            <div className="toolbar">
              <button className="btn ghost sm" data-go="more">
                العودة إلى المزيد
              </button>
            </div>
            {view === "settings" ? (
              <Settings notify={notify} />
            ) : (
              <Backup notify={notify} />
            )}
          </>
        );
      default:
        return <More state={state} />;
    }
  }
  function body(kind: string, id: string) {
    switch (kind) {
      case "sale":
        return <Sale id={id} done={done} />;
      case "trip":
        return <Trip id={id} done={done} />;
      case "pay":
        return <Payment id={id} done={done} />;
      case "claim":
      case "settle":
        return <Settlement id={id} done={done} claim={kind === "claim"} />;
      case "ship":
        return ShipDetail(id);
      case "invoice":
        return InvoiceDetail(id);
      case "customer":
        return CustomerDetail(id);
      case "alerts":
        return <AlertsDialog />;
      case "search":
        return <Search />;
    }
  }
  const kind = modal?.kind || "";
  const dialogId = ["ship", "invoice", "customer"].includes(kind)
    ? "dDetail"
    : "d" + kind.charAt(0).toUpperCase() + kind.slice(1);
  return (
    <div
      onClick={action}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as Element).matches("tr.clickable"))
          (e.target as HTMLElement).click();
      }}
    >
      <Header view={view} />
      {storageError && (
        <div id="storageWarning" className="shell" role="alert">
          التخزين المحلي غير متاح. نزّل نسخة احتياطية قبل إغلاق الصفحة.
        </div>
      )}
      <main className="shell page" id="page">
        <div
          className={view === "trip" ? "view arrival-page" : "view"}
          key={view}
        >
          {view !== "home" && <h1>{titles[view]}</h1>}
          {page()}
        </div>
      </main>
      <footer className="shell local">
        <span id="shopNameLabel">{S.settings.shopName}</span> ·{" "}
        {hostedLedger
          ? "حفظ سحابي"
          : storageError
            ? "الحفظ غير متاح"
            : "حفظ محلي على هذا الجهاز"}
      </footer>
      {modal && (
        <Dialog
          key={kind + modal.id}
          id={dialogId}
          close={() => {
            if (!isPosting()) setModal(null);
          }}
        >
          {body(kind, modal.id)}
        </Dialog>
      )}
      <div
        className={"toast" + (toast.message ? " on" : "")}
        role="status"
        id="toast"
      >
        {toast.message && ico(toast.warn ? "alert" : "checkCircle")}
        {toast.message}
      </div>
    </div>
  );
}
if (!client) saveState();
createRoot(document.getElementById("root")!).render(
  !client ? (
    <App />
  ) : new URLSearchParams(location.search).get("setup") === "invite" ? (
    <InviteSetup />
  ) : (
    <HostedApp>
      <App />
    </HostedApp>
  ),
);

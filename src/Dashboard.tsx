import {
  S,
  localDay,
  formatDay,
  activeShips,
  readyShips,
  totalPendingSettle,
  totalCustomerDebt,
  totalBagsLeft,
  todayInvoices,
  todaySalesTotal,
  todayKgTotal,
  todayReceiptsTotal,
  debtors,
  totalCarrierClaims,
  money,
} from "./core";
import { invoiceRow } from "./pages/recordUi";
import { ico } from "./icons";
import { Trend } from "./Trend";
import oasis from "./oasis.svg";

function count(n: number, one: string, two: string, few: string, many: string) {
  return n === 1
    ? one
    : n === 2
      ? two
      : money(n) + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : many);
}
function Metrics() {
  const buyers = new Set(
    S.receipts.filter((r) => r.date === localDay()).map((r) => r.customerId),
  ).size;
  const customers = (n: number) =>
    count(n, "زبون واحد", "زبونين", "زبائن", "زبونًا");
  const invoices = todayInvoices().length;
  const active = activeShips().length;
  const metrics = [
    [
      "sales",
      "مبيعات اليوم",
      "receipt",
      money(todaySalesTotal()),
      invoices
        ? count(invoices, "فاتورة واحدة", "فاتورتان", "فواتير", "فاتورة") +
          "، " +
          money(todayKgTotal()) +
          " كغ"
        : "لا مبيعات اليوم",
      "sales",
    ],
    [
      "income",
      "تحصيلات اليوم",
      "wallet",
      money(todayReceiptsTotal()),
      buyers ? "من " + customers(buyers) : "لا تحصيلات اليوم",
      "collections",
    ],
    [
      "debt",
      "ديون الزبائن",
      "users",
      money(totalCustomerDebt()),
      debtors().length
        ? "على " + customers(debtors().length)
        : "لا ديون مستحقة",
      "customers",
    ],
  ];
  return (
    <section className="metrics" aria-label="ملخص المحل">
      <div className="card cash-summary">
        {metrics.map(([id, label, icon, value, caption, route]) => (
          <article
            key={id}
            className={`metric relative ${id}${value.length > 7 ? " long-amount" : ""}`}
          >
            <h2>
              <span className="metric-icon">{ico(icon, 21)}</span>
              <button data-go={route} className="metric-link">
                {label}
              </button>
            </h2>
            <div className="figure">
              <bdi className="num">{value}</bdi> <small>د.م</small>
            </div>
            <div className="caption">{caption}</div>
          </article>
        ))}
      </div>
      <article className="stock">
        <img className="oasis" src={oasis} alt="" />
        <h2>مخزون الحناء</h2>
        <div className="figure">
          <bdi className="num">{money(totalBagsLeft())}</bdi> <small>كيس</small>
        </div>
        <button data-group="active">
          {active
            ? count(active, "شحنة", "شحنتان", "شحنات", "شحنة") + " قيد البيع"
            : "عرض المخزون"}{" "}
          {ico("chevLeft", 15)}
        </button>
      </article>
    </section>
  );
}
function PanelHead({ title, route }: { title: string; route: string }) {
  return (
    <div className="panel-head">
      <h2>{title}</h2>
      <button className="link-btn" data-go={route}>
        عرض الكل {ico("chevLeft", 14)}
      </button>
    </div>
  );
}
function Distribution() {
  const total = S.ships.length;
  const active = activeShips().length,
    ready = readyShips().length;
  const groups = [
    ["active", "قيد البيع", active, "var(--blue)"],
    ["ready", "جاهزة للتسوية", ready, "var(--amber)"],
    ["settled", "تمت التسوية", total - active - ready, "var(--green)"],
  ] as const;
  let start = 0;
  return (
    <section className="card distribution">
      <PanelHead title="حالة الشحنات" route="shipments" />
      <div className="distribution-body">
        <div className="ship-ring">
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            fill="none"
            strokeWidth="13"
          >
            {total ? (
              groups.map(([key, , n, color]) => {
                if (!n) return null;
                const length = (n / total) * 100,
                  gap = n === total ? 0 : Math.min(length * 0.3, 1.25);
                const offset = -start - gap / 2;
                start += length;
                return (
                  <circle
                    key={key}
                    cx="60"
                    cy="60"
                    r="49"
                    pathLength="100"
                    stroke={color}
                    strokeDasharray={`${length - gap} ${100 - length + gap}`}
                    strokeDashoffset={offset}
                  />
                );
              })
            ) : (
              <circle cx="60" cy="60" r="49" stroke="var(--line)" />
            )}
          </svg>
          <div>
            <b>{total}</b>إجمالي الشحنات
          </div>
        </div>
        <div className="group-list">
          {groups.map(([filter, label, n, color]) => (
            <button key={filter} data-group={filter}>
              <i style={{ background: color }} />
              {label}
              <b>{n}</b>
              {ico("chevLeft", 15)}
            </button>
          ))}
        </div>
      </div>
      <div className="due">
        <span>مستحقات الناقلين الجاهزة</span>
        <strong>
          <bdi>{money(totalPendingSettle())}</bdi> د.م
        </strong>
        {ready > 0 && (
          <button className="btn soft sm" data-open="settle">
            تسوية
          </button>
        )}
      </div>
    </section>
  );
}
function FollowUp() {
  const ready = readyShips().length,
    debt = debtors().length,
    claims = totalCarrierClaims();
  const tasks = [
    [
      "truck",
      "info",
      "تسوية الناقلين",
      count(ready, "شحنة واحدة", "شحنتان", "شحنات", "شحنة") +
        " بانتظار التسوية",
      { "data-group": "ready" },
      ready,
    ],
    [
      "users",
      "warn",
      "تحصيل ديون الزبائن",
      money(totalCustomerDebt()) +
        " د.م لدى " +
        count(debt, "زبون واحد", "زبونين", "زبائن", "زبونًا"),
      { "data-go": "customers" },
      debt,
    ],
    [
      "alert",
      "neg",
      "مطالبات على الناقلين",
      money(claims) + " د.م غير نقدية",
      { "data-go": "settlements" },
      claims,
    ],
    [
      "download",
      "pos",
      "نسخة احتياطية",
      "احفظ بياناتك في ملف على جهازك",
      { "data-go": "backup" },
      true,
    ],
  ] as const;
  return (
    <section className="card attention">
      <div className="panel-head">
        <h2>متابعة المحل</h2>
        {ico("bell", 20)}
      </div>
      {tasks
        .filter((t) => t[5])
        .map(([ic, t, title, sub, action]) => (
          <button key={ic} {...action} className="task">
            <span className={"ico " + t}>{ico(ic, 21)}</span>
            <span>
              <b>{title}</b>
              <small>{sub}</small>
            </span>
            {ico("chevLeft", 17)}
          </button>
        ))}
    </section>
  );
}
function FirstArrival() {
  return (
    <section className="first-arrival card">
      <div>
        <h2>ابدأ بتسجيل أول رحلة</h2>
        <p>
          اختر الناقل وأضف عدد الأكياس لكل فلاح. ستظهر الشحنات في المخزون لتتمكن
          من البيع منها.
        </p>
        <button className="btn pri" data-open="trip">
          {ico("truck")}وصول رحلة
        </button>
      </div>
      <img src={oasis} alt="" />
    </section>
  );
}
export function Dashboard() {
  const fresh =
    !S.customers.length &&
    !S.ships.length &&
    !S.invoices.length &&
    !S.receipts.length;
  const latest = [...S.invoices]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  return (
    <>
      <div className={fresh ? "day-head first-day" : "day-head"}>
        <div>
          <h1>ملخص اليوم</h1>
          <div className="day-date">
            {ico("calendar", 16)}
            {formatDay(localDay(), {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </div>
        {fresh ? (
          <button className="btn ghost" data-go="settings">
            {ico("settings")}إعدادات المحل
          </button>
        ) : (
          <div className="shortcuts">
            <button className="btn pri" data-open="sale">
              {ico("plus", 20)}فاتورة جديدة
            </button>
            <button className="btn ghost" data-open="trip">
              {ico("truck")}وصول رحلة
            </button>
            <button className="btn ghost" data-open="pay">
              {ico("cash")}تسجيل تحصيل
            </button>
            <button className="btn ghost" data-open="settle">
              {ico("handshake")}تسوية ناقل
            </button>
          </div>
        )}
      </div>
      {fresh ? (
        <FirstArrival />
      ) : (
        <>
          <Metrics />
          <div className="overview">
            <Trend />
            <Distribution />
            <section className="card latest">
              <PanelHead title="أحدث الفواتير" route="sales" />
              <div className="scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      {["الفاتورة", "الزبون", "الكمية", "المبلغ", "الحالة"].map(
                        (t) => (
                          <th key={t}>{t}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {latest.length ? (
                      latest.map(invoiceRow)
                    ) : (
                      <tr>
                        <td colSpan={5} className="empty">
                          لا توجد فواتير
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
            <FollowUp />
          </div>
        </>
      )}
    </>
  );
}

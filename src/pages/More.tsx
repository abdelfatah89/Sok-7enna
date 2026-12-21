import { S, money, shipDueRemaining, shipStatus, hostedLedger } from "../core";
import { ico } from "../icons";
import { ViewState } from "./recordUi";

export function More({ state }: { state: ViewState }) {
  if (state.view !== "more") return vMoreSub(state.view);
  const items = [
    [
      "carriers",
      "truck",
      "jute",
      "الناقلون",
      `${S.carriers.length} ناقلين · الأرصدة والمستحقات`,
    ],
    [
      "farmers",
      "sprout",
      "pos",
      "الفلاحون",
      `${S.farmers.length} فلاحين · مرجع مصدر الشحنة فقط`,
    ],
    [
      "reports",
      "report",
      "info",
      "الكشوف والتقارير",
      "ملخص النقد المسجل وحسابات الشحنات",
    ],
    [
      "audit",
      "history",
      "warn",
      "سجل التدقيق",
      `${S.audit.length} عملية موثقة بالتاريخ والمرجع`,
    ],
    [
      "settings",
      "settings",
      "info",
      "الإعدادات",
      `السعر الافتراضي: ${S.settings.defaultPrice} د.م/كغ`,
    ],
    [
      "backup",
      "download",
      "jute",
      "النسخة الاحتياطية",
      hostedLedger
        ? "تصدير ملف البيانات JSON"
        : "تصدير أو استرجاع ملف البيانات JSON",
    ],
  ];
  return (
    <>
      <div className="more-grid">
        {items.map(([k, i, t, title, sub]) => (
          <button key={k} type="button" className="more-card" data-more-sub={k}>
            <span
              className={`ico ${t}`}
              style={{ width: "46px", height: "46px" }}
            >
              {ico(i, 22)}
            </span>
            <div>
              <b>{title}</b>
              <span className="s">{sub}</span>
            </div>
            <span className="chev">{ico("chevLeft", 18)}</span>
          </button>
        ))}
      </div>
      <div className="notice info">
        {ico("shield", 17)}
        <div>
          {hostedLedger
            ? "سجلات المحل محفوظة في Supabase."
            : "هذه النسخة تحفظ سجلاتها في هذا المتصفح. استخدم «النسخة الاحتياطية» لحفظ بياناتك."}
        </div>
      </div>
    </>
  );
}

function vMoreSub(sub: string) {
  const back = (
    <div className="toolbar">
      <button type="button" className="btn ghost sm" data-go="more">
        العودة إلى المزيد
      </button>
    </div>
  );

  if (sub === "carriers") {
    return (
      <>
        {back}
        <section className="card">
          <div className="card-h">
            <div>
              <h2>الناقلون</h2>
              <p className="sub">
                إجمالي المبيعات والتسليمات والمطالبات لكل ناقل
              </p>
            </div>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>الناقل</th>
                  <th>الشحنات</th>
                  <th>المسلّم</th>
                  <th>المتبقي / مطالبات</th>
                </tr>
              </thead>
              <tbody>
                {S.carriers.map((c) => {
                  const ships = S.ships.filter((s) => s.carrierId === c.id);
                  const handoff = S.settlements
                    .filter((x) => x.carrierId === c.id && x.type === "handoff")
                    .reduce((a, x) => a + x.amount, 0);
                  const claims = S.settlements
                    .filter((x) => x.carrierId === c.id && x.type === "claim")
                    .reduce((a, x) => a + x.amount, 0);
                  const due = ships
                    .filter((s) => shipStatus(s) === "ready")
                    .reduce((a, s) => a + shipDueRemaining(s.id), 0);
                  return (
                    <tr key={c.id}>
                      <td>
                        <span className="code">{c.id}</span>
                      </td>
                      <td>
                        <div className="party">
                          <span className="ico jute">{ico("truck", 16)}</span>
                          <div>
                            <b>{c.name}</b>
                            <span>{c.phone}</span>
                          </div>
                        </div>
                      </td>
                      <td>{ships.length} شحنة</td>
                      <td className="amt">
                        <span className="num">{money(handoff)}</span>{" "}
                        <span className="cur">د.م</span>
                      </td>
                      <td>
                        {due > 0 ? (
                          <span className="pill warn">مستحق {money(due)}</span>
                        ) : (
                          <span className="pill pos">خالص</span>
                        )}{" "}
                        {claims > 0 ? (
                          <span className="pill neg">
                            مطالبة {money(claims)}
                          </span>
                        ) : (
                          ""
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  if (sub === "farmers") {
    return (
      <>
        {back}
        <div className="notice info">
          {ico("info", 17)}
          <div>
            حسب قواعد العمل: الفلاح يُستخدم كمرجع لتحديد مصدر الشحنة فقط، بدون
            حساب مالي أو مدفوعات.
          </div>
        </div>
        <section className="card">
          <div className="card-h">
            <h2>الفلاحون (مرجع المصدر)</h2>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>الاسم</th>
                  <th>المنطقة</th>
                  <th>عدد الشحنات</th>
                  <th>إجمالي الأكياس</th>
                </tr>
              </thead>
              <tbody>
                {S.farmers.map((f) => {
                  const ships = S.ships.filter((s) => s.farmerId === f.id);
                  const bags = ships.reduce((a, s) => a + s.recv, 0);
                  return (
                    <tr key={f.id}>
                      <td>
                        <span className="code">{f.id}</span>
                      </td>
                      <td>
                        <b>{f.name}</b>
                      </td>
                      <td>{f.origin}</td>
                      <td>{ships.length} شحنة</td>
                      <td>
                        <b className="num">{bags}</b> كيس
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  if (sub === "audit") {
    return (
      <>
        {back}
        <section className="card">
          <div className="card-h">
            <div>
              <h2>سجل التدقيق</h2>
              <p className="sub">
                توثيق جميع الإضافات والفواتير والتحصيلات والتسويات
              </p>
            </div>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المعرف</th>
                  <th>نوع العملية</th>
                  <th>التفاصيل</th>
                  <th>المرجع</th>
                  <th>الوقت</th>
                </tr>
              </thead>
              <tbody>
                {S.audit.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <span className="code">{a.id}</span>
                    </td>
                    <td>
                      <span className="pill neutral">{a.action}</span>
                    </td>
                    <td>{a.detail}</td>
                    <td>
                      <span className="code">{a.ref}</span>
                    </td>
                    <td
                      className="num"
                      style={{ fontSize: "12px", color: "var(--ink-3)" }}
                    >
                      {a.date} {a.time}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  return back;
}

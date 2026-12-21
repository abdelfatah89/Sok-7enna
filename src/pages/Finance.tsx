import {
  S,
  money,
  carrierById,
  farmerById,
  customerById,
  shipDueRemaining,
  readyShips,
  totalPendingSettle,
  totalCustomerDebt,
  totalCustomerCredit,
  totalGrossSales,
  totalActualCollections,
  totalCarrierHandoffs,
  totalCarrierClaims,
  totalAdvancedBeforeCollection,
  debtors,
} from "../core";
import { ico } from "../icons";
import { kpiCard, ViewState } from "./recordUi";

export function Finance({ state }: { state: ViewState }) {
  const dd = debtors();
  const debtTot = totalCustomerDebt() || 1;
  const cols = ["#BE123C", "#B45309", "#1E4E8C", "#0D9468", "#64748B"];
  const ready = readyShips();
  const topBar = (
    <div className="toolbar">
      <div className="seg" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "finance"}
          data-go="finance"
        >
          الملخص المالي
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "collections"}
          data-go="collections"
        >
          التحصيلات ({S.receipts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "settlements"}
          data-go="settlements"
        >
          التسويات والمطالبات ({S.settlements.length})
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn ghost sm" type="button" data-open="claim">
          {ico("alert", 15)}مطالبة غير نقدية
        </button>
        <button className="btn pos sm" type="button" data-open="pay">
          {ico("cash", 15)}تسجيل تحصيل
        </button>
        <button className="btn pri sm" type="button" data-open="settle">
          {ico("handshake", 15)}تسوية ناقل
        </button>
      </div>
    </div>
  );

  const kpis = (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {kpiCard(
        "المبيعات الإجمالية",
        "receipt",
        "info",
        money(totalGrossSales()),
        "د.م",
        "قبل التحصيل أو التسوية",
      )}
      {kpiCard(
        "التحصيلات الفعلية",
        "arrowIn",
        "pos",
        money(totalActualCollections()),
        "د.م",
        "يشمل الأرصدة المسبقة",
      )}
      {kpiCard(
        "ديون الزبائن",
        "clock",
        "warn",
        money(totalCustomerDebt()),
        "د.م",
        `أرصدة مسبقة: ${money(totalCustomerCredit())} د.م`,
      )}
      {kpiCard(
        "المستحق للناقلين",
        "handshake",
        "info",
        money(totalPendingSettle()),
        "د.م",
        `مسلّم قبل التحصيل: ${money(totalAdvancedBeforeCollection())} د.م`,
      )}
    </section>
  );

  if (state.view === "collections") {
    return (
      <>
        {topBar}
        {kpis}
        <section className="card">
          <div className="card-h">
            <div>
              <h2>سجل التحصيلات الفعلية</h2>
              <p className="sub">
                الدفعات المقبوضة من الزبائن مخصصة على أقدم الفواتير
              </p>
            </div>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>الزبون والطريقة</th>
                  <th>ملاحظة</th>
                  <th>المبلغ</th>
                  <th>التصنيف</th>
                </tr>
              </thead>
              <tbody>
                {S.receipts.length ? (
                  S.receipts.map((r) => {
                    const c = customerById(r.customerId);
                    return (
                      <tr key={r.id}>
                        <td>
                          <span className="code">{r.id}</span>
                        </td>
                        <td>
                          <div className="party">
                            <span className="ico pos">
                              {ico("arrowIn", 16)}
                            </span>
                            <div>
                              <b>{c.name}</b>
                              <span>
                                {r.date} · {r.time} · {r.method}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>{r.note || "—"}</td>
                        <td className="amt in">
                          <span className="num">+{money(r.amount)}</span>{" "}
                          <span className="cur">د.م</span>
                        </td>
                        <td>
                          <span className="pill pos">تحصيل مسجّل</span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      لا توجد تحصيلات مسجلة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  if (state.view === "settlements") {
    return (
      <>
        {topBar}
        <div className="notice warn">
          {ico("alert", 17)}
          <div>
            <b>قاعدة فصل النقد عن المطالبات:</b> التسوية العادية تُتاح فقط بعد
            بيع الشحنة بالكامل (بصرف النظر عن دفع الزبون). أما{" "}
            <b>المطالبة غير النقدية</b> فلا تُعدّ نقداً مقبوضاً بأي حال.
          </div>
        </div>
        <section className="grid grid-cols-2 md:grid-cols-3 gap-3 g3">
          {kpiCard(
            "إجمالي التسليمات الفعلية",
            "arrowOut",
            "info",
            money(totalCarrierHandoffs()),
            "د.م",
            "دفعات مسلّمة للناقلين",
          )}
          {kpiCard(
            "مسلّم قبل تحصيل الزبون",
            "clock",
            "warn",
            money(totalAdvancedBeforeCollection()),
            "د.م",
            "مبالغ مقدمة من المحل",
          )}
          {kpiCard(
            "مطالبات غير نقدية",
            "alert",
            "neg",
            money(totalCarrierClaims()),
            "د.م",
            "تسويات ليست نقداً مقبوضاً",
          )}
        </section>
        <section className="card">
          <div className="card-h">
            <div>
              <h2>سجل حركات الناقلين</h2>
              <p className="sub">
                يشمل التسليمات النقدية والمطالبات غير النقدية بشكل منفصل
              </p>
            </div>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>الناقل والشحنة</th>
                  <th>البيان</th>
                  <th>المبلغ</th>
                  <th>النوع</th>
                </tr>
              </thead>
              <tbody>
                {S.settlements.length ? (
                  S.settlements.map((st) => {
                    const c = carrierById(st.carrierId);
                    const isClaim = st.type === "claim";
                    return (
                      <tr key={st.id}>
                        <td>
                          <span className="code">{st.id}</span>
                        </td>
                        <td>
                          <div className="party">
                            <span className={`ico ${isClaim ? "neg" : "info"}`}>
                              {ico(isClaim ? "alert" : "handshake", 16)}
                            </span>
                            <div>
                              <b>{c.name}</b>
                              <span className="code">{st.shipId}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          {st.note || "—"}{" "}
                          <span
                            style={{ fontSize: "12px", color: "var(--ink-3)" }}
                          >
                            ({st.date})
                          </span>
                        </td>
                        <td className="amt">
                          <span className="num">{money(st.amount)}</span>{" "}
                          <span className="cur">د.م</span>
                        </td>
                        <td>
                          <span className={`pill ${isClaim ? "neg" : "info"}`}>
                            {isClaim ? "مطالبة غير نقدية" : "تسليم نقدي"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      لا توجد حركات مسجلة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {topBar}
      {kpis}
      <div className="notice info">
        {ico("info", 17)}
        <div>
          المبالغ الظاهرة أعلاه منفصلة مالياً: إجمالي المبيعات لا يساوي التحصيل
          الفعلي، والمطالبات غير النقدية (
          <b className="num">{money(totalCarrierClaims())}</b> د.م) مفصولة تماماً
          عن النقد.
        </div>
      </div>
      <div className="split">
        <section className="card">
          <div className="card-h">
            <div>
              <h2>ديون الزبائن</h2>
              <p className="sub">توزيع الديون حسب الزبون</p>
            </div>
            <button className="btn pos sm" type="button" data-open="pay">
              {ico("plus", 14)}تحصيل
            </button>
          </div>
          {dd.length ? (
            <>
              <div className="age" aria-hidden="true">
                {dd.map((c, i) => (
                  <i
                    key={c.id}
                    style={{
                      width: `${((c.debt / debtTot) * 100).toFixed(1)}%`,
                      background: `${cols[i % cols.length]}`,
                    }}
                  ></i>
                ))}
              </div>
              <div className="legend">
                {dd.map((c, i) => (
                  <span key={c.id}>
                    <b style={{ background: `${cols[i % cols.length]}` }}></b>
                    {c.name}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: "12px" }}>
                {dd.map((c) => (
                  <div key={c.id} className="list-row">
                    <span className="av-soft warn">{c.name[0]}</span>
                    <div className="grow">
                      <b>{c.name}</b>
                      <span className="code">{c.id}</span>
                    </div>
                    <b className="num" style={{ font: "700 15px var(--font)" }}>
                      {money(c.debt)} <span className="cur">د.م</span>
                    </b>
                    <button
                      className="btn ghost sm"
                      type="button"
                      data-collect-cust={c.id}
                    >
                      تحصيل
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty">لا توجد ديون مستحقة على أي زبون.</div>
          )}
        </section>

        <section className="card">
          <div className="card-h">
            <div>
              <h2>شحنات جاهزة للتسوية</h2>
              <p className="sub">بيعت بالكامل ومستعدة لتسليم المستحق</p>
            </div>
          </div>
          {ready.length ? (
            ready.map((s) => {
              const c = carrierById(s.carrierId),
                f = farmerById(s.farmerId),
                due = shipDueRemaining(s.id);
              return (
                <div key={s.id} className="list-row">
                  <span className="ico pos">{ico("sacks", 20)}</span>
                  <div className="grow">
                    <b>{c.name}</b>
                    <span className="s">
                      {f.name} · <span className="code">{s.id}</span>
                    </span>
                  </div>
                  <div className="text-left">
                    <b className="num" style={{ font: "700 15px var(--font)" }}>
                      {money(due)} <span className="cur">د.م</span>
                    </b>
                    <div style={{ marginTop: "4px" }}>
                      <button
                        className="btn pri sm"
                        type="button"
                        data-settle-ship={s.id}
                      >
                        تسوية
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty">لا توجد تسويات معلقة حالياً.</div>
          )}
        </section>
      </div>
    </>
  );
}

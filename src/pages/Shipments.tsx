import {
  searchKey,
  Shipment,
  S,
  money,
  carrierById,
  farmerById,
  shipById,
  shipRemBags,
  shipGrossSales,
  shipDueRemaining,
  shipStatus,
} from "../core";
import { ico } from "../icons";
import { shipStatusPill, Filter, FilterProps } from "./recordUi";

function shipCard(s: Shipment) {
  const farmer = farmerById(s.farmerId);
  const carrier = carrierById(s.carrierId);
  const rem = shipRemBags(s);
  const pct = s.recv ? Math.round((s.sold / s.recv) * 100) : 0;
  const st = shipStatus(s);
  const gross = shipGrossSales(s.id);
  const due = shipDueRemaining(s.id);
  const actionBtn =
    st === "active" ? (
      <button className="btn pos sm" type="button" data-sell-ship={s.id}>
        {ico("cart", 15)}بيع من الشحنة
      </button>
    ) : st === "ready" ? (
      <button className="btn pri sm" type="button" data-settle-ship={s.id}>
        {ico("handshake", 15)}تسوية ({money(due)})
      </button>
    ) : (
      <button className="btn ghost sm" type="button" disabled>
        تمت التسوية
      </button>
    );
  return (
    <article key={s.id} className="card ship">
      <div className="ship-hd">
        <div className="ship-title">
          <span className="ico jute" style={{ width: "42px", height: "42px" }}>
            {ico("sacks", 24)}
          </span>
          <div className="min-w-0">
            <h3>
              {farmer.name} · {farmer.origin}
            </h3>
            <span className="code">{s.id}</span>
          </div>
        </div>
        {shipStatusPill(st)}
      </div>
      <div>
        <div
          className="prog"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <i style={{ width: `${pct}%` }}></i>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "12px",
            color: "var(--ink-3)",
            marginTop: "6px",
          }}
        >
          <span>
            تم بيع <b style={{ color: "var(--ink)" }}>{pct}%</b>
          </span>
          <span>الناقل: {carrier.name}</span>
        </div>
      </div>
      <div className="ship-stats">
        <div>
          <span>المستلم</span>
          <b className="num">{s.recv}</b>
        </div>
        <div>
          <span>المباع</span>
          <b className="num">{s.sold}</b>
        </div>
        <div>
          <span>المتبقي</span>
          <b className="num rem">{rem}</b>
        </div>
      </div>
      <div className="ship-fin">
        <span>
          المبيعات: <b className="num">{money(gross)}</b> د.م
        </span>
        <span>
          المتبقي للناقل: <b className="num">{money(due)}</b> د.م
        </span>
      </div>
      <div className="ship-ft">
        <button className="btn ghost sm" type="button" data-ship-detail={s.id}>
          {ico("eye", 15)}عرض التفاصيل
        </button>
        {actionBtn}
      </div>
    </article>
  );
}

/* ============ VIEWS ============ */
export function Shipments({ state, search }: FilterProps) {
  const q = searchKey(state.query);
  const topBar = (
    <div className="toolbar">
      <div className="seg" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "shipments"}
          data-go="shipments"
        >
          الشحنات ({S.ships.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "trips"}
          data-go="trips"
        >
          الرحلات ({S.trips.length})
        </button>
      </div>
      <button className="btn pri" type="button" data-open="trip">
        {ico("truck", 16)}وصول رحلة جديدة
      </button>
    </div>
  );

  if (state.view === "trips") {
    const trips = S.trips.filter((t) => {
      if (!q) return true;
      const carrier = carrierById(t.carrierId).name;
      return searchKey(
        t.id + " " + carrier + " " + t.shipIds.join(" "),
      ).includes(q);
    });
    return (
      <>
        {topBar}
        <Filter state={state} search={search} />
        <section className="card">
          <div className="card-h">
            <div>
              <h2>سجل الرحلات</h2>
              <p className="sub">كل رحلة تُنشئ شحنة مستقلة لكل فلاح</p>
            </div>
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>مرجع الرحلة</th>
                  <th>الناقل والتاريخ</th>
                  <th>الأكياس المستلمة</th>
                  <th>عدد الشحنات</th>
                  <th>الشحنات المرتبطة</th>
                </tr>
              </thead>
              <tbody>
                {trips.length ? (
                  trips.map((t) => {
                    const carrier = carrierById(t.carrierId);
                    const bags = t.shipIds.reduce(
                      (a, sid) => a + (shipById(sid)?.recv || 0),
                      0,
                    );
                    return (
                      <tr key={t.id}>
                        <td>
                          <span className="code">{t.id}</span>
                        </td>
                        <td>
                          <div className="party">
                            <span className="ico jute">{ico("truck", 16)}</span>
                            <div>
                              <b>{carrier.name}</b>
                              <span>{t.date}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <b className="num">{bags}</b> كيس
                        </td>
                        <td>{t.shipIds.length} شحنة</td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            {t.shipIds.map((sid) => (
                              <button
                                key={sid}
                                type="button"
                                className="pill neutral"
                                style={{ cursor: "pointer" }}
                                data-ship-detail={sid}
                              >
                                <span
                                  className="code"
                                  style={{ color: "inherit" }}
                                >
                                  {sid}
                                </span>
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      لا توجد رحلات مطابقة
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

  const list = S.ships.filter((s) => {
    const st = shipStatus(s);
    if (state.filter !== "all" && st !== state.filter) return false;
    if (!q) return true;
    const f = farmerById(s.farmerId),
      c = carrierById(s.carrierId);
    return searchKey(
      s.id + " " + f.name + " " + f.origin + " " + c.name + " " + s.tripId,
    ).includes(q);
  });
  const filters = {
    all: "الكل",
    active: "قيد البيع",
    ready: "جاهزة للتسوية",
    settled: "مسوّاة",
  };
  return (
    <>
      {topBar}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="chips" role="group" aria-label="تصفية الشحنات">
          {Object.entries(filters).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className="chip"
              data-sf={k}
              aria-pressed={state.filter === k}
            >
              {lbl}
            </button>
          ))}
        </div>
        <Filter state={state} search={search} />
      </div>
      {list.length ? (
        <div className="ship-grid">{list.map(shipCard)}</div>
      ) : (
        <div className="card empty">
          <div className="e-ico">{ico("sacks", 22)}</div>لا توجد شحنات مطابقة
          للبحث أو التصفية.
        </div>
      )}
    </>
  );
}

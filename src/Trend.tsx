import { Fragment, useState } from "react";
import { S, localDay, formatDay, invTotal, money } from "./core";
import { ico } from "./icons";

const colors = ["var(--blue)", "var(--green)"];
const names = ["المبيعات", "التحصيلات"];
export function Trend() {
  const [period, setPeriod] = useState(7);
  const [visible, setVisible] = useState([true, true]);
  const [bars, setBars] = useState(false);
  const [selected, select] = useState(-1);
  const dates = Array.from({ length: period }, (_, i) =>
    localDay(i - period + 1),
  );
  const series = [
    dates.map((d) =>
      S.invoices.reduce(
        (sum, r) => (r.date === d ? sum + invTotal(r) : sum),
        0,
      ),
    ),
    dates.map((d) =>
      S.receipts.reduce((sum, r) => (r.date === d ? sum + r.amount : sum), 0),
    ),
  ];
  const peak = Math.max(4, ...series.filter((_, k) => visible[k]).flat());
  const unit = 10 ** Math.floor(Math.log10(peak / 4));
  const step = Math.ceil(peak / 4 / unit) * unit;
  const x = (i: number) => (100 * (i + 0.5)) / period;
  const y = (n: number) => 100 - (25 * n) / step;
  function layer(values: number[], k: number) {
    if (!visible[k]) return null;
    let path = `M${x(0)} ${y(values[0])}`;
    values.slice(1).forEach((v, i) => {
      const mid = (x(i) + x(i + 1)) / 2;
      path += ` C${mid} ${y(values[i])},${mid} ${y(v)},${x(i + 1)} ${y(v)}`;
    });
    return (
      <g key={k}>
        <defs>
          <linearGradient id={"fill" + k} x2="0" y2="1">
            <stop stopColor={colors[k]} stopOpacity=".23" />
            <stop offset="1" stopColor={colors[k]} stopOpacity=".015" />
          </linearGradient>
        </defs>
        <path d={path + " V100 H" + x(0) + "Z"} fill={"url(#fill" + k + ")"} />
        <path
          d={path}
          fill="none"
          stroke={colors[k]}
          strokeWidth="2.8"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    );
  }
  function toggle(k: number) {
    const next = [...visible];
    next[k] = !next[k];
    if (!next[k]) next[1 - k] = true;
    setVisible(next);
  }
  const day = (i: number) =>
    formatDay(dates[i], { day: "numeric", month: "long" });
  return (
    <section className="card trend">
      <div className="panel-head">
        <h2>المبيعات والتحصيلات</h2>
        <div className="period">
          {ico("calendar", 16)}
          <select
            id="period"
            aria-label="فترة الرسم البياني"
            value={period}
            onChange={(e) => {
              setPeriod(Number(e.target.value));
              select(-1);
            }}
          >
            {[7, 14, 30].map((d) => (
              <option value={d} key={d}>
                آخر {d} {d === 7 ? "أيام" : "يومًا"}
              </option>
            ))}
          </select>
          {ico("down", 15)}
        </div>
      </div>
      <div className="flex items-center justify-between gap-1">
        <div className="key">
          {names.map((name, k) => (
            <button
              key={name}
              aria-pressed={visible[k]}
              aria-controls="plot"
              onClick={() => toggle(k)}
            >
              <i />
              {name}
            </button>
          ))}
          <small className="max-sm:hidden">بالدرهم</small>
        </div>
        <div
          className="chart-mode relative flex items-center rounded-xl p-1"
          role="group"
          aria-label="طريقة العرض"
          data-bars={bars}
        >
          {["منحنى", "أعمدة"].map((name, k) => (
            <button
              className="relative grid place-items-center rounded-lg"
              id={k ? "bars" : "curve"}
              title={name}
              aria-label={name}
              key={name}
              aria-pressed={bars === !!k}
              onClick={() => {
                setBars(!!k);
                select(-1);
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path
                  d={k ? "M4 16V9 M10 16V4 M16 16V7" : "M2 15l5-6 4 3 7-8"}
                />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div
        id="plot"
        dir="ltr"
        className={bars ? "bars" : "curve"}
        onPointerLeave={() => select(-1)}
        onPointerCancel={() => select(-1)}
        onPointerMove={(e) => {
          if (e.pointerType === "touch") {
            const rect = e.currentTarget.getBoundingClientRect();
            select(
              Math.max(
                0,
                Math.min(
                  period - 1,
                  Math.floor((period * (e.clientX - rect.left)) / rect.width),
                ),
              ),
            );
          }
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="gridline" style={{ bottom: i * 25 + "%" }}>
            <span>{money(step * i)}</span>
          </div>
        ))}
        <svg
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          {series.map(layer)}
        </svg>
        {dates.map((date, i) => {
          const show =
            period === 7 ||
            [0, 1, 2, 3, 4].some(
              (n) => i === Math.round((n * (period - 1)) / 4),
            );
          const desc = names
            .map((n, k) => (visible[k] ? n + " " + money(series[k][i]) : ""))
            .join(" ");
          return (
            <button
              type="button"
              className={"point" + (selected === i ? " selected" : "")}
              aria-label={day(i) + " " + desc + " د.م"}
              key={date}
              onPointerEnter={() => select(i)}
              onClick={() => select(i)}
              onFocus={() => select(i)}
              onBlur={() => select(-1)}
              onKeyDown={(e) => {
                if (e.key === "Escape") select(-1);
                const dir =
                  e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (dir) {
                  e.preventDefault();
                  e.currentTarget.parentElement
                    ?.querySelectorAll("button")
                    [i + dir]?.focus();
                }
              }}
              style={{ left: x(i) + "%", width: 100 / period + "%" }}
            >
              {series.map(
                (values, k) =>
                  visible[k] && (
                    <Fragment key={k}>
                      <i
                        style={{
                          background: colors[k],
                          top: y(values[i]) + "%",
                        }}
                      />
                      <b
                        className="bar"
                        style={{
                          background: colors[k],
                          height: 100 - y(values[i]) + "%",
                          left: visible[1 - k] ? (k ? "66%" : "34%") : "50%",
                        }}
                      />
                    </Fragment>
                  ),
              )}
              {show && (
                <span className="tick">
                  {period === 7
                    ? formatDay(date, { weekday: "long" })
                    : date.slice(-2) + "/" + date.slice(5, 7)}
                </span>
              )}
            </button>
          );
        })}
        <output
          dir="rtl"
          id="tip"
          hidden={selected < 0}
          style={{ left: `clamp(65px,${x(selected)}%,100% - 65px)` }}
        >
          {selected >= 0 && (
            <>
              <b>{day(selected)}</b>
              {series.map(
                (v, k) =>
                  visible[k] && (
                    <div key={k}>
                      {names[k]} <bdi>{money(v[selected])}</bdi>
                    </div>
                  ),
              )}
            </>
          )}
        </output>
      </div>
    </section>
  );
}

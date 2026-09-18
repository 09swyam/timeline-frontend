import axios from "axios";
import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const COLORS = [
  "#6366f1",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#ef4444",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
  "#84cc16",
  "#06b6d4",
  "#d946ef",
];

const getColor = (index) => COLORS[index % COLORS.length];

const fmt = (n) => {
  const num = Number(n) || 0;
  return num % 1 === 0 ? num.toString() : num.toFixed(2);
};

// Build a list of selectable financial years: current FY + a few previous ones
const buildFyOptions = () => {
  const now = new Date();
  const currentFyStart =
    now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const options = [];
  for (let i = 0; i < 6; i++) {
    const startYear = currentFyStart - i;
    options.push({
      value: startYear,
      label: `FY ${startYear}-${(startYear + 1).toString().slice(-2)}`,
    });
  }
  return options;
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    const missing = (d.totalOrders || 0) - (d.ordersWithChitthi || 0);
    return (
      <div className="bg-base-100 border border-base-300 rounded-lg shadow-lg px-4 py-3">
        <p className="font-semibold text-base">{d.name}</p>
        <p className="text-sm text-base-content/70">
          Total Orders: <span className="font-medium">{d.totalOrders}</span>
        </p>
        <p className="text-sm text-base-content/70">
          Completed / Pending:{" "}
          <span className="font-medium">
            {d.completedOrders} / {d.pendingOrders}
          </span>
        </p>
        <p className="text-sm text-base-content/70">
          With Chitthi:{" "}
          <span className="font-medium">{d.ordersWithChitthi}</span>
        </p>
        <p className="text-sm text-base-content/70">
          Gold (99.5):{" "}
          <span className="font-medium">{fmt(d.goldEquivalent995)} g</span>
        </p>
        <p className="text-sm text-base-content/70">
          Natural Diamond:{" "}
          <span className="font-medium">
            {fmt(d.naturalDiamondWeight)} ct
          </span>
        </p>
        <p className="text-sm text-base-content/70">
          Lab Diamond:{" "}
          <span className="font-medium">
            {fmt(d.labGrownDiamondWeight)} ct
          </span>
        </p>
        <p className="text-sm text-base-content/70">
          Precious / Semi:{" "}
          <span className="font-medium">
            {fmt(d.preciousStoneWeight)} / {fmt(d.semiPreciousStoneWeight)} ct
          </span>
        </p>
        <p className="text-sm text-base-content/70">
          Pearl: <span className="font-medium">{fmt(d.pearlWeight)} ct</span>
        </p>
        {missing > 0 && (
          <p className="text-xs text-warning mt-1">
            {missing} order{missing > 1 ? "s" : ""} ka chitthi pending hai
          </p>
        )}
      </div>
    );
  }
  return null;
};

const renderCustomLabel = ({ percent }) => {
  if (percent < 0.04) return null;
  return `${(percent * 100).toFixed(0)}%`;
};

const sumBy = (arr, key) =>
  arr.reduce((sum, s) => sum + (Number(s[key]) || 0), 0);

const KarigarStats = () => {
  const fyOptions = buildFyOptions();

  const [selectedYear, setSelectedYear] = useState(fyOptions[0].value);
  const [stats, setStats] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalKarigars, setTotalKarigars] = useState(0);
  const [financialYear, setFinancialYear] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(null);

  useEffect(() => {
    fetchStats(selectedYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear]);

  const fetchStats = async (year) => {
    try {
      setLoading(true);
      setError("");
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/karigar/stats/inventory`,
        {
          params: { year },
          withCredentials: true,
        },
      );

      if (!res.data?.success) {
        setError(res.data?.message || "Unable to load karigar stats");
        return;
      }

      setStats(res.data.stats || []);
      setTotalOrders(res.data.totalOrders || 0);
      setTotalKarigars(
        res.data.totalKarigars ?? (res.data.stats || []).length,
      );
      setFinancialYear(res.data.financialYear || "");
    } catch (err) {
      console.log(err);
      setError(err.response?.data?.message || "Unable to load karigar stats");
    } finally {
      setLoading(false);
    }
  };

  const totalGold = sumBy(stats, "goldEquivalent995");
  const totalNaturalDiamond = sumBy(stats, "naturalDiamondWeight");
  const totalLabDiamond = sumBy(stats, "labGrownDiamondWeight");
  const totalPreciousStone = sumBy(stats, "preciousStoneWeight");
  const totalSemiPreciousStone = sumBy(stats, "semiPreciousStoneWeight");
  const totalPearl = sumBy(stats, "pearlWeight");
  const totalCompleted = sumBy(stats, "completedOrders");
  const totalPending = sumBy(stats, "pendingOrders");
  const totalWithChitthi = sumBy(stats, "ordersWithChitthi");
  const missingChitthi = totalOrders - totalWithChitthi;

  const yearSelector = (
    <select
      className="select select-bordered select-sm"
      value={selectedYear}
      onChange={(e) => setSelectedYear(Number(e.target.value))}
    >
      {fyOptions.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error max-w-xl mx-auto mt-10">
        <span>{error}</span>
        <button
          className="btn btn-sm"
          onClick={() => fetchStats(selectedYear)}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-1">
        <h1 className="text-3xl font-bold">Karigar-Wise Material Issued</h1>
        {yearSelector}
      </div>
      <p className="text-base-content/60 mb-6">
        Total gold, diamond &amp; gemstone weight issued to each karigar in{" "}
        {financialYear ? `FY ${financialYear}` : "the selected year"} (as per
        chitthi records)
      </p>

      {!stats.length ? (
        <div className="alert mt-6">
          <span>
            Is financial year me kisi bhi karigar ko koi order assign nahi
            hua.
          </span>
        </div>
      ) : (
        <>
          {/* Summary stat strip */}
          <div className="stats shadow mb-4 w-full stats-vertical lg:stats-horizontal">
            <div className="stat">
              <div className="stat-title">Total Orders (FY)</div>
              <div className="stat-value text-primary">{totalOrders}</div>
              <div className="stat-desc">
                {totalCompleted} completed · {totalPending} pending
              </div>
            </div>
            <div className="stat">
              <div className="stat-title">Karigars Involved</div>
              <div className="stat-value">{totalKarigars}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Gold Issued (99.5, g)</div>
              <div className="stat-value text-secondary">
                {fmt(totalGold)}
              </div>
            </div>
            <div className="stat">
              <div className="stat-title">Natural Diamond (ct)</div>
              <div className="stat-value">{fmt(totalNaturalDiamond)}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Lab Diamond (ct)</div>
              <div className="stat-value">{fmt(totalLabDiamond)}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Precious Stone (ct)</div>
              <div className="stat-value">{fmt(totalPreciousStone)}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Semi-Precious Stone (ct)</div>
              <div className="stat-value">{fmt(totalSemiPreciousStone)}</div>
            </div>
            <div className="stat">
              <div className="stat-title">Pearl Issued (ct)</div>
              <div className="stat-value">{fmt(totalPearl)}</div>
            </div>
          </div>

          {missingChitthi > 0 && (
            <div className="alert alert-warning mb-8">
              <span>
                {missingChitthi} order{missingChitthi > 1 ? "s" : ""} don't
                have a chitthi made yet — their gold/gem weight isn't being
                counted in these totals.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
            {/* Pie Chart — orders per karigar */}
            <div className="lg:col-span-3 bg-base-100 border border-base-300 rounded-box shadow-lg p-4">
              <h2 className="font-semibold text-lg mb-2 px-2">
                Orders per Karigar (FY)
              </h2>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={stats}
                    dataKey="totalOrders"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={140}
                    paddingAngle={2}
                    label={renderCustomLabel}
                    labelLine={false}
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    {stats.map((entry, index) => (
                      <Cell
                        key={entry.karigarId}
                        fill={getColor(index)}
                        stroke="var(--fallback-b1,oklch(var(--b1)))"
                        strokeWidth={activeIndex === index ? 3 : 1}
                        style={{
                          filter:
                            activeIndex === index
                              ? "brightness(1.1)"
                              : "brightness(1)",
                          cursor: "pointer",
                          transition: "filter 0.15s ease",
                        }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Legend / breakdown list */}
            <div className="lg:col-span-2 bg-base-100 border border-base-300 rounded-box shadow-lg p-5">
              <h2 className="font-semibold text-lg mb-4">Breakdown</h2>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {stats.map((s, index) => {
                  const pct = totalOrders
                    ? ((s.totalOrders / totalOrders) * 100).toFixed(1)
                    : 0;
                  const missing = s.totalOrders - (s.ordersWithChitthi || 0);
                  return (
                    <div
                      key={s.karigarId}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: getColor(index) }}
                        ></span>
                        <span className="truncate text-sm font-medium">
                          {s.name}
                        </span>
                        {missing > 0 && (
                          <span
                            className="badge badge-warning badge-xs shrink-0"
                            title={`${missing} order ki chitthi pending`}
                          >
                            {missing}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-semibold">
                          {s.totalOrders}
                        </span>
                        <span className="text-xs text-base-content/50 ml-1">
                          ({pct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detailed inventory table */}
          <div className="overflow-x-auto bg-base-100 border border-base-300 rounded-box shadow-lg">
            <table className="table table-zebra">
              <thead>
                <tr>
                  <th>Karigar</th>
                  <th>Total Orders</th>
                  <th>Completed</th>
                  <th>Pending</th>
                  <th>With Chitthi</th>
                  <th>Gold (99.5, g)</th>
                  <th>Natural Diamond (ct)</th>
                  <th>Lab Diamond (ct)</th>
                  <th>Precious Stone (ct)</th>
                  <th>Semi-Precious (ct)</th>
                  <th>Pearl (ct)</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.karigarId}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.totalOrders}</td>
                    <td>{s.completedOrders}</td>
                    <td>{s.pendingOrders}</td>
                    <td>
                      <span
                        className={
                          s.ordersWithChitthi === s.totalOrders
                            ? ""
                            : "text-warning font-medium"
                        }
                      >
                        {s.ordersWithChitthi}
                      </span>
                    </td>
                    <td className="font-semibold">
                      {fmt(s.goldEquivalent995)}
                    </td>
                    <td>{fmt(s.naturalDiamondWeight)}</td>
                    <td>{fmt(s.labGrownDiamondWeight)}</td>
                    <td>{fmt(s.preciousStoneWeight)}</td>
                    <td>{fmt(s.semiPreciousStoneWeight)}</td>
                    <td>{fmt(s.pearlWeight)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td>Total</td>
                  <td>{totalOrders}</td>
                  <td>{totalCompleted}</td>
                  <td>{totalPending}</td>
                  <td>{totalWithChitthi}</td>
                  <td>{fmt(totalGold)}</td>
                  <td>{fmt(totalNaturalDiamond)}</td>
                  <td>{fmt(totalLabDiamond)}</td>
                  <td>{fmt(totalPreciousStone)}</td>
                  <td>{fmt(totalSemiPreciousStone)}</td>
                  <td>{fmt(totalPearl)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default KarigarStats;
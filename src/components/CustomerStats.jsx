import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API = import.meta.env.VITE_API_URL;

// Vibrant, distinct color palette — cycles if more states than colors
const COLORS = [
  "#6366f1", // indigo
  "#ec4899", // pink
  "#f59e0b", // amber
  "#10b981", // emerald
  "#3b82f6", // blue
  "#ef4444", // red
  "#8b5cf6", // violet
  "#14b8a6", // teal
  "#f97316", // orange
  "#84cc16", // lime
  "#06b6d4", // cyan
  "#d946ef", // fuchsia
];

const getColor = (state, index) => {
  if (state === "Unknown") return "#94a3b8"; // muted gray for unknown
  return COLORS[index % COLORS.length];
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className="bg-base-100 border border-base-300 rounded-lg shadow-lg px-4 py-3">
        <p className="font-semibold text-base">{d.state}</p>
        <p className="text-sm text-base-content/70">
          Customers: <span className="font-medium">{d.totalCustomers}</span>
        </p>
        <p className="text-sm text-base-content/70">
          Orders: <span className="font-medium">{d.totalOrders}</span>
        </p>
      </div>
    );
  }
  return null;
};

const renderCustomLabel = ({ percent }) => {
  if (percent < 0.04) return null; // hide tiny slice labels to avoid clutter
  return `${(percent * 100).toFixed(0)}%`;
};

const toDisplayDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Popup me jo fields edit hongi
const POPUP_FIELDS = [
  ["name", "Customer Name"],
  ["phone", "Phone"],
  ["alternatePhone", "Alternate Phone"],
  ["panNumber", "PAN Number"],
  ["state", "State"],
  ["deliveryAddress", "Delivery Address"],
];

const EMPTY_FORM = {
  name: "",
  phone: "",
  alternatePhone: "",
  panNumber: "",
  state: "",
  deliveryAddress: "",
};

const CustomerStats = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(null);

  // Unique customers list (searchable table)
  const [customers, setCustomers] = useState([]);
  const [totalUniqueCustomers, setTotalUniqueCustomers] = useState(0);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState("");
  const [search, setSearch] = useState("");

  // orderId -> panNumber (backend /customer/unique PAN nahi bhejta,
  // isliye orders list se frontend par map bana rahe hain)
  const [panMap, setPanMap] = useState({});

  // Popup: customer ke latest order ka customer edit
  const [selected, setSelected] = useState(null);
  const [popupOrder, setPopupOrder] = useState(null);
  const [popupLoading, setPopupLoading] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    fetchStats();
    fetchPanMap();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers(search);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const fetchStats = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await axios.get(`${API}/customer/stats/state-wise`, {
        withCredentials: true,
      });
      setStats(res.data.stats || []);
    } catch (err) {
      console.log(err);
      setError("Unable to load customer stats");
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async (searchTerm) => {
    try {
      setCustomersLoading(true);
      const res = await axios.get(`${API}/customer/unique`, {
        params: searchTerm ? { search: searchTerm } : {},
        withCredentials: true,
      });
      setCustomers(res.data.customers || []);
      setTotalUniqueCustomers(res.data.totalUniqueCustomers || 0);
      setCustomersError("");
    } catch (err) {
      console.log(err);
      setCustomersError("Unable to load customer list");
    } finally {
      setCustomersLoading(false);
    }
  };

  // Saare orders ek baar me laao aur orderId -> PAN ka map banao
  const fetchPanMap = async () => {
    try {
      const res = await axios.get(`${API}/order`, {
        params: { page: 1, limit: 100000, timeFilter: "all" },
        withCredentials: true,
      });
      const map = {};
      (res.data.orders || []).forEach((o) => {
        map[o.orderId] = o.customer?.panNumber || "";
      });
      setPanMap(map);
    } catch (err) {
      console.log(err); // PAN column bas "-" dikhayega, baaki page chalega
    }
  };

  // Row click: latest order (orderIds[0]) fetch karke popup kholo
  const openPopup = async (c) => {
    const latestOrderId = c.orderIds?.[0];
    if (!latestOrderId) return;

    setSelected(c);
    setPopupOrder(null);
    setPopupMessage("");
    setPopupLoading(true);

    try {
      const res = await axios.get(`${API}/order/${latestOrderId}`, {
        withCredentials: true,
      });
      const o = res.data.order;
      const cu = o.customer || {};
      setPopupOrder(o);
      setForm({
        name: cu.name || "",
        phone: cu.phone || "",
        alternatePhone: cu.alternatePhone || "",
        panNumber: cu.panNumber || "",
        state: cu.state || "",
        deliveryAddress: cu.deliveryAddress || "",
      });
    } catch (err) {
      setPopupMessage(err.response?.data?.message || "Unable to load order");
    } finally {
      setPopupLoading(false);
    }
  };

  const closePopup = () => {
    setSelected(null);
    setPopupOrder(null);
    setPopupMessage("");
  };

  // Save: seedha us order me customer update (PATCH /order/:orderId)
  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await axios.patch(
        `${API}/order/${popupOrder.orderId}`,
        { customer: { ...popupOrder.customer, ...form } },
        { withCredentials: true },
      );
      setPopupOrder(res.data.order);
      setPopupMessage("Customer details updated successfully.");
      fetchCustomers(search); // list refresh
      fetchStats(true); // state-wise chart refresh (bina spinner ke)
      fetchPanMap(); // PAN column refresh
      setTimeout(closePopup, 1200);
    } catch (err) {
      setPopupMessage(err.response?.data?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const totalCustomers = stats.reduce((sum, s) => sum + s.totalCustomers, 0);
  const totalOrders = stats.reduce((sum, s) => sum + s.totalOrders, 0);

  const sortedStats = stats
    .slice()
    .sort((a, b) => b.totalCustomers - a.totalCustomers);

  // Customers ko name se A-Z sort karo (bina naam wale sabse neeche)
  const sortedCustomers = [...customers].sort((a, b) => {
    const nameA = (a.name || "").trim();
    const nameB = (b.name || "").trim();
    if (!nameA && !nameB) return 0;
    if (!nameA) return 1;
    if (!nameB) return -1;
    return nameA.localeCompare(nameB, "en", { sensitivity: "base" });
  });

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
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-1">State-wise Customer Stats</h1>
      <p className="text-base-content/60 mb-6">
        Distribution of unique customers across states
      </p>

      {/* Summary stat strip */}
      <div className="stats shadow mb-8 w-full">
        <div className="stat">
          <div className="stat-title">Total Unique Customers</div>
          <div className="stat-value text-primary">{totalCustomers}</div>
        </div>
        <div className="stat">
          <div className="stat-title">Total Orders</div>
          <div className="stat-value text-secondary">{totalOrders}</div>
        </div>
        <div className="stat">
          <div className="stat-title">States Covered</div>
          <div className="stat-value">{stats.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
        {/* Pie Chart */}
        <div className="lg:col-span-3 bg-base-100 border border-base-300 rounded-box shadow-lg p-4">
          <ResponsiveContainer width="100%" height={420}>
            <PieChart>
              <Pie
                data={stats}
                dataKey="totalCustomers"
                nameKey="state"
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
                    key={entry.state}
                    fill={getColor(entry.state, index)}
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
            {sortedStats.map((s, index) => {
              const pct = totalCustomers
                ? ((s.totalCustomers / totalCustomers) * 100).toFixed(1)
                : 0;
              return (
                <div
                  key={s.state}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: getColor(s.state, index) }}
                    ></span>
                    <span className="truncate text-sm font-medium">
                      {s.state}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-semibold">
                      {s.totalCustomers}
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

      {/* Full table */}
      <div className="overflow-x-auto bg-base-100 border border-base-300 rounded-box shadow-lg mb-10">
        <table className="table">
          <thead>
            <tr>
              <th>State</th>
              <th>Unique Customers</th>
              <th>Total Orders</th>
              <th>Share</th>
            </tr>
          </thead>
          <tbody>
            {sortedStats.map((s) => {
              const pct = totalCustomers
                ? ((s.totalCustomers / totalCustomers) * 100).toFixed(1)
                : 0;
              return (
                <tr key={s.state}>
                  <td>{s.state}</td>
                  <td>{s.totalCustomers}</td>
                  <td>{s.totalOrders}</td>
                  <td>{pct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Unique customers — searchable list */}
      <h2 className="text-2xl font-bold mb-1">All Customers</h2>
      <p className="text-base-content/60 mb-4">
        {totalUniqueCustomers} unique customers derived from order history
      </p>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by name or phone..."
          className="input input-bordered w-full max-w-md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {customersError && (
        <div className="alert alert-error mb-4">
          <span>{customersError}</span>
        </div>
      )}

      {customersLoading ? (
        <div className="flex justify-center items-center h-40">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : customers.length === 0 ? (
        <div className="text-center text-base-content/50 py-16">
          No customers found.
        </div>
      ) : (
        <div className="overflow-x-auto bg-base-100 border border-base-300 rounded-box shadow-lg">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>PAN</th>
                <th>State</th>
                <th>Total Orders</th>
                <th>Last Order</th>
                <th>Delivery Address</th>
              </tr>
            </thead>
            <tbody>
              {sortedCustomers.map((c) => (
                <tr
                  key={c.phone + c.orderIds[0]}
                  className="hover cursor-pointer"
                  onClick={() => openPopup(c)}
                >
                  <td className="font-medium">{c.name || "-"}</td>
                  <td>{c.phone || "No phone"}</td>
                  <td>{panMap[c.orderIds?.[0]] || "-"}</td>
                  <td>{c.state || "Unknown"}</td>
                  <td>
                    <span className="badge badge-outline">
                      {c.totalOrders}
                    </span>
                  </td>
                  <td>{toDisplayDate(c.lastOrderDate)}</td>
                  <td className="max-w-xs truncate">
                    {c.deliveryAddress || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Customer edit popup */}
      {selected && (
        <div className="modal modal-open">
          <div className="modal-box w-11/12 max-w-3xl">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-xl">Customer Details</h3>
                {popupOrder && (
                  <p className="text-sm text-base-content/60">
                    Latest order: {popupOrder.orderId} ·{" "}
                    {popupOrder.product?.productName || "-"} ·{" "}
                    {toDisplayDate(popupOrder.createdAt)}
                  </p>
                )}
              </div>
              <button
                className="btn btn-sm btn-circle btn-ghost"
                onClick={closePopup}
              >
                ✕
              </button>
            </div>

            {popupLoading ? (
              <div className="flex justify-center py-10">
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : popupOrder ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {POPUP_FIELDS.map(([key, label]) => (
                    <div
                      key={key}
                      className={
                        key === "deliveryAddress" ? "md:col-span-2" : ""
                      }
                    >
                      <label className="label">{label}</label>
                      <input
                        type="text"
                        className="input input-bordered w-full"
                        value={form[key]}
                        onChange={(e) =>
                          setForm({ ...form, [key]: e.target.value })
                        }
                      />
                    </div>
                  ))}
                </div>

                {popupMessage && (
                  <div
                    className={`alert mt-4 ${
                      popupMessage.toLowerCase().includes("success")
                        ? "alert-success"
                        : "alert-error"
                    }`}
                  >
                    <span>{popupMessage}</span>
                  </div>
                )}

                <div className="modal-action">
                  <button
                    className="btn btn-outline"
                    onClick={() => navigate(`/orders/${popupOrder.orderId}`)}
                  >
                    Open Full Order
                  </button>
                  <button className="btn" onClick={closePopup}>
                    Close
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </>
            ) : (
              popupMessage && (
                <div className="alert alert-error">
                  <span>{popupMessage}</span>
                </div>
              )
            )}
          </div>
          <div className="modal-backdrop" onClick={closePopup}></div>
        </div>
      )}
    </div>
  );
};

export default CustomerStats;
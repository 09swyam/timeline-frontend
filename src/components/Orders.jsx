import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import OrderCard from "./OrderCard";

const Orders = () => {
  const navigate = useNavigate();

  const [ordersList, setOrdersList] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [orderSource, setOrderSource] = useState("");
  const [assignedKarigar, setAssignedKarigar] = useState("");
  const [timeFilter, setTimeFilter] = useState("currentMonth");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [karigarList, setKarigarList] = useState([]);

  const fetchKarigars = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/karigar`, {
        withCredentials: true,
      });

      setKarigarList(res.data.karigars);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchOrdersList = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/order`, {
        params: {
          page,
          limit,
          search,
          paymentStatus,
          orderSource,
          assignedKarigar,
          fromDate,
          toDate,
          timeFilter,
        },
        withCredentials: true,
      });

      setOrdersList(res.data.orders);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchKarigars();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrdersList();
    }, 400);

    return () => clearTimeout(timer);
  }, [
    page,
    search,
    paymentStatus,
    orderSource,
    assignedKarigar,
    fromDate,
    toDate,
    timeFilter,
  ]);

  return (
    <div className="min-h-screen bg-base-200 p-5">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold">Order Management</h1>
        <div className="flex gap-1.5">
          <button
            className="btn btn-primary"
            onClick={() => navigate("/orders/add")}
          >
            + Add Order
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate("/orders/add/misslaneous")}
          >
            + Add Miscellaneous Order
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-base-100 rounded-xl shadow-lg p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <input
            type="text"
            className="input input-bordered w-full"
            placeholder="Search Order / Customer / Phone"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="select select-bordered"
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Payment Status</option>
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Paid">Paid</option>
          </select>
          <select
            className="select select-bordered"
            value={orderSource}
            onChange={(e) => {
              setOrderSource(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Order Source</option>
            <option value="Offline">Offline</option>
            <option value="Shopify">Shopify</option>
          </select>
          <select
            className="select select-bordered"
            value={assignedKarigar}
            onChange={(e) => {
              setAssignedKarigar(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Karigars</option>

            {karigarList.map((karigar) => (
              <option key={karigar.karigarId} value={karigar.karigarId}>
                {karigar.name}
              </option>
            ))}
          </select>
          <select
            className="select select-bordered"
            value={timeFilter}
            onChange={(e) => {
              setTimeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="currentMonth">Current Month</option>
            <option value="all">All Orders</option>
          </select>
          <input
            type="date"
            className="input input-bordered"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
          <input
            type="date"
            className="input input-bordered"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
          />
          <button
            className="btn btn-outline"
            onClick={() => {
              setSearch("");
              setPaymentStatus("");
              setOrderSource("");
              setAssignedKarigar("");
              setTimeFilter("currentMonth");
              setFromDate("");
              setToDate("");
              setPage(1);
            }}
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Orders */}
      {ordersList.length === 0 ? (
        <div className="flex justify-center items-center h-60">
          <h2 className="text-2xl font-semibold text-gray-500">
            No Orders Found
          </h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {ordersList.map((order) => (
            <OrderCard key={order.orderId} order={order} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center mt-8">
          <div className="join">
            <button
              className="join-item btn"
              disabled={page === 1}
              onClick={() => setPage((prev) => prev - 1)}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i + 1}
                className={`join-item btn ${
                  page === i + 1 ? "btn-primary" : ""
                }`}
                onClick={() => setPage(i + 1)}
              >
                {i + 1}
              </button>
            ))}
            <button
              className="join-item btn"
              disabled={page === totalPages}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;

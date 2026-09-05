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

  // ---------------------------------------------------------
  // Default Date Range = Last 3 Months
  // ---------------------------------------------------------

  const getThreeMonthsAgo = () => {
    const date = new Date();
    date.setMonth(date.getMonth() - 3);

    return date.toISOString().split("T")[0];
  };

  const getToday = () => {
    return new Date().toISOString().split("T")[0];
  };

  const [timeFilter, setTimeFilter] = useState("");

  const [fromDate, setFromDate] = useState(
    getThreeMonthsAgo()
  );

  const [toDate, setToDate] = useState(
    getToday()
  );

  const [karigarList, setKarigarList] = useState([]);

  // ---------------------------------------------------------
  // Fetch Karigars
  // ---------------------------------------------------------

  const fetchKarigars = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/karigar`,
        {
          withCredentials: true,
        }
      );

      setKarigarList(res.data.karigars || []);
    } catch (err) {
      console.log(err);
    }
  };

  // ---------------------------------------------------------
  // Fetch Orders
  // ---------------------------------------------------------

  const fetchOrdersList = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/order`,
        {
          params: {
            page,
            limit,
            search,
            paymentStatus,
            orderSource,
            assignedKarigar,

            // Custom date range
            fromDate,
            toDate,

            // Empty because fromDate/toDate
            // will take priority in backend
            timeFilter,
          },

          withCredentials: true,
        }
      );

      setOrdersList(res.data.orders || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      console.log(err);
    }
  };

  // ---------------------------------------------------------
  // Initial Karigar Fetch
  // ---------------------------------------------------------

  useEffect(() => {
    fetchKarigars();
  }, []);

  // ---------------------------------------------------------
  // Fetch Orders when filters change
  // ---------------------------------------------------------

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

  // ---------------------------------------------------------
  // Reset Filters
  // ---------------------------------------------------------

  const resetFilters = () => {
    setSearch("");
    setPaymentStatus("");
    setOrderSource("");
    setAssignedKarigar("");

    // Reset to last 3 months
    setTimeFilter("");
    setFromDate(getThreeMonthsAgo());
    setToDate(getToday());

    setPage(1);
  };

  // ---------------------------------------------------------
  // Render
  // ---------------------------------------------------------

  return (
    <div className="min-h-screen bg-base-200 p-5">

      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">

        <h1 className="text-3xl font-bold">
          Order Management
        </h1>

        <div className="flex gap-1.5">

          <button
            className="btn btn-primary"
            onClick={() => navigate("/orders/add")}
          >
            + Add Order
          </button>

          <button
            className="btn btn-primary"
            onClick={() =>
              navigate("/orders/add/misslaneous")
            }
          >
            + Add Miscellaneous Order
          </button>

        </div>
      </div>

      {/* =====================================================
          FILTERS
      ====================================================== */}

      <div className="bg-base-100 rounded-xl shadow-lg p-5 mb-6">

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">

          {/* Search */}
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

          {/* Payment Status */}
          <select
            className="select select-bordered w-full"
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              Payment Status
            </option>

            <option value="Pending">
              Pending
            </option>

            <option value="Partial">
              Partial
            </option>

            <option value="Paid">
              Paid
            </option>
          </select>

          {/* Order Source */}
          <select
            className="select select-bordered w-full"
            value={orderSource}
            onChange={(e) => {
              setOrderSource(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              Order Source
            </option>

            <option value="Offline">
              Offline
            </option>

            <option value="Shopify">
              Shopify
            </option>
          </select>

          {/* Karigar */}
          <select
            className="select select-bordered w-full"
            value={assignedKarigar}
            onChange={(e) => {
              setAssignedKarigar(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              All Karigars
            </option>

            {karigarList.map((karigar) => (
              <option
                key={karigar.karigarId}
                value={karigar.karigarId}
              >
                {karigar.name}
              </option>
            ))}
          </select>

          {/* Time Filter */}
          <select
            className="select select-bordered w-full"
            value={timeFilter}
            onChange={(e) => {
              const value = e.target.value;

              setTimeFilter(value);
              setPage(1);

              // Current Month
              if (value === "currentMonth") {
                const now = new Date();

                const firstDay = new Date(
                  now.getFullYear(),
                  now.getMonth(),
                  1
                );

                setFromDate(
                  firstDay.toISOString().split("T")[0]
                );

                setToDate(getToday());
              }

              // Last 3 Months
              if (value === "lastThreeMonths") {
                setFromDate(getThreeMonthsAgo());
                setToDate(getToday());
              }

              // All Orders
              if (value === "all") {
                setFromDate("");
                setToDate("");
              }
            }}
          >
            <option value="lastThreeMonths">
              Last 3 Months
            </option>

            <option value="currentMonth">
              Current Month
            </option>

            <option value="all">
              All Orders
            </option>
          </select>

          {/* From Date */}
          <input
            type="date"
            className="input input-bordered w-full"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setTimeFilter("");
              setPage(1);
            }}
          />

          {/* To Date */}
          <input
            type="date"
            className="input input-bordered w-full"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setTimeFilter("");
              setPage(1);
            }}
          />

          {/* Reset */}
          <button
            className="btn btn-outline w-full"
            onClick={resetFilters}
          >
            Reset Filters
          </button>

        </div>
      </div>

      {/* =====================================================
          ORDERS
      ====================================================== */}

      {ordersList.length === 0 ? (

        <div className="flex justify-center items-center h-60">

          <h2 className="text-2xl font-semibold text-gray-500">
            No Orders Found
          </h2>

        </div>

      ) : (

        /*
         * 5 CARDS IN ONE ROW ON XL SCREENS
         *
         * xl:grid-cols-5 = 5 cards
         * lg:grid-cols-4 = 4 cards
         * md:grid-cols-2 = 2 cards
         * mobile = 1 card
         */

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

          {ordersList.map((order) => (

            <OrderCard
              key={order.orderId}
              order={order}
            />

          ))}

        </div>
      )}

      {/* =====================================================
          PAGINATION
      ====================================================== */}

      {totalPages > 1 && (

        <div className="flex justify-center mt-8">

          <div className="join">

            {/* Previous */}
            <button
              className="join-item btn"
              disabled={page === 1}
              onClick={() =>
                setPage((prev) => prev - 1)
              }
            >
              Previous
            </button>

            {/* Page Numbers */}
            {Array.from(
              { length: totalPages },
              (_, i) => (
                <button
                  key={i + 1}
                  className={`join-item btn ${
                    page === i + 1
                      ? "btn-primary"
                      : ""
                  }`}
                  onClick={() =>
                    setPage(i + 1)
                  }
                >
                  {i + 1}
                </button>
              )
            )}

            {/* Next */}
            <button
              className="join-item btn"
              disabled={page === totalPages}
              onClick={() =>
                setPage((prev) => prev + 1)
              }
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
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/dashboard`,
        {
          withCredentials: true,
        }
      );

      setDashboard(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (!dashboard) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  const data = dashboard.dashboard;

  return (
    <div className="min-h-screen bg-base-200 p-6">
      {/* Dashboard Heading */}
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Total Orders */}
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Total Orders</div>
          <div className="stat-value text-primary">
            {data.totalOrders}
          </div>
        </div>

        {/* Offline Orders */}
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Offline Orders</div>
          <div className="stat-value">
            {data.offlineOrders}
          </div>
        </div>

        {/* Shopify Orders */}
        {/*
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Shopify Orders</div>
          <div className="stat-value">
            {data.shopifyOrders}
          </div>
        </div>
        */}

        {/* Pending Payments */}
        {/*
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Pending Payments</div>
          <div className="stat-value text-warning">
            {data.pendingPayments}
          </div>
        </div>
        */}

        {/* Completed Payments */}
        {/*
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Completed Payments</div>
          <div className="stat-value text-success">
            {data.completedPayments}
          </div>
        </div>
        */}

        {/* Revenue */}
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Revenue</div>
          <div className="stat-value">
            ₹{(data.totalRevenue * 1.03).toLocaleString()}
          </div>
        </div>

        {/* Advance Received */}
        {/*
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Advance Received</div>
          <div className="stat-value">
            ₹{data.advanceReceived.toLocaleString()}
          </div>
        </div>
        */}

        {/* Amount Pending */}
        {/*
        <div className="stat bg-base-100 rounded-xl shadow">
          <div className="stat-title">Amount Pending</div>
          <div className="stat-value">
            ₹
            {(
              data.totalRevenue - data.advanceReceived
            ).toLocaleString()}
          </div>
        </div>
        */}
      </div>

      {/* Recent Orders */}
      <div className="mt-10">
        <h2 className="text-2xl font-bold mb-6">
          Recent Orders
        </h2>

        <div className="space-y-6">
          {dashboard.recentOrders.map((order) => (
            <div
              key={order.orderId}
              onClick={() =>
                navigate(`/orders/${order.orderId}`)
              }
              className="bg-base-100 rounded-2xl shadow-md border border-base-300 overflow-hidden cursor-pointer"
            >
              {/* Order Details */}
              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-6">
                  {/* Order ID */}
                  <div>
                    <p className="text-sm text-gray-500">
                      Order ID
                    </p>

                    <p className="font-semibold break-all">
                      {order.orderId}
                    </p>
                  </div>

                  {/* Customer */}
                  <div>
                    <p className="text-sm text-gray-500">
                      Customer
                    </p>

                    <p className="font-semibold">
                      {order.customer.name}
                    </p>
                  </div>

                  {/* Phone */}
                  <div>
                    <p className="text-sm text-gray-500">
                      Phone
                    </p>

                    <p className="font-semibold">
                      {order.customer.phone}
                    </p>
                  </div>

                  {/* Product */}
                  <div>
                    <p className="text-sm text-gray-500">
                      Product
                    </p>

                    <p className="font-semibold">
                      {order.product.productName}
                    </p>
                  </div>

                  {/* Amount */}
                  <div>
                    <p className="text-sm text-gray-500">
                      Amount
                    </p>

                    <p className="font-semibold">
                      ₹
                      {order.totalAmount.toLocaleString()}
                    </p>
                  </div>

                  {/* Payment Status */}
                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      Payment Status
                    </p>

                    <div
                      className={`badge badge-lg ${
                        order.paymentStatus === "Paid"
                          ? "badge-success"
                          : order.paymentStatus === "Partial"
                            ? "badge-warning"
                            : "badge-error"
                      }`}
                    >
                      {order.paymentStatus}
                    </div>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-base-300"></div>

              {/* Production Timeline */}
              <div className="bg-base-200 px-6 py-5">
                {/* Timeline Width Control */}
                <div className="max-w-5xl mx-auto">
                  <h3 className="font-semibold mb-5">
                    Production Timeline
                  </h3>

                  <div className="overflow-x-auto">
                    <ul className="steps steps-horizontal w-full">
                      {order.timeline.map((stage) => (
                        <li
                          key={stage.stageCode}
                          className={`step ${
                            stage.status === "Completed"
                              ? "step-success"
                              : stage.status === "In Progress"
                                ? "step-warning"
                                : ""
                          }`}
                        >
                          {stage.stageCode}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
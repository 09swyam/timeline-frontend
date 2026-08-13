import { useNavigate } from "react-router-dom";

const OrderCard = ({ order }) => {
  const navigate = useNavigate();

  const currentStage =
    order.timeline?.find((stage) => stage.status === "In Progress") ||
    order.timeline?.find((stage) => stage.status === "Pending") ||
    order.timeline?.[order.timeline.length - 1];

  return (
    <div className="card bg-base-100 border border-base-300 shadow-md hover:shadow-xl transition-all duration-300">
      <div className="card-body">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="card-title text-xl">{order.orderId}</h2>

            <p className="text-sm opacity-70">{order.orderSource}</p>
          </div>

          <div
            className={`badge ${
              order.paymentStatus === "Paid"
                ? "badge-success"
                : order.paymentStatus === "Partially Paid"
                  ? "badge-warning"
                  : "badge-error"
            }`}
          >
            {order.paymentStatus}
          </div>
        </div>

        <div className="divider my-1"></div>

        <div className="space-y-2 text-sm">
          <p>
            <span className="font-semibold">Customer :</span>{" "}
            {order.customer.name}
          </p>

          <p>
            <span className="font-semibold">Product :</span>{" "}
            {order.product.productName}
          </p>

          <p>
            <span className="font-semibold">Karigar :</span>{" "}
            {order.assignedKarigar || "Not Assigned"}
          </p>

          <p>
            <span className="font-semibold">Created :</span>{" "}
            {order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "-"}
          </p>

          <p>
            <span className="font-semibold">Delivery :</span>{" "}
            {order.expectedDeliveryDate
              ? new Date(order.expectedDeliveryDate).toLocaleDateString(
                  "en-IN",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  },
                )
              : "-"}
          </p>

          <p>
            <span className="font-semibold">Current Stage :</span>{" "}
            {currentStage?.stageName || "Not Started"}
          </p>
        </div>

        <div className="card-actions justify-end mt-4">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/invoice/${order.orderId}`)}
          >
            Get Invoice
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/orders/${order.orderId}`)}
          >
            View
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;

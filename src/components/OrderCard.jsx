import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const OrderCard = ({ order }) => {
  const navigate = useNavigate();

  // Local state, because `order` here is a prop and can't be changed directly
  const [completed] = useState(order.completed === true);

  // Delete confirmation popup
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const currentStage =
    order.timeline?.find((stage) => stage.status === "In Progress") ||
    order.timeline?.find((stage) => stage.status === "Pending") ||
    order.timeline?.[order.timeline.length - 1];

  // Close popup with the Esc key
  useEffect(() => {
    if (!showDeleteModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !deleting) setShowDeleteModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showDeleteModal, deleting]);

  const handleDelete = async () => {
    try {
      setDeleting(true);

      const res = await axios.delete(
        `${import.meta.env.VITE_API_URL}/order/${order.orderId}`,
        {
          withCredentials: true,
        },
      );

      if (res.data.success) {
        setShowDeleteModal(false);
        alert("Order deleted successfully");

        // page refresh karke updated orders show karne ke liye
        window.location.reload();
      }
    } catch (error) {
      console.error("Error deleting order:", error);

      alert(error.response?.data?.message || "Failed to delete order");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="card bg-base-100 border border-base-300 shadow-md hover:shadow-xl transition-all duration-300">
      <div className="card-body">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="card-title text-xl">{order.orderId}</h2>

            <p className="text-sm opacity-70">{order.orderSource}</p>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div
              className={`badge ${
                completed ? "badge-success" : "badge-warning"
              }`}
            >
              {completed ? "Completed" : "In Progress"}
            </div>
            {order.readyMade && (
              <div className="badge badge-info badge-sm">Ready-made</div>
            )}
          </div>
        </div>

        <div className="divider my-1"></div>

        <div className="space-y-2 text-sm">
          {order.invoice?.[0]?.invoiceNumber && (
            <p>
              <span className="font-semibold">Invoice Number :</span>{" "}
              {order.invoice[0].invoiceNumber}
            </p>
          )}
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
          {!order.misslaneous && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/invoice/${order.orderId}`)}
            >
              Get Invoice
            </button>
          )}
          {order.misslaneous && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/invoiceMisslaneous/${order.orderId}`)}
            >
              Get Invoice
            </button>
          )}
          {!order.readyMade && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/labourBill/${order.orderId}`)}
            >
              Create Labour Bill
            </button>
          )}
          {!order.readyMade && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/materialIssue/${order.orderId}`)}
            >
              Material Issue Memo
            </button>
          )}
          {!order.readyMade && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/karigarChitthi/${order.orderId}`)}
            >
              Karigar Chitthi
            </button>
          )}
          {!order.readyMade && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/labourBillAndMemo/${order.orderId}`)}
            >
              Labour Bill + Memo
            </button>
          )}
          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/orders/${order.orderId}`)}
          >
            View
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowDeleteModal(true)}
          >
            Delete Order
          </button>
        </div>
      </div>

      {/* DELETE CONFIRMATION POPUP (rendered on document.body so it is always centered) */}
      {showDeleteModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
            onClick={() => !deleting && setShowDeleteModal(false)}
          >
            <div
              className="bg-base-100 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              {/* Warning icon */}
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-error/10">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8 text-error"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                  />
                </svg>
              </div>

              <h3 className="text-xl font-bold">Delete this order?</h3>

              <p className="mt-2 text-sm opacity-70">
                <span className="font-semibold">{order.orderId}</span>
                {order.customer?.name ? ` (${order.customer.name})` : ""} will
                be permanently deleted. This cannot be undone.
              </p>

              {order.readyMade && (
                <p className="mt-2 text-xs text-info">
                  Its stock entry (if completed) will be returned to inventory.
                </p>
              )}

              <div className="mt-6 flex gap-3">
                <button
                  className="btn btn-outline flex-1"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-error flex-1 text-white"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? (
                    <span className="loading loading-spinner loading-sm"></span>
                  ) : (
                    "Yes, Delete"
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default OrderCard;
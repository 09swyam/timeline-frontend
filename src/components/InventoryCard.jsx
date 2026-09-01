import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const InventoryCard = ({ inventoryItem, onDelete }) => {
  const navigate = useNavigate();

  const [deleteLoading, setDeleteLoading] = useState(false);

  // Calculate total quantity from purchase details
  const totalQuantity =
    inventoryItem.purchaseDetails?.reduce(
      (total, purchase) =>
        total + Number(purchase.quantity || 0),
      0
    ) || 0;

  // ==================== DELETE INVENTORY ====================

  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${inventoryItem.itemName}"?`
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setDeleteLoading(true);

      const res = await axios.delete(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryItem._id}`,
        {
          withCredentials: true,
        }
      );

      alert(
        res.data.message ||
          "Inventory item deleted successfully"
      );

      // Tell parent to remove deleted card
      if (onDelete) {
        onDelete(inventoryItem._id);
      }
    } catch (err) {
      console.error("Delete inventory error:", err);

      alert(
        err.response?.data?.error ||
          err.response?.data?.Error ||
          "Failed to delete inventory item"
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="card bg-base-100 shadow-md border border-base-300">
      <div className="card-body">

        {/* Item Name */}
        <div>
          <h2 className="card-title">
            {inventoryItem.itemName}
          </h2>

          <p className="text-sm opacity-70">
            Unit: {inventoryItem.unit}
          </p>
        </div>

        <div className="divider my-2"></div>

        {/* Total Quantity */}
        <p className="text-lg">
          <span className="font-semibold">
            Total Quantity:
          </span>{" "}

          <span className="font-bold">
            {totalQuantity.toFixed(3)}
          </span>{" "}

          {inventoryItem.unit}
        </p>

        {/* Buttons */}
        <div className="card-actions justify-end mt-3">

          {/* View */}
          <button
            className="btn btn-primary btn-sm"
            onClick={() =>
              navigate(
                `/inventory/${inventoryItem._id}`
              )
            }
            disabled={deleteLoading}
          >
            View
          </button>

          {/* Delete */}
          <button
            className="btn btn-error btn-sm"
            onClick={handleDelete}
            disabled={deleteLoading}
          >
            {deleteLoading ? "Deleting..." : "Delete"}
          </button>

        </div>

      </div>
    </div>
  );
};

export default InventoryCard;
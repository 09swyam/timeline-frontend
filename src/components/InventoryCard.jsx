import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const InventoryCard = ({ inventoryItem }) => {
  const navigate = useNavigate();

  const [quantity, setQuantity] = useState(inventoryItem.quantity);
  const [actionQuantity, setActionQuantity] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAction = async (action) => {
    const amount = Number(actionQuantity);

    // Validate quantity
    if (!amount || amount <= 0) {
      alert("Please enter a valid quantity");
      return;
    }

    // Prevent deducting more than available
    if (action === "Deduct" && amount > quantity) {
      alert("Insufficient inventory quantity");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.patch(
        `${import.meta.env.VITE_API_URL}/inventory/${action}/${inventoryItem._id}`,
        {
          quantity: amount,
        },
        {
          withCredentials: true,
        }
      );

      console.log("Inventory response:", response.data);

      // Update quantity on UI
      setQuantity(response.data.inventory.quantity);

      // Clear input
      setActionQuantity("");

    } catch (error) {
      console.error("Inventory update error:", error);

      alert(
        error.response?.data?.message ||
        error.response?.data?.Error ||
        error.message ||
        "Failed to update inventory"
      );
    } finally {
      setLoading(false);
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

        {/* Current Quantity */}
        <p className="text-lg">
          <span className="font-semibold">
            Quantity:
          </span>{" "}
          <span className="font-bold">
            {quantity}
          </span>{" "}
          {inventoryItem.unit}
        </p>

        {/* Quantity Input */}
        <input
          type="number"
          min="1"
          value={actionQuantity}
          onChange={(e) => setActionQuantity(e.target.value)}
          placeholder={`Enter quantity in ${inventoryItem.unit}`}
          className="input input-bordered w-full mt-2"
          disabled={loading}
        />

        {/* Add / Deduct */}
        <div className="flex gap-2 mt-3">

          <button
            className="btn btn-success flex-1"
            onClick={() => handleAction("Add")}
            disabled={loading}
          >
            {loading ? "Updating..." : "Add"}
          </button>

          <button
            className="btn btn-error flex-1"
            onClick={() => handleAction("Deduct")}
            disabled={loading}
          >
            {loading ? "Updating..." : "Deduct"}
          </button>

        </div>

        {/* View */}
        <div className="card-actions justify-end mt-2">

          <button
            className="btn btn-primary btn-sm"
            onClick={() =>
              navigate(`/inventory/${inventoryItem._id}`)
            }
          >
            View
          </button>

        </div>

      </div>
    </div>
  );
};

export default InventoryCard;
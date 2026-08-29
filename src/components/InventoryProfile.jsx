import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const InventoryProfile = () => {
  const { inventoryId } = useParams();
  const navigate = useNavigate();

  const [inventory, setInventory] = useState(null);

  const [itemName, setItemName] = useState("");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("");

  const [message, setMessage] = useState("");

  // ==================== FETCH INVENTORY ====================

  const fetchInventory = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryId}`,
        {
          withCredentials: true,
        }
      );

      setInventory(res.data.inventory);
      setItemName(res.data.inventory.itemName || "");
      setUnit(res.data.inventory.unit || "");
      setQuantity(res.data.inventory.quantity || 0);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [inventoryId]);

  // ==================== UPDATE INVENTORY ====================

  const handleUpdate = async () => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryId}`,
        {
          itemName,
          unit,
          quantity,
        },
        {
          withCredentials: true,
        }
      );

      setInventory(res.data.inventory);
      setMessage(res.data.message);

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);

      setMessage(
        err.response?.data?.Error || "Something went wrong"
      );
    }
  };

  // ==================== LOADING ====================

  if (!inventory) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  // ==================== UI ====================

  return (
    <div className="flex justify-center items-center min-h-screen p-5">
      <div className="w-full max-w-md">
        <fieldset className="fieldset bg-base-200 border border-base-300 rounded-box p-6">

          <legend className="fieldset-legend text-2xl font-semibold mx-auto mb-4">
            Inventory Profile
          </legend>

          {/* Inventory ID */}

          <label className="label font-medium">
            Inventory ID
          </label>

          <input
            type="text"
            className="input input-bordered w-full"
            value={inventory._id}
            disabled
          />

          {/* Item Name */}

          <label className="label font-medium mt-3">
            Item Name
          </label>

          <input
            type="text"
            className="input input-bordered w-full"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
          />

          {/* Unit */}

          <label className="label font-medium mt-3">
            Unit
          </label>

          <input
            type="text"
            className="input input-bordered w-full"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />

          {/* Quantity */}

          <label className="label font-medium mt-3">
            Quantity
          </label>

          <input
            type="number"
            className="input input-bordered w-full"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <label className="label font-medium mt-3">
            Date
          </label>

          <input
            type="date"
            className="input input-bordered w-full"
            onChange={(e) => setQuantity(e.target.value)}
          />

          {/* Message */}

          {message && (
            <div
              className={`alert mt-5 ${
                message.toLowerCase().includes("success")
                  ? "alert-success"
                  : "alert-error"
              }`}
            >
              <span>{message}</span>
            </div>
          )}

          {/* Buttons */}

          <div className="flex flex-col sm:flex-row gap-3 mt-6">

            <button
              className="btn btn-primary flex-1"
              onClick={handleUpdate}
            >
              Update
            </button>

            <button
              className="btn btn-outline flex-1"
              onClick={() => navigate("/inventory")}
            >
              Back to List
            </button>

          </div>

        </fieldset>
      </div>
    </div>
  );
};

export default InventoryProfile;
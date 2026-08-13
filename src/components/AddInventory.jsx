import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const AddInventory = () => {
  const navigate = useNavigate();

  const [itemName, setItemName] = useState("");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState("");

  const handleAddInventory = async () => {
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/inventory`,
        {
          itemName,
          unit,
          quantity,
        },
        {
          withCredentials: true,
        }
      );

      setMessage(res.data.message);

      setTimeout(() => {
        navigate("/inventory");
      }, 1500);
    } catch (err) {
      console.log(err);
      setMessage(err.response?.data?.Error || "Something went wrong");
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-base-200 flex justify-center items-center px-4 py-8">
      <fieldset className="fieldset bg-base-100 border border-base-300 rounded-2xl w-full max-w-md p-6 md:p-8 shadow-xl">

        <legend className="fieldset-legend text-2xl font-semibold mx-auto mb-4">
          Add Inventory
        </legend>

        <label className="label font-medium">
            Item Name
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Item Name"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Unit
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Enter Unit"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Quantity
        </label>

        <input
          type="number"
          className="input input-bordered w-full"
          placeholder="Enter Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />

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

        <div className="flex flex-col sm:flex-row gap-3 mt-6">

          <button
            className="btn btn-primary flex-1"
            onClick={handleAddInventory}
          >
            Add Inventory
          </button>

          <button
            className="btn btn-outline flex-1"
            onClick={() => navigate("/inventory")}
          >
            Cancel
          </button>

        </div>

      </fieldset>
    </div>
  );
};

export default AddInventory;
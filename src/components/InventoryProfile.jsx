import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const InventoryProfile = () => {
  const { inventoryId } = useParams();
  const navigate = useNavigate();

  const [inventory, setInventory] = useState(null);

  const [itemName, setItemName] = useState("");
  const [unit, setUnit] = useState("");

  const [message, setMessage] = useState("");

  // ==================== ADD ENTRY STATES ====================

  const [showEntryForm, setShowEntryForm] = useState(false);

  const [entryDate, setEntryDate] = useState("");
  const [entryQuantity, setEntryQuantity] = useState("");
  const [entryRate, setEntryRate] = useState("");

  const [entryLoading, setEntryLoading] = useState(false);

  // ==================== DELETE STATE ====================

  const [deleteLoading, setDeleteLoading] = useState(null);

  // ==================== FETCH INVENTORY ====================

  const fetchInventory = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryId}`,
        {
          withCredentials: true,
        }
      );

      const data = res.data.inventory;

      setInventory(data);
      setItemName(data.itemName || "");
      setUnit(data.unit || "");
    } catch (err) {
      console.log(err);

      setMessage(
        err.response?.data?.error ||
          err.response?.data?.Error ||
          "Failed to fetch inventory"
      );
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [inventoryId]);

  // ==================== PURCHASE DETAILS ====================

  const purchaseDetails = inventory?.purchaseDetails || [];

  // ==================== TOTAL QUANTITY ====================

  const totalQuantity = purchaseDetails.reduce(
    (total, purchase) =>
      total + Number(purchase.quantity || 0),
    0
  );

  // ==================== TOTAL VALUE ====================

  const totalValue = purchaseDetails.reduce(
    (total, purchase) => {
      const quantity = Number(purchase.quantity || 0);
      const rate = Number(purchase.rate || 0);

      return total + quantity * rate;
    },
    0
  );

  // ==================== CLOSING RATE ====================

  const closingRate =
    totalQuantity > 0
      ? totalValue / totalQuantity
      : 0;

  // ==================== UPDATE INVENTORY ====================

  const handleUpdate = async () => {
    try {
      if (!itemName.trim() || !unit.trim()) {
        setMessage("Item name and unit are required");
        return;
      }

      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryId}`,
        {
          itemName: itemName.trim(),
          unit: unit.trim(),
        },
        {
          withCredentials: true,
        }
      );

      setInventory(res.data.inventory);

      setMessage(
        res.data.message ||
          "Inventory updated successfully"
      );

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);

      setMessage(
        err.response?.data?.error ||
          err.response?.data?.Error ||
          "Something went wrong"
      );
    }
  };

  // ==================== ADD PURCHASE ENTRY ====================

  const handleAddEntry = async () => {
    try {
      if (
        !entryQuantity ||
        Number(entryQuantity) <= 0
      ) {
        setMessage("Please enter a valid quantity");
        return;
      }

      if (
        entryRate === "" ||
        Number(entryRate) < 0
      ) {
        setMessage("Please enter a valid rate");
        return;
      }

      setEntryLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryId}/purchase`,
        {
          date: entryDate
            ? new Date(entryDate)
            : new Date(),

          quantity: Number(entryQuantity),

          rate: Number(entryRate),
        },
        {
          withCredentials: true,
        }
      );

      setInventory(res.data.inventory);

      // Clear form
      setEntryDate("");
      setEntryQuantity("");
      setEntryRate("");

      // Close modal
      setShowEntryForm(false);

      setMessage(
        res.data.message ||
          "Purchase entry added successfully"
      );

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);

      setMessage(
        err.response?.data?.error ||
          err.response?.data?.Error ||
          "Failed to add purchase entry"
      );
    } finally {
      setEntryLoading(false);
    }
  };

  // ==================== DELETE PURCHASE ENTRY ====================

  const handleDeleteEntry = async (purchaseId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this purchase entry?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setDeleteLoading(purchaseId);

      const res = await axios.delete(
        `${import.meta.env.VITE_API_URL}/inventory/${inventoryId}/purchase/${purchaseId}`,
        {
          withCredentials: true,
        }
      );

      // Update inventory immediately
      setInventory(res.data.inventory);

      setMessage(
        res.data.message ||
          "Purchase entry deleted successfully"
      );

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);

      setMessage(
        err.response?.data?.error ||
          err.response?.data?.Error ||
          "Failed to delete purchase entry"
      );
    } finally {
      setDeleteLoading(null);
    }
  };

  // ==================== FORMAT DATE ====================

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // ==================== SORT PURCHASE ENTRIES ====================

  // Latest date will appear at the top
  const sortedPurchaseDetails = [...purchaseDetails].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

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
    <div className="min-h-screen bg-base-200 p-4 md:p-8">

      <div className="max-w-6xl mx-auto">

        {/* ==================== TOP CARD ==================== */}

        <div className="bg-base-100 rounded-xl shadow-md border border-base-300 p-5 mb-5">

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">

            <div>

              <p className="text-sm opacity-60">
                Inventory ID
              </p>

              <p className="font-medium break-all">
                {inventory._id}
              </p>

            </div>

            <div className="flex gap-3">

              <button
                className="btn btn-primary btn-sm"
                onClick={handleUpdate}
              >
                Update
              </button>

              <button
                className="btn btn-outline btn-sm"
                onClick={() => navigate("/inventory")}
              >
                Back to List
              </button>

            </div>

          </div>

          {/* ==================== ITEM DETAILS ==================== */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">

            <div>

              <label className="label font-medium">
                Item Name
              </label>

              <input
                type="text"
                className="input input-bordered w-full"
                value={itemName}
                onChange={(e) =>
                  setItemName(e.target.value)
                }
              />

            </div>

            <div>

              <label className="label font-medium">
                Unit
              </label>

              <input
                type="text"
                className="input input-bordered w-full"
                value={unit}
                onChange={(e) =>
                  setUnit(e.target.value)
                }
              />

            </div>

          </div>

        </div>

        {/* ==================== STOCK STATEMENT ==================== */}

        <div className="bg-base-100 rounded-xl shadow-md border border-base-300 overflow-hidden">

          {/* ==================== TABLE HEADER ==================== */}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 border-b border-base-300">

            <div>

              <h2 className="text-xl font-semibold">
                Stock Statement
              </h2>

              <p className="text-sm opacity-60">
                Purchase history and closing balance
              </p>

            </div>

            <button
              className="btn btn-primary"
              onClick={() => setShowEntryForm(true)}
            >
              + Add Entry
            </button>

          </div>

          {/* ==================== TABLE ==================== */}

          <div className="overflow-x-auto">

            <table className="table w-full">

              <thead>

                <tr className="border-b-0">

                  <th
                    rowSpan="2"
                    className="text-left text-base"
                  >
                    Particulars
                  </th>

                  <th
                    colSpan="3"
                    className="text-center text-base"
                  >
                    Closing Balance
                  </th>

                  <th
                    rowSpan="2"
                    className="text-center text-base"
                  >
                    Action
                  </th>

                </tr>

                <tr className="border-b-2 border-base-300">

                  <th className="text-right">
                    Quantity
                  </th>

                  <th className="text-right">
                    Rate
                  </th>

                  <th className="text-right">
                    Value
                  </th>

                </tr>

              </thead>

              <tbody>

                {/* ==================== CLOSING BALANCE ==================== */}

                <tr className="font-semibold bg-base-200">

                  <td className="text-left">
                    {itemName}
                  </td>

                  <td className="text-right whitespace-nowrap">
                    {totalQuantity.toFixed(3)}{" "}
                    {unit}
                  </td>

                  <td className="text-right">
                    {closingRate.toFixed(2)}
                  </td>

                  <td className="text-right">
                    {totalValue.toFixed(2)}
                  </td>

                  <td className="text-center">
                    -
                  </td>

                </tr>

                {/* ==================== PURCHASE ENTRIES ==================== */}

                {sortedPurchaseDetails.length > 0 ? (

                  sortedPurchaseDetails.map(
                    (purchase, index) => {

                      const quantity = Number(
                        purchase.quantity || 0
                      );

                      const rate = Number(
                        purchase.rate || 0
                      );

                      const value =
                        quantity * rate;

                      return (
                        <tr
                          key={
                            purchase._id ||
                            index
                          }
                        >

                          <td className="pl-8">
                            {/* {formatDate(
                              purchase.date
                            )} */}
                            {purchase.reference || formatDate(
                              purchase.date
                            ) }
                          </td>

                          <td className="text-right whitespace-nowrap">
                            {quantity.toFixed(3)}{" "}
                            {unit}
                          </td>

                          <td className="text-right">
                            {rate.toFixed(2)}
                          </td>

                          <td className="text-right">
                            {value.toFixed(2)}
                          </td>

                          <td className="text-center">

                            <button
                              className="btn btn-error btn-sm"
                              onClick={() =>
                                handleDeleteEntry(
                                  purchase._id
                                )
                              }
                              disabled={
                                deleteLoading ===
                                purchase._id
                              }
                            >
                              {deleteLoading ===
                              purchase._id
                                ? "Deleting..."
                                : "Delete"}
                            </button>

                          </td>

                        </tr>
                      );
                    }
                  )

                ) : (

                  <tr>

                    <td
                      colSpan="5"
                      className="text-center py-10 opacity-60"
                    >

                      No purchase entries found.

                      <br />

                      <button
                        className="btn btn-primary btn-sm mt-3"
                        onClick={() =>
                          setShowEntryForm(true)
                        }
                      >
                        Add First Entry
                      </button>

                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </div>

        {/* ==================== MESSAGE ==================== */}

        {message && (

          <div
            className={`alert mt-5 ${
              message
                .toLowerCase()
                .includes("success")
                ? "alert-success"
                : "alert-error"
            }`}
          >

            <span>
              {message}
            </span>

          </div>

        )}

      </div>

      {/* ==================== ADD ENTRY MODAL ==================== */}

      {showEntryForm && (

        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">

          <div className="bg-base-100 rounded-2xl shadow-xl w-full max-w-md p-6">

            {/* Modal Header */}

            <div className="flex items-center justify-between mb-5">

              <div>

                <h2 className="text-xl font-semibold">
                  Add Purchase Entry
                </h2>

                <p className="text-sm opacity-60">
                  {itemName}
                </p>

              </div>

              <button
                className="btn btn-sm btn-circle btn-ghost"
                onClick={() =>
                  setShowEntryForm(false)
                }
                disabled={entryLoading}
              >
                ✕
              </button>

            </div>

            {/* ==================== DATE ==================== */}

            <label className="label font-medium">
              Date
            </label>

            <input
              type="date"
              className="input input-bordered w-full"
              value={entryDate}
              onChange={(e) =>
                setEntryDate(e.target.value)
              }
              disabled={entryLoading}
            />

            {/* ==================== QUANTITY ==================== */}

            <label className="label font-medium mt-3">
              Quantity
            </label>

            <input
              type="number"
              min="0"
              step="0.001"
              className="input input-bordered w-full"
              placeholder={`Enter quantity in ${unit}`}
              value={entryQuantity}
              onChange={(e) =>
                setEntryQuantity(e.target.value)
              }
              disabled={entryLoading}
            />

            {/* ==================== RATE ==================== */}

            <label className="label font-medium mt-3">
              Rate
            </label>

            <input
              type="number"
              min="0"
              step="0.01"
              className="input input-bordered w-full"
              placeholder="Enter rate"
              value={entryRate}
              onChange={(e) =>
                setEntryRate(e.target.value)
              }
              disabled={entryLoading}
            />

            {/* ==================== ENTRY VALUE ==================== */}

            {entryQuantity &&
              entryRate &&
              Number(entryQuantity) > 0 && (

                <div className="bg-base-200 rounded-lg p-3 mt-4">

                  <div className="flex justify-between text-sm">

                    <span>
                      Entry Value
                    </span>

                    <span className="font-semibold">
                      {(
                        Number(entryQuantity) *
                        Number(entryRate)
                      ).toFixed(2)}
                    </span>

                  </div>

                </div>
              )}

            {/* ==================== BUTTONS ==================== */}

            <div className="flex gap-3 mt-6">

              <button
                className="btn btn-primary flex-1"
                onClick={handleAddEntry}
                disabled={entryLoading}
              >
                {entryLoading
                  ? "Adding..."
                  : "Add Entry"}
              </button>

              <button
                className="btn btn-outline flex-1"
                onClick={() =>
                  setShowEntryForm(false)
                }
                disabled={entryLoading}
              >
                Cancel
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
};

export default InventoryProfile;
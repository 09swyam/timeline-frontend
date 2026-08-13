import { useNavigate } from "react-router-dom";

const InventoryCard = ({ inventoryItem }) => {
  const navigate = useNavigate();

  return (
    <div className="card bg-base-100 shadow-md border border-base-300">
      <div className="card-body">

        <div className="flex justify-between">

          <div>
            <h2 className="card-title">
              {inventoryItem.itemName}
            </h2>

            <p className="text-sm opacity-70">
              Unit: {inventoryItem.unit}
            </p>
          </div>
{/* 
          <div className="badge badge-success">
            Available
          </div> */}

        </div>

        <div className="divider"></div>

        <p>
          <span className="font-semibold">
            Quantity :
          </span>{" "}
          {inventoryItem.quantity} {inventoryItem.unit}
        </p>

        <div className="card-actions justify-end mt-3">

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
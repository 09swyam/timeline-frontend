import { useEffect, useState } from "react";
import axios from "axios";
import InventoryCard from "../components/InventoryCard";
import { useNavigate } from "react-router-dom";

const Inventory = () => {
  const [InventoryList, setInventoryList] = useState([]);
  const navigate = useNavigate();

  const fetchInventoryList = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/inventory`, {
        withCredentials: true,
      });

      setInventoryList(res.data.inventoryItems);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchInventoryList();
  }, []);

  return (
    <div className="min-h-screen bg-base-200 p-5">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">
          Inventory Management
        </h1>

        <button className="btn btn-primary" onClick={() => navigate("/inventory/add")}>
          + Add Inventory
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {InventoryList.map((inventoryItem) => (
          <InventoryCard
            key={inventoryItem._id}
            inventoryItem={inventoryItem}
          />
        ))}
      </div>
    </div>
  );
};

export default Inventory;
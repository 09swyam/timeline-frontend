import { useEffect, useState } from "react";
import axios from "axios";
import KarigarCard from "../components/KarigarCard";
import { useNavigate } from "react-router-dom";

const Karigar = () => {
  const [karigarList, setKarigarList] = useState([]);
  const navigate = useNavigate();

  const fetchKarigarList = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/karigar`, {
        withCredentials: true,
      });

      setKarigarList(res.data.karigars);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchKarigarList();
  }, []);

  return (
    <div className="min-h-screen bg-base-200 p-5">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">
          Karigar Management
        </h1>

        <button className="btn btn-primary" onClick={() => navigate("/karigar/add")}>
          + Add Karigar
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {karigarList.map((karigar) => (
          <KarigarCard
            key={karigar.karigarId}
            karigar={karigar}
          />
        ))}
      </div>
    </div>
  );
};

export default Karigar;
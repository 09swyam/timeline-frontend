import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const KarigarProfile = () => {
  const { karigarId } = useParams();
  const navigate = useNavigate();

  const [karigar, setKarigar] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [message, setMessage] = useState("");

  const fetchKarigar = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/karigar/${karigarId}`,
        {
          withCredentials: true,
        }
      );

      setKarigar(res.data.karigar);
      setName(res.data.karigar.name || "");
      setPhone(res.data.karigar.phone || "");
      setIsActive(res.data.karigar.isActive);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchKarigar();
  }, []);

  const handleUpdate = async () => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/karigar/${karigarId}`,
        {
          name,
          phone,
          isActive,
        },
        {
          withCredentials: true,
        }
      );

      setKarigar(res.data.karigar);
      setMessage(res.data.message);

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);
    }
  };

  const handleDeactivate = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to deactivate this karigar?"
    );

    if (!confirmDelete) return;

    try {
      const res = await axios.delete(
        `${import.meta.env.VITE_API_URL}/karigar/${karigarId}`,
        {
          withCredentials: true,
        }
      );

      setIsActive(false);
      setMessage(res.data.message);

      setTimeout(() => {
        navigate("/karigar");
      }, 1500);
    } catch (err) {
      console.log(err);
    }
  };

  if (!karigar) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-base-200 flex justify-center items-center px-4 py-8">
      <fieldset className="fieldset bg-base-100 border border-base-300 rounded-2xl w-full max-w-md p-6 md:p-8 shadow-xl">

        <legend className="fieldset-legend text-2xl font-semibold mx-auto mb-4">
          Karigar Profile
        </legend>

        <label className="label font-medium">
          Karigar ID
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          value={karigar.karigarId}
          disabled
        />

        <label className="label font-medium mt-3">
          Name
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Phone
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Status
        </label>

        <select
          className="select select-bordered w-full"
          value={isActive.toString()}
          onChange={(e) => setIsActive(e.target.value === "true")}
        >
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        {message && (
          <div className="alert alert-success mt-5">
            <span>{message}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mt-6">

          <button
            className="btn btn-primary flex-1"
            onClick={handleUpdate}
          >
            Update
          </button>

          <button
            className="btn btn-error flex-1"
            onClick={handleDeactivate}
          >
            Deactivate
          </button>

        </div>

        <button
          className="btn btn-outline w-full mt-3"
          onClick={() => navigate("/karigar")}
        >
          Back to List
        </button>

      </fieldset>
    </div>
  );
};

export default KarigarProfile;
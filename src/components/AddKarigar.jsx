import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const AddKarigar = () => {
  const navigate = useNavigate();

  const [karigarId, setKarigarId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const handleAddKarigar = async () => {
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/karigar`,
        {
          karigarId,
          name,
          phone,
        },
        {
          withCredentials: true,
        }
      );

      setMessage(res.data.message);

      setTimeout(() => {
        navigate("/karigar");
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
          Add Karigar
        </legend>

        <label className="label font-medium">
          Karigar ID
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Karigar Id"
          value={karigarId}
          onChange={(e) => setKarigarId(e.target.value.toUpperCase())}
        />

        <label className="label font-medium mt-3">
          Name
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Enter Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Phone
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Enter Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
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
            onClick={handleAddKarigar}
          >
            Add Karigar
          </button>

          <button
            className="btn btn-outline flex-1"
            onClick={() => navigate("/karigar")}
          >
            Cancel
          </button>

        </div>

      </fieldset>
    </div>
  );
};

export default AddKarigar;
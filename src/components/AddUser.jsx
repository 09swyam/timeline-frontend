import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const AddUser = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Employee");
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleAddUser = async () => {
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/admin/add-user`,
        {
          name,
          userId,
          password,
          phone,
          role,
        },
        {
          withCredentials: true,
        }
      );

      setIsSuccess(true);
      setMessage(res.data.message);

      setTimeout(() => {
        navigate("/add-user");
      }, 1500);
    } catch (err) {
      console.log(err);
      setIsSuccess(false);
      setMessage(err.response?.data?.Error || "Something went wrong");
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-base-200 flex justify-center items-center px-4 py-8">
      <fieldset className="fieldset bg-base-100 border border-base-300 rounded-2xl w-full max-w-md p-6 md:p-8 shadow-xl">

        <legend className="fieldset-legend text-2xl font-semibold mx-auto mb-4">
          Add User
        </legend>

        <label className="label font-medium">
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
          User ID
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Enter User Id"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Password
        </label>

        <input
          type="password"
          className="input input-bordered w-full"
          placeholder="Enter Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <p className="text-xs opacity-60 mt-1">
          Min 8 characters, uppercase, lowercase, number aur symbol zaroori hai
        </p>

        <label className="label font-medium mt-3">
          Phone (optional)
        </label>

        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Enter Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <label className="label font-medium mt-3">
          Role
        </label>

        <select
          className="select select-bordered w-full"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="Employee">Employee</option>
          <option value="Admin">Admin</option>
        </select>

        {message && (
          <div
            className={`alert mt-5 ${
              isSuccess ? "alert-success" : "alert-error"
            }`}
          >
            <span>{message}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mt-6">

          <button
            className="btn btn-primary flex-1"
            onClick={handleAddUser}
          >
            Add User
          </button>

          <button
            className="btn btn-outline flex-1"
            onClick={() => navigate("/")}
          >
            Cancel
          </button>

        </div>

      </fieldset>
    </div>
  );
};

export default AddUser;
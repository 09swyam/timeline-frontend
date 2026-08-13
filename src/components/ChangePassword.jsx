import axios from "axios";
import { useState } from "react";

const ChangePassword = () => {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChangePassword = async () => {
    setMessage("");
    setError("");

    if (!oldPassword || !newPassword || !confirmPassword) {
      return setError("Please fill all fields");
    }

    if (newPassword !== confirmPassword) {
      return setError("New Password and Confirm Password do not match");
    }

    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/profile/password`,
        {
          oldPassword,
          newPassword,
        },
        {
          withCredentials: true,
        }
      );

      setMessage(res.data.message);

      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err.response?.data?.Error ||
          err.response?.data?.message ||
          "Failed to change password"
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-base-200 flex justify-center items-center px-4 py-8">
      <fieldset className="fieldset bg-base-100 border border-base-300 rounded-2xl w-full max-w-md p-6 md:p-8 shadow-xl">

        <legend className="fieldset-legend text-2xl font-semibold mx-auto mb-4">
          Change Password
        </legend>

        <label className="label text-sm font-medium">
          Old Password
        </label>

        <input
          type="password"
          className="input input-bordered w-full text-sm"
          placeholder="Enter Old Password"
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
        />

        <label className="label text-sm font-medium mt-3">
          New Password
        </label>

        <input
          type="password"
          className="input input-bordered w-full text-sm"
          placeholder="Enter New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <label className="label text-sm font-medium mt-3">
          Confirm New Password
        </label>

        <input
          type="password"
          className="input input-bordered w-full text-sm"
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        {error && (
          <div className="alert alert-error mt-5 py-2 text-sm">
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="alert alert-success mt-5 py-2 text-sm">
            <span>{message}</span>
          </div>
        )}

        <button
          className="btn btn-primary w-full mt-6"
          onClick={handleChangePassword}
        >
          Change Password
        </button>

      </fieldset>
    </div>
  );
};

export default ChangePassword;
import axios from "axios";
import { useEffect, useState } from "react";

const Profile = () => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/profile/view`,
        {
          withCredentials: true,
        }
      );

      setName(res.data.name);
      setPhone(res.data.phone || "");
      setUserId(res.data.userId);
      setRole(res.data.role);
    } catch (err) {
      console.log(err);
    }
  };

  const handleUpdate = async () => {
    try {
      setMessage("");

      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/profile/update`,
        {
          name,
          phone,
        },
        {
          withCredentials: true,
        }
      );

      setName(res.data.name);
      setPhone(res.data.phone || "");

      setMessage("Profile Updated Successfully");
    } catch (err) {
      setMessage(
        err.response?.data?.Error || "Profile Update Failed"
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-base-200 flex justify-center items-center px-4 py-8">

      <fieldset className="fieldset bg-base-100 border border-base-300 rounded-2xl w-full max-w-md p-6 md:p-8 shadow-xl">

        <legend className="fieldset-legend text-2xl font-semibold mx-auto mb-4">
          My Profile
        </legend>

        <label className="label text-sm font-medium">
          Name
        </label>

        <input
          type="text"
          className="input input-bordered w-full text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label className="label text-sm font-medium mt-3">
          Phone
        </label>

        <input
          type="text"
          className="input input-bordered w-full text-sm"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <label className="label text-sm font-medium mt-3">
          User ID
        </label>

        <input
          type="text"
          className="input input-bordered w-full text-sm bg-base-200"
          value={userId}
          disabled
        />

        <label className="label text-sm font-medium mt-3">
          Role
        </label>

        <input
          type="text"
          className="input input-bordered w-full text-sm bg-base-200"
          value={role}
          disabled
        />

        {message && (
          <div className="alert alert-success mt-5 py-2 text-sm">
            <span>{message}</span>
          </div>
        )}

        <button
          className="btn btn-primary w-full mt-6"
          onClick={handleUpdate}
        >
          Update Profile
        </button>

      </fieldset>
    </div>
  );
};

export default Profile;
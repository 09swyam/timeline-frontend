import axios from "axios";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      setLoading(true);
      setMessage("");

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/login`,
        {
          userId,
          password,
        },
        {
          withCredentials: true,
        }
      );
      setMessage(res.data.message);
      navigate("/dashboard");
    } catch (err) {
      setMessage(
        err.response?.data?.message ||
          err.response?.data?.Error ||
          "Login Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-md justify-center">
        <h1 className="text-3xl font-bold tracking-wide">
          Nyamah Dashboard
        </h1>
      </div>

      <div className="flex items-center justify-center h-[85vh]">
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-2xl w-[420px] p-8 shadow-2xl">
          <legend className="fieldset-legend text-2xl font-semibold mb-2">
            Login
          </legend>

          <label className="label text-base font-medium">
            User ID
          </label>
          <input
            type="text"
            className="input input-bordered w-full"
            placeholder="Enter User ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />

          <label className="label text-base font-medium mt-4">
            Password
          </label>
          <input
            type="password"
            className="input input-bordered w-full"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {message && (
            <p className="text-error text-sm mt-4 text-center">
              {message}
            </p>
          )}

          <button
            className="btn btn-primary w-full mt-8"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </fieldset>
      </div>
    </div>
  );
};

export default Login;
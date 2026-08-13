import { useNavigate } from "react-router-dom";

const KarigarCard = ({ karigar }) => {
  const navigate = useNavigate();

  return (
    <div className="card bg-base-100 shadow-lg border border-base-300 hover:shadow-xl transition-all">

      <div className="card-body">

        <div className="flex justify-between">

          <div>
            <h2 className="card-title">
              {karigar.name}
            </h2>

            <p className="text-sm opacity-70">
              {karigar.karigarId}
            </p>
          </div>

          <div
            className={`badge ${
              karigar.isActive
                ? "badge-success"
                : "badge-error"
            }`}
          >
            {karigar.isActive ? "Active" : "Inactive"}
          </div>

        </div>

        <div className="divider"></div>

        <p>
          <span className="font-semibold">
            Phone :
          </span>{" "}
          {karigar.phone}
        </p>

        <div className="card-actions justify-end mt-3">

          <button
            className="btn btn-primary btn-sm"
            onClick={() =>
              navigate(`/karigar/${karigar.karigarId}`)
            }
          >
            View
          </button>

        </div>

      </div>

    </div>
  );
};

export default KarigarCard;